import { Schema, model, Types } from 'mongoose';

export interface ITransactionLog {
    userId: Types.ObjectId;
    withdrawalId?: Types.ObjectId;
    type: string;
    amount: Schema.Types.Decimal128;
    beforeBalance: Schema.Types.Decimal128;
    afterBalance: Schema.Types.Decimal128;
    status: string;
    referenceId: string;
    createdAt: Date;
}

const transactionLogSchema = new Schema<ITransactionLog>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        withdrawalId: {
            type: Schema.Types.ObjectId,
            ref: 'Withdrawal'
        },
        type: {
            type: String,
            required: true
        },
        amount: {
            type: Schema.Types.Decimal128,
            required: true
        },
        beforeBalance: {
            type: Schema.Types.Decimal128,
            required: true
        },
        afterBalance: {
            type: Schema.Types.Decimal128,
            required: true
        },
        status: {
            type: String,
            required: true
        },
        referenceId: {
            type: String,
            required: true,
            index: true
        }
    },
    { timestamps: true }
);

export const TransactionLog = model<ITransactionLog>('TransactionLog', transactionLogSchema);