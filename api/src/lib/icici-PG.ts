import crypto from "crypto";

export function sortObject(obj: Record<string, any>): Record<string, any> {
    console.debug("sortObject:", obj);
    return Object.keys(obj)
        .sort()
        .reduce((result: Record<string, any>, key) => {
            if (obj[key] !== null && obj[key] !== undefined && obj[key] !== "") {
                result[key] = obj[key];
            }
            // console.debug("Reducing sortObject:", result);
            return result;
        }, {});
}

export function createPlainHashText(sortedObj: Record<string, any>): string {
    console.debug("createPlainHashText:", sortedObj);
    return Object.values(sortedObj).join("");
}

export function generateSecureHash(plainText: string, secretKey: string): string {
    console.debug("generateSecureHash:", plainText, secretKey);
    return crypto.createHmac("sha256", secretKey).update(plainText).digest("hex");
}

export async function initiateICICIPayment(params: {
    amount: number;
    orderId: string;
    customerEmailID: string;
    customerMobileNo: string;
    returnUrl: string;
}) {

    const secretKey = process.env.ICICI_SECRET_KEY_UAT || "";
    const baseUrl = "https://qa.phicommerce.com/pg/api/v2/initiateSale";

    console.debug("initiateICICIPayment:", params);
    console.log("secretKey", secretKey)

    const merchantTxnNo = `${params.orderId.slice(0, 10)}${Date.now()}`.slice(0, 20);
    const now = new Date();
    const txnDate = now.toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);

    const rawPayload = {
        merchantId: process.env.ICICI_MERCHANT_ID,
        merchantTxnNo,
        amount: params.amount.toFixed(2),
        currencyCode: "356",
        payType: "0",
        customerEmailID: params.customerEmailID,
        customerMobileNo: params.customerMobileNo,
        transactionType: "SALE",
        txnDate,
        returnURL: params.returnUrl,
        addlParam1: params.orderId,
        addlParam2: "ElysiaBunApp",
        // aggregatorID: Bun.env.ORANGE_AGGREGATOR_ID,  // Uncomment if needed
    };

    console.debug("rawPayload:", rawPayload);

    const sorted = sortObject(rawPayload);
    const plainText = createPlainHashText(sorted);
    const secureHash = generateSecureHash(plainText, secretKey);

    const finalPayload = { ...rawPayload, secureHash };

    console.debug("finalPayload:", finalPayload);

    const response = await fetch(baseUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(finalPayload),
    });

    const data: any = await response.json();

    console.debug("response:", data);

    if (data.responseCode !== "R1000" && !data.success) {
        throw new Error(`ICICI PG Error: ${data.responseCode || data.error}`);
    }

    const paymentUrl = `${data.redirectURI}?tranCtx=${data.tranCtx}`;

    console.debug("paymentUrl:", paymentUrl);

    return {
        success: true,
        merchantTxnNo,
        paymentUrl,
        tranCtx: data.tranCtx,
        rawResponse: data,
    }
}

