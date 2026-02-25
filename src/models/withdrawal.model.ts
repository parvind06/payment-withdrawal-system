import { Schema, model, Types } from 'mongoose';

export interface IWithdrawal {
  userId: Types.ObjectId;
  amount: Schema.Types.Decimal128;
  destination: string;
  idempotencyKey: string;
  status: 'pending' | 'processing' | 'success' | 'failed';
  failureReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const withdrawalSchema = new Schema<IWithdrawal>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    amount: {
      type: Schema.Types.Decimal128,
      required: true
    },
    destination: {
      type: String,
      required: true
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true
    },
    status: {
      type: String,
      enum: ['pending','processing','success','failed'],
      default: 'pending',
      index: true
    },
    failureReason: String
  },
  { timestamps: true }
);

export const Withdrawal = model<IWithdrawal>('Withdrawal', withdrawalSchema);