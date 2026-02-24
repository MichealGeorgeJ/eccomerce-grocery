import mongoose from "mongoose";

export enum ShipmentStatus {
    CREATED = 'CREATED',
    PICKUP_SCHEDULED = 'PICKUP_SCHEDULED',
    IN_TRANSIT = 'IN_TRANSIT',
    OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
    DELIVERED = 'DELIVERED',
    FAILED = 'FAILED',
    CANCELLED = 'CANCELLED',
    RTO = 'RTO',
    RETURN_INITIATED = 'RETURN_INITIATED',
}

const ShipmentSchema = new mongoose.Schema({
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    waybill: { type: String, required: true, unique: true },
    status: {
        type: String,
        enum: Object.values(ShipmentStatus),
        default: ShipmentStatus.CREATED
    },
    courierDetails: {
        courierName: { type: String, default: 'Delhivery' },
        awb: String,
    },
    statusHistory: [{
        status: String,
        timestamp: Date,
        location: String,
        remarks: String
    }],
    isReturn: { type: Boolean, default: false },
    returnReason: String,
    shipmentsData: mongoose.Schema.Types.Mixed,
    estimatedDeliveryDate: Date,
}, {
    timestamps: true
});

ShipmentSchema.index({ orderId: 1 });
ShipmentSchema.index({ status: 1 });

export const ShipmentModel = mongoose.model('Shipment', ShipmentSchema);