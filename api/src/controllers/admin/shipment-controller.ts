import Elysia, { t } from "elysia";
import axios from "axios";
import { SellerConfigModel } from "@/models/config-model";
import { OrderModel, StatusType } from "@/models/user/order-model";
import { ShipmentModel, ShipmentStatus } from "@/models/shipment-model";
import mongoose, { ObjectId, Types } from "mongoose";

// Define the types for the request body
interface Shipment {
    order_date: string;
    shipment_length: string;
    shipment_height: string;
    shipment_width: string;
    shipping_mode: string;
}



interface CreateShipmentRequest {
    shipments: Shipment[];
    orderId: string
}


const DELHIVERY_API_KEY = process.env.DELHIVERY_API_KEY as string;
export const shipmentController = new Elysia({
    prefix: "/shipments",
    detail: {
        tags: ["Admin - Shipments"],
    },
})
    .get(
        '/',
        async ({ set, query }) => {

            try {
                const page = parseInt(query.page || '1');
                const limit = parseInt(query.limit || '10');
                const skip = (page - 1) * limit;

                const filter: any = {};

                if (query.status) {
                    filter.status = ShipmentStatus.CREATED
                }

                if (query.search) {
                    filter.waybill = { $regex: query.search, $options: 'i' };
                }

                const [shipments, total] = await Promise.all([
                    ShipmentModel.find(filter)
                        .populate("orderId", "orderId ")
                        .select("  orderId   status   createdAt  waybill ")
                        .sort({ createdAt: -1 })
                        .skip(skip)
                        .limit(limit)
                        .lean(),
                    ShipmentModel.countDocuments(filter),
                ]);

                set.status = 200;
                return {
                    success: true,
                    shipments,
                    total,
                };

            } catch (error: any) {
                console.error('Get Shipments failed:', error);
                set.status = 500;
                return {
                    success: false,
                    message: 'Failed to fetch Shipments',
                };
            }
        },
        {
            query: t.Object({
                page: t.Optional(t.String()),
                limit: t.Optional(t.String()),
                status: t.Optional(t.String()),
                search: t.Optional(t.String()),
            }),
        }
    )
    .post('/', async ({ body, set }) => {
        let { shipments, orderId } = body as CreateShipmentRequest;

        const config = await SellerConfigModel.findOne();
        if (!config) throw new Error("Seller Config not found")

        const order = await OrderModel.findById(orderId)

        if (!order) {
            set.status = 404;
            return { message: "Order not found", status: false };
        }
        if (order.shipmentId) {
            set.status = 400;
            return { status: false, message: "Shipment already created for this order" };
        }

        const url = 'https://track.delhivery.com/api/cmu/create.json';
        // const url = 'https://staging-express.delhivery.com/api/cmu/create.json'

        const preparedShipments = shipments.map(shipment => ({
            ...shipment,
            name: order.addressCopy.receiverName,
            phone: order.addressCopy.reciverMobile,
            add: `${order.addressCopy.flatorHouseno}, ${order.addressCopy.area}${order.addressCopy.landmark ? ', ' + order.addressCopy.landmark : ''}`,
            address_type: order.addressCopy.addressType || 'home',
            pin: order.addressCopy.pincode,
            city: order.addressCopy.city,
            state: order.addressCopy.state,
            country: order.addressCopy.country,
            order: order.orderId,
            payment_mode: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
            total_amount: String(order.totalAmount),
            cod_amount: order.paymentMethod === 'cod' ? String(order.totalAmount) : '0',
            seller_name: config.seller_name,
            seller_add: config.seller_add,
            pickup_location: config.pickup_location,
        }));

        const payload = {
            shipments: preparedShipments,
            pickup_location: { name: config.pickup_location },
        };
        console.log(payload)


        const headers = {
            'Authorization': `Token ${DELHIVERY_API_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        };

        try {
            const response = await axios.post(url, `format=json&data=${JSON.stringify(payload)}`, { headers });
            console.log(JSON.stringify(response.data, null, 2))

            if (!response?.data?.success) {
                set.status = 400;
                return {
                    message: response?.data?.packages[0]?.remarks || "Failed to create shipment",
                }
            }
            const pkg = response.data.packages[0];

            const shipmentDoc = await ShipmentModel.create({
                orderId: order._id,
                waybill: pkg.waybill,
                status: ShipmentStatus.CREATED,
                shipmentsData: response.data.packages,
                statusHistory: [{
                    status: ShipmentStatus.CREATED,
                    timestamp: new Date(),
                    location: 'Seller Warehouse',
                    remarks: 'Shipment created by admin'
                }]
            });

            //@ts-ignore
            order.shipmentId = shipmentDoc._id;
            order.orderStatus = StatusType.SHIPPED
            order.statusTimeline.push({
                status: StatusType.SHIPPED,
                updatedAt: new Date(),
                remarks: 'Shipment created by admin'
            })
            await order.save();

            return {
                status: "success",
                data: response.data,
            };
        } catch (error: any) {
            return {
                status: "error",
                message: error.message,
                data: error.response?.data || {},
            };
        }
    }, {
        body: t.Object({
            orderId: t.String(),
            shipments: t.Optional(t.Array(
                t.Object({
                    weight: t.Optional(t.String()),
                    shipment_length: t.Optional(t.String()),
                    shipment_height: t.Optional(t.String()),
                    shipment_width: t.Optional(t.String()),
                    shipping_mode: t.Optional(t.String()),
                })
            )),
            pickup_location: t.Optional(t.Object({
                name: t.Optional(t.String()),
            })),
        }),
    })
    .post('/cancel-shipment', async ({ body, set }) => {
        const { waybill, reason, orderId } = body;

        const shipment = await ShipmentModel.findOne({ waybill });

        if (!shipment) {
            set.status = 404;
            return { status: false, message: "Shipment not found" };
        }

        const order = await OrderModel.findById(orderId);

        if (!order) {
            set.status = 404;
            return { status: false, message: "Order not found" };
        }

        if (![ShipmentStatus.CREATED, ShipmentStatus.PICKUP_SCHEDULED].includes(shipment.status)) {
            set.status = 400;
            return { status: false, message: "Shipment cannot be cancelled at this stage" };
        }

        const url = 'https://track.delhivery.com/api/p/edit';
        const cancelData = {
            waybill: waybill,
            cancellation: true
        };

        const headers = {
            'Authorization': `Token ${DELHIVERY_API_KEY}`,
            'Content-Type': 'application/json',
        };

        try {
            const response = await axios.post(url, cancelData, { headers });

            shipment.status = ShipmentStatus.CANCELLED;
            shipment.statusHistory.push({
                status: ShipmentStatus.CANCELLED,
                timestamp: new Date(),
                location: '',
                remarks: `Shipment cancelled by admin${reason ? `: ${reason}` : ''}`
            });
            await shipment.save();

            order.shipmentId = null;
            order.orderStatus = StatusType.CANCELLED
            order.statusTimeline.push({
                status: StatusType.CANCELLED,
                updatedAt: new Date(),
                remarks: `Shipment cancelled by admin${reason ? `: ${reason}` : ''}`
            })
            await order.save();

            if (!response?.data?.status) {
                throw new Error(response?.data?.message || "Delhivery shipment failed");
            }

            return {
                status: "success",
                message: "Shipment cancelled successfully",
                data: response.data
            };
        } catch (error: any) {
            return {
                status: "error",
                message: error.message,
                data: error.response?.data || {}
            };
        }
    }, {
        body: t.Object({
            waybill: t.String(),
            reason: t.Optional(t.String()),
            orderId: t.String()
        }),
    })
    .post('/schedule-pickup', async ({ body }) => {
        const { shipmentIds, pickup_location, pickup_date, pickup_time, expected_package_count } = body
        console.log(body, "booo")
        try {

            const shipments = await ShipmentModel.find({
                _id: { $in: shipmentIds },
                status: ShipmentStatus.CREATED
            })

            if (shipments.length === 0) {
                return {
                    success: false,
                    message: 'No valid shipments found with CREATED status'
                }
            }

            if (shipments.length !== shipmentIds.length) {
                return {
                    success: false,
                    message: 'Some shipments are not in CREATED status or do not exist'
                }
            }

            const url = 'https://staging-express.delhivery.com/fm/request/new/'

            const pickupData = {
                pickup_location: pickup_location,
                pickup_date: pickup_date,
                pickup_time: pickup_time,
                expected_package_count: expected_package_count
            }

            // Schedule pickup with Delhivery
            const response = await axios.post(url, pickupData, {
                headers: {
                    'Authorization': `Token ${DELHIVERY_API_KEY}`,
                    'Content-Type': 'application/json',
                }
            })

            console.log('Delhivery Response:', response.data)

            // Update all shipments to PICKUP_SCHEDULED status
            await ShipmentModel.updateMany(
                { _id: { $in: shipmentIds } },
                {
                    $set: {
                        status: ShipmentStatus.PICKUP_SCHEDULED
                    },
                    $push: {
                        statusHistory: {
                            status: ShipmentStatus.PICKUP_SCHEDULED,
                            timestamp: new Date(),
                            remarks: `Pickup scheduled for ${pickup_date} at ${pickup_time}`
                        }
                    }
                }
            )

            return {
                success: true,
                message: `Pickup scheduled successfully for ${shipments.length} shipment(s)`,
                data: response.data,
                shipmentsUpdated: shipments.length
            }
        } catch (error: any) {
            console.error('Schedule pickup error:', error)
            throw new Error(error.response?.data?.message || 'Failed to schedule pickup')
        }
    }, {
        body: t.Object({
            shipmentIds: t.Array(t.String()),
            pickup_time: t.String(),
            pickup_date: t.String(),
            pickup_location: t.String(),
            expected_package_count: t.String(),
        }),
    })

