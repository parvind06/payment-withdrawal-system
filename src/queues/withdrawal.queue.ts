import { EventEmitter } from 'events';
import { Types } from 'mongoose';

export interface IWithdrawalJob {
    withdrawalId: string | Types.ObjectId;
    userId: string | Types.ObjectId;
    amount: number | string;
}

class WithdrawalQueue extends EventEmitter {
    pushJob(jobData: IWithdrawalJob) {
        setTimeout(() => {
            this.emit('processWithdrawal', jobData);
        }, 0);
    }
}

export const withdrawalQueue = new WithdrawalQueue();
