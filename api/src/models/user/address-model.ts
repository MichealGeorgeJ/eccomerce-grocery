import { model, Schema } from "mongoose";

interface Address {
  receiverName: string;
  receiverMobile: string;
  flatorHouseno: string;
  area: string;
  landmark: string;
  isPrimaryAddress: boolean;
  addressType?: string;
  userId: Schema.Types.ObjectId;
  pincode: string
  city: string
  state: string
  country: string
}


const addressSchema = new Schema<Address>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverName: {
      type: String,
      required: true,
    },
    receiverMobile: {
      type: String,
      required: true,
    },
    flatorHouseno: {
      type: String,
      required: true,
    },
    area: {
      type: String,
      required: true,
    },
    landmark: {
      type: String,
      // required: true,
    },
    addressType: {
      type: String,
      required: true,
    },
    isPrimaryAddress: {
      type: Boolean,
      required: true,
    },
    city: {
      type: String
    },
    state: {
      type: String
    },
    country: {
      type: String,
      default: "India"
    },
    pincode: {
      type: String
    }
  },
  {
    timestamps: true,
    autoIndex: true,
  }
);

export const Address = model<Address>("Address", addressSchema);
