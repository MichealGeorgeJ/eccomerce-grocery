import { ProductVariant } from "@/models/product";
import { CartModel } from "@/models/user/cart-model";
import axios from "axios";
import Elysia, { t } from "elysia";

const DELHIVERY_API_KEY = process.env.DELHIVERY_API_KEY as string;


// Delivery Zone:

// Zone A → Within same city/local (Cheapest)
// Zone B → Nearby cities (Metro to Metro)
// Zone C → Regional
// Zone D → Interstate
// Zone E → Far interstate (Most expensive)

export const courierController = new Elysia({
    prefix: "/courier",
    detail: {
        tags: ["User - Courier"],
        security: [
            {
                bearerAuth: [],
            },
        ],
    },
})
    .get("/service-availability", async ({ set, query, store }) => {
        try {

            const userId = (store as any)?.id;
            const { pincode } = query

            const url = `https://track.delhivery.com/c/api/pin-codes/json/?filter_codes=${pincode}`;

            const headers = {
                Authorization: `Token ${DELHIVERY_API_KEY}`,
                'Content-Type': 'application/json',
            };

            const response = await axios.get(url, {
                headers: headers
            })

            return {
                status: "success",
                data: response.data,
            };

        } catch (error: any) {
            console.log("Courier avaialabily  error", error)
            set.status = 500
            return {
                message: error
            }
        }
    }, {
        query: t.Object({
            pincode: t.String()
        }),
        detail: {
            summary: "Check Courier Service Availability",
            description: "Check Courier Service Availability"
        }
    })
    .get("/delivery-charge", async ({ set, store, query }) => {
        try {
            const userId = (store as any)?.id;
            const deliveryPincode = query.pincode || "629001"
            const variantId = query.variantId;
            const quantity = query.quantity ? parseInt(query.quantity as string) : 1;
            if (!userId) {
                set.status = 401;
                return { message: "Unauthorized" };
            }

            let totalWeight = 0;

            if (variantId) {
                const variant = await ProductVariant.findById(variantId)
                    .select("weight")
                    .lean();

                if (!variant) {
                    set.status = 404;
                    return { message: "Product variant not found" };
                }

                const weight = (variant as any)?.weight > 0 ? (variant as any).weight : 250;
                totalWeight = quantity * weight;
            } else {
                const cartItems = await CartModel.find({ userId })
                    .populate({
                        path: "variantId",
                        select: "weight",
                    })
                    .lean();

                if (cartItems.length === 0) {
                    set.status = 400;
                    return { message: "Cart is empty" };
                }

                for (const item of cartItems) {
                    const weight = (item.variantId as any)?.weight > 0 ? (item.variantId as any).weight : 250;
                    totalWeight += item.quantity * weight;
                }
            }

            const pincodeResponse = await axios.get(
                `https://track.delhivery.com/c/api/pin-codes/json/?filter_codes=${deliveryPincode}`,
                {
                    headers: {
                        Authorization: `Token ${DELHIVERY_API_KEY}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const pincodeData = pincodeResponse.data?.delivery_codes?.[0]?.postal_code;

            if (!pincodeData || pincodeData.pin !== parseInt(deliveryPincode)) {
                set.status = 400;
                return {
                    status: "error",
                    message: "Pincode not serviceable",
                    payment_options: {
                        cod: { available: false, total_amount: 0 },
                        prepaid: { available: false, total_amount: 0 }
                    }
                };
            }

            const isCODAvailableForPincode = pincodeData.cod === "Y" && pincodeData.cash === "Y";
            const isPrepaidAvailableForPincode = pincodeData.pre_paid === "Y";

            const chargesPromises = [];

            if (isCODAvailableForPincode) {
                chargesPromises.push(
                    axios.get(
                        `https://track.delhivery.com/api/kinko/v1/invoice/charges/.json?${new URLSearchParams({
                            md: "S",
                            cgm: totalWeight.toString(),
                            o_pin: "629001",
                            d_pin: deliveryPincode,
                            ss: "Delivered",
                            pt: "COD"
                        }).toString()}`,
                        {
                            headers: {
                                Authorization: `Token ${DELHIVERY_API_KEY}`,
                                "Content-Type": "application/json"
                            }
                        }
                    ).catch(() => null)
                );
            } else {
                chargesPromises.push(Promise.resolve(null));
            }

            if (isPrepaidAvailableForPincode) {
                chargesPromises.push(
                    axios.get(
                        `https://track.delhivery.com/api/kinko/v1/invoice/charges/.json?${new URLSearchParams({
                            md: "E",
                            cgm: totalWeight.toString(),
                            o_pin: "629001",
                            d_pin: deliveryPincode,
                            ss: "Delivered",
                            pt: "Pre-paid"
                        }).toString()}`,
                        {
                            headers: {
                                Authorization: `Token ${DELHIVERY_API_KEY}`,
                                "Content-Type": "application/json"
                            }
                        }
                    ).catch(() => null)
                );
            } else {
                chargesPromises.push(Promise.resolve(null));
            }

            const [codResponse, prepaidResponse] = await Promise.all(chargesPromises);

            const codCharge = codResponse?.data ? (Array.isArray(codResponse.data) ? codResponse.data[0] : codResponse.data) : null;
            const prepaidCharge = prepaidResponse?.data ? (Array.isArray(prepaidResponse.data) ? prepaidResponse.data[0] : prepaidResponse.data) : null;

            let codPaymentOption = {
                available: false,
                base_delivery_charge: 0,
                cod_handling_fee: 0,
                tax: 0,
                total_delivery_charge: 0,
                total_amount: 0,
                savings_vs_prepaid: 0
            };

            if (isCODAvailableForPincode && codCharge) {
                const codTax = (codCharge?.tax_data?.CGST || 0) +
                    (codCharge?.tax_data?.SGST || 0) +
                    (codCharge?.tax_data?.IGST || 0);

                const codBaseCharge = Number(codCharge?.gross_amount) || 0;
                const codHandlingFee = Number(codCharge?.charge_COD) || 0;
                const codTotalCharge = Number(codCharge?.total_amount) || 0;
                const codTotalWithFee = codTotalCharge + codHandlingFee;

                codPaymentOption = {
                    available: true,
                    base_delivery_charge: codBaseCharge,
                    cod_handling_fee: codHandlingFee,
                    tax: Number(codTax.toFixed(2)),
                    total_delivery_charge: codTotalCharge,
                    total_amount: Number(codTotalWithFee.toFixed(2)),
                    savings_vs_prepaid: 0 // Will calculate after prepaid
                };
            }

            // Prepaid calculations
            let prepaidPaymentOption = {
                available: false,
                base_delivery_charge: 0,
                cod_handling_fee: 0,
                tax: 0,
                total_delivery_charge: 0,
                total_amount: 0,
                savings_vs_cod: 0
            };

            if (isPrepaidAvailableForPincode && prepaidCharge) {
                const prepaidTax = (prepaidCharge?.tax_data?.CGST || 0) +
                    (prepaidCharge?.tax_data?.SGST || 0) +
                    (prepaidCharge?.tax_data?.IGST || 0);

                const prepaidBaseCharge = Number(prepaidCharge?.gross_amount) || 0;
                const prepaidTotalCharge = Number(prepaidCharge?.total_amount) || 0;

                prepaidPaymentOption = {
                    available: true,
                    base_delivery_charge: prepaidBaseCharge,
                    cod_handling_fee: 0,
                    tax: Number(prepaidTax.toFixed(2)),
                    total_delivery_charge: prepaidTotalCharge,
                    total_amount: prepaidTotalCharge,
                    savings_vs_cod: 0
                };
            }

            // Calculate savings
            if (codPaymentOption.available && prepaidPaymentOption.available) {
                codPaymentOption.savings_vs_prepaid = Number((codPaymentOption.total_amount - prepaidPaymentOption.total_amount).toFixed(2));
                prepaidPaymentOption.savings_vs_cod = Number((codPaymentOption.total_amount - prepaidPaymentOption.total_amount).toFixed(2));
            }

            return {
                status: "success",
                payment_options: {
                    cod: codPaymentOption,
                    prepaid: prepaidPaymentOption
                },
                shipping_details: {
                    total_weight_grams: totalWeight,
                    charged_weight_grams: codCharge?.charged_weight || prepaidCharge?.charged_weight || totalWeight,
                    delivery_zone: codCharge?.zone || prepaidCharge?.zone || "N/A",
                    destination_pincode: deliveryPincode,
                    city: pincodeData.city,
                    state: pincodeData.state_code,
                    is_oda: pincodeData.is_oda === "Y" // Out of Delivery Area
                }
            };

        } catch (error: any) {
            console.error("Delivery charge error:", error?.response?.data || error.message);

            return {
                status: "error",
                payment_options: {
                    cod: {
                        available: false,
                        total_amount: 0
                    },
                    prepaid: {
                        available: false,
                        total_amount: 0
                    }
                },
                message: "Delivery not available for this pincode"
            };
        }
    })