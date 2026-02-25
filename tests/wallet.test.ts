import request from 'supertest';
import app from '../src/app';

jest.setTimeout(30000);

describe('Wallet API', () => {
    let token: string;
    let userId: string;

    beforeAll(async () => {
        const email = `test_wallet_${Date.now()}@example.com`;
        const res = await request(app).post('/api/auth/register').send({
            name: 'Wallet User',
            email,
            password: 'Password123!'
        });
        token = res.body.data.accessToken;
        userId = res.body.data.user._id;
    });

    it('should fetch user wallet', async () => {
        const res = await request(app)
            .get('/api/wallet/me')
            .set('Authorization', `Bearer ${token}`);

        console.log('Wallet GET Response:', res.body);
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('success');
        expect(res.body.data.balance.toString()).toBe("0"); // Initial balance
    });

    it('should fund wallet via admin route', async () => {
        const res = await request(app)
            .post('/api/admin/seed-wallet')
            .send({ userId, amount: 5000 });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('success');
        expect(res.body.data.balance).toBeDefined();

        // Check updated wallet balance
        const walletRes = await request(app)
            .get('/api/wallet/me')
            .set('Authorization', `Bearer ${token}`);

        expect(walletRes.body.data.balance.toString()).toBe("5000");
    });
});
