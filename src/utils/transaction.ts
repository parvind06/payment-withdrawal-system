import mongoose, { ClientSession } from 'mongoose';
import Logger from './logger';

const MAX_RETRIES = 3;

/**
 * A utility function to execute a callback within a MongoDB transaction.
 * Automatically retries the transaction if it fails due to TransientTransactionError
 * (e.g., WriteConflict caused by Optimistic Concurrency Control / concurrent updates).
 */
export async function withTransaction<T>(
    operation: (session: ClientSession) => Promise<T>,
    retries: number = MAX_RETRIES
): Promise<T> {
    const session = await mongoose.startSession();
    let attempt = 0;

    while (attempt < retries) {
        try {
            session.startTransaction();

            const result = await operation(session);

            await session.commitTransaction();
            return result;
        } catch (error: any) {
            await session.abortTransaction();

            // Check if the error is a transient transaction error (e.g. WriteConflict)
            if (error.hasErrorLabel && error.hasErrorLabel('TransientTransactionError')) {
                attempt++;
                Logger.warn(`TransientTransactionError caught. Retrying transaction attempt ${attempt}/${retries}...`);

                // Exponential backoff
                const delay = Math.pow(2, attempt) * 100 + Math.random() * 50;
                await new Promise(res => setTimeout(res, delay));
            } else {
                // If it's not a transient error, throw immediately
                throw error;
            }
        }
    }

    session.endSession();
    throw new Error(`Transaction failed after ${retries} retries due to persistent concurrency conflicts.`);
}
