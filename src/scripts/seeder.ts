import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { connectDB, disconnectDB } from '../config/db';
import { User } from '../models/user.model';
import { Wallet } from '../models/wallet.model';
import { Withdrawal } from '../models/withdrawal.model';
import { TransactionLog } from '../models/transaction.log';
import Logger from '../utils/logger';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

const seedDB = async () => {
    try {
        await connectDB();
        Logger.info('🌱 Starting database seeder...');

        // Clear existing data
        Logger.info('🗑️ Clearing existing collections...');
        await Promise.all([
            User.deleteMany({}),
            Wallet.deleteMany({}),
            Withdrawal.deleteMany({}),
            TransactionLog.deleteMany({}),
        ]);

        // Create Admin User
        const adminPassword = await bcrypt.hash('admin123', 10);
        const adminUser = await User.create({
            name: 'System Admin',
            email: 'admin@payment.local',
            password: adminPassword,
            isActive: true,
            status: 'active',
        });

        Logger.info(`🧑‍💼 Created Admin User: ${adminUser.email}`);

        // Create Standard Users
        const standardPassword = await bcrypt.hash('user123', 10);

        const user1 = await User.create({
            name: 'Alice Smith',
            email: 'alice@example.com',
            password: standardPassword,
        });
        Logger.info(`👤 Created Standard User: ${user1.email}`);

        const user2 = await User.create({
            name: 'Bob Jones',
            email: 'bob@example.com',
            password: standardPassword,
        });
        Logger.info(`👤 Created Standard User: ${user2.email}`);

        // Create Wallets
        Logger.info('💰 Creating wallets...');

        // Convert to Decimal128 format required by model
        const initialBalanceAdmin = mongoose.Types.Decimal128.fromString('1000000.00');
        const initialBalanceUser1 = mongoose.Types.Decimal128.fromString('5000.00');
        const initialBalanceUser2 = mongoose.Types.Decimal128.fromString('200.00');

        await Wallet.create([
            {
                userId: adminUser._id,
                balance: initialBalanceAdmin,
                currency: 'INR',
            },
            {
                userId: user1._id,
                balance: initialBalanceUser1,
                currency: 'INR',
            },
            {
                userId: user2._id,
                balance: initialBalanceUser2,
                currency: 'INR',
            }
        ]);

        Logger.info('✅ Wallets created successfully');

        Logger.info('🎉 Database seeding completed!');
    } catch (error) {
        Logger.error('❌ Error seeding database:', error);
        process.exit(1);
    } finally {
        await disconnectDB();
        process.exit(0);
    }
};

seedDB();
