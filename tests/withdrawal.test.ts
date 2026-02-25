import request from 'supertest';
import app from '../src/app';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();
jest.setTimeout(30000);

const generateSignature = (body: any) => {
    const sortedBody = Object.keys(body).sort().reduce((acc: any, key) => {
        acc[key] = body[key];
        return acc;
    }, {});
    const payloadStr = JSON.stringify(sortedBody);
    const secret = process.env.JWT_SECRET || 'default-secret';
    return crypto.createHmac('sha256', secret).update(payloadStr).digest('hex');
};

describe('Withdrawals API', () => {
    let token: string;
    let userId: string;

    beforeAll(async () => {
        const email = `test_with_${Date.now()}@example.com`;
        const res = await request(app).post('/api/auth/register').send({
            name: 'Withdrawal User',
            email,
            password: 'Password123!'
        });
        token = res.body.data.accessToken;
        userId = res.body.data.user._id;

        // Fund wallet
        await request(app).post('/api/admin/seed-wallet').send({ userId, amount: 10000 });
    });

    it('should create a withdrawal successfully with signature', async () => {
        const body = { amount: "1000", destination: 'bank-jest-acc-1' };
        const reqKey = crypto.randomUUID();
        const signature = generateSignature(body);

        const res = await request(app)
            .post('/api/withdrawals')
            .set('Authorization', `Bearer ${token}`)
            .set('idempotency-key', reqKey)
            .set('x-signature', signature)
            .send(body);

        expect(res.status).toBe(201);
        expect(res.body.status).toBe('success');
        expect(res.body.data.amount.$numberDecimal).toBe("1000");
        expect(res.body.data.status).toBe('pending');
    });

    it('should reject a withdrawal with invalid signature', async () => {
        const body = { amount: "1000", destination: 'bank-jest-acc-1' };
        const reqKey = crypto.randomUUID();

        const res = await request(app)
            .post('/api/withdrawals')
            .set('Authorization', `Bearer ${token}`)
            .set('idempotency-key', reqKey)
            .set('x-signature', 'invalid-signature')
            .send(body);

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe('Invalid payload signature');
    });

    it('should return idempotent response for same key', async () => {
        const body = { amount: "500", destination: 'bank-jest-acc-idemp' };
        const reqKey = crypto.randomUUID();
        const signature = generateSignature(body);

        // First request
        const res1 = await request(app)
            .post('/api/withdrawals')
            .set('Authorization', `Bearer ${token}`)
            .set('idempotency-key', reqKey)
            .set('x-signature', signature)
            .send(body);

        expect(res1.status).toBe(201);

        // Second request, same key
        const res2 = await request(app)
            .post('/api/withdrawals')
            .set('Authorization', `Bearer ${token}`)
            .set('idempotency-key', reqKey)
            .set('x-signature', signature)
            .send(body);

        expect(res2.status).toBe(201); // Idempotent hit might return 200 or 201 depending on controller
        expect(res2.body.data._id).toBe(res1.body.data._id);
    });
});
