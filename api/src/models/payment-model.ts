import mongoose from 'mongoose';


export enum PaymentStatus {
    INITIATED = 'INITIATED',
    PENDING = 'PENDING',
    SUCCESS = 'SUCCESS',
    FAILED = 'FAILED',
    CANCELLED = 'CANCELLED',
    REFUNDED = 'REFUNDED',
    COD_PENDING = 'COD_PENDING',
    COD_SUCCESS = 'COD_SUCCESS',
}

interface Payment {
    orderId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    // Unique IDs
    merchantTxnNo?: string;                         // ICICI: merchantOrderId or order_id you send
    tranCtx?: string;                       // ICICI returns: paymentId / transactionId
    // Amount details
    amount: number;                             // in rupees (or paise if you store in smallest unit)
    currencyCode: string;                           // "INR"
    // Payment method info
    paymentMode: string;
    // Status flow
    paymentStatus: PaymentStatus;
    paymentStatusTimeline: Array<{
        status: PaymentStatus;
        timestamp: Date;
        note?: string;
    }>;
    // Customet Details:
    customerEmailID: string;
    customerMobileNo: string;
    // URL
    paymentUrl: string;
    // PG response storage (raw)
    initiateResponse?: any;
    // Refund related
    refundId?: string;
    refundedAmount?: number;
    refundStatus?: string;
    // Attempts count (for retry logic)
    attempts: number;

}

export const PaymentSchema = new mongoose.Schema<Payment>(
    {
        orderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Order',
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },


        merchantTxnNo: { type: String },           // Sent to ICICI
        tranCtx: { type: String },         // Received from ICICI

        amount: { type: Number, required: true }, // better to store in paise for accuracy
        currencyCode: { type: String, },

        paymentMode: {
            type: String,
        },

        paymentStatus: {
            type: String,
            enum: Object.values(PaymentStatus),
            default: PaymentStatus.PENDING,
        },

        paymentStatusTimeline: [
            {
                status: {
                    type: String,
                    enum: Object.values(PaymentStatus),
                    required: true,
                },
                timestamp: { type: Date, default: Date.now },
                note: String,
            },
        ],
        customerEmailID: {
            type: String
        },
        customerMobileNo: {
            type: String
        },
        paymentUrl: {
            type: String
        },
        initiateResponse: { type: mongoose.Schema.Types.Mixed },
        attempts: { type: Number, default: 0 },
    },
    { timestamps: true }
);

// Indexes
PaymentSchema.index({ orderId: 1 });
PaymentSchema.index({ merchantTxnNo: 1 });
PaymentSchema.index({ userId: 1 });
PaymentSchema.index({ status: 1 });
PaymentSchema.index({ createdAt: 1 });

export const PaymentModel = mongoose.model<Payment>('Payment', PaymentSchema);