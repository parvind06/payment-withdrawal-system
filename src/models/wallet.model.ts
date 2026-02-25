import { Schema, model, Types } from 'mongoose';

export interface IWallet {
  userId: Types.ObjectId;
  balance: Schema.Types.Decimal128;
  currency: string;
  version: number;
  updatedAt: Date;
}

const walletSchema = new Schema<IWallet>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    balance: {
      type: Schema.Types.Decimal128,
      required: true,
      default: 0,
    },
    currency: {
      type: String,
      default: 'INR'
    },
    version: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

export const Wallet = model<IWallet>('Wallet', walletSchema);