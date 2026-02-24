import { Schema, model } from "mongoose";


const RazorPaySchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    razorOrderId: { type: String, required: true },
    amount: { type: Number, required: true },
    status: { type: String, default: "created" },
}, {
    timestamps: true
});

export const RazorPayModel = model("Razorpay", RazorPaySchema);

