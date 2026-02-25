import request from 'supertest';
import app from '../src/app';

jest.setTimeout(30000);

describe('Auth API', () => {
    const user = {
        name: 'Test Setup User',
        email: `test_auth_${Date.now()}@example.com`,
        password: 'Password123!'
    };

    let token: string;

    it('should register a new user', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send(user);

        if (res.status !== 201) console.log('Auth Register Failed:', res.body);

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.user.email).toBe(user.email);
        expect(res.body.data.accessToken).toBeDefined();

        token = res.body.data.accessToken;
    });

    it('should login an existing user', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: user.email,
                password: user.password
            });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.accessToken).toBeDefined();
    });

    it('should get current user profile', async () => {
        const res = await request(app)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.email).toBe(user.email);
    });
});
