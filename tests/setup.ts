import mongoose from 'mongoose';

jest.setTimeout(60000); // Allow DB setup to complete

beforeAll(async () => {
    // Check if we are already connected, otherwise connect to test db
    if (mongoose.connection.readyState === 0) {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/payment-system-test';
        await mongoose.connect(mongoUri);
    }

    // Clear DB before tests out of caution for crashed previous runs
    if (mongoose.connection.readyState === 1) {
        const collections = mongoose.connection.collections;
        for (const key in collections) {
            await collections[key].deleteMany({});
        }
    }
});

afterAll(async () => {
    // Clean up entire database after tests run
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        await collections[key].deleteMany({});
    }
    await mongoose.connection.close();
});
