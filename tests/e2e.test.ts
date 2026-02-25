import crypto from 'crypto';
import * as dotenv from 'dotenv';
dotenv.config();

const API_URL = 'http://localhost:3000/api';
let token = '';
let userId = '';

async function fetchAPI(endpoint: string, options: any = {}) {
    let reqBodyStr = '';
    if (options.body) {
        const parsed = JSON.parse(options.body);
        const sortedParsed = Object.keys(parsed).sort().reduce((acc: any, key) => {
            acc[key] = parsed[key];
            return acc;
        }, {});
        reqBodyStr = JSON.stringify(sortedParsed);
    }
    const secret = process.env.JWT_SECRET || 'default-secret';
    const signature = crypto.createHmac('sha256', secret).update(reqBodyStr).digest('hex');

    const res = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            'x-signature': signature,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers
        }
    });

    const text = await res.text();
    let data: any;
    try {
        data = JSON.parse(text);
    } catch {
        data = { message: text };
    }

    if (!res.ok) {
        throw new Error(JSON.stringify(data));
    }
    return data;
}

describe('E2E Production Simulation', () => {
    it('should successfully execute a fully automated end-to-end user lifecycle', async () => {
        try {
            console.log('--- Starting API Tests ---');

            const email = 'parvind@gmail.com';
            console.log(`\nLogging in user: ${email}`);
            const loginRes = await fetchAPI('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: email,
                    password: 'Test@1234',
                })
            });
            console.log('Login Response:', loginRes.success);
            token = loginRes.data.accessToken;
            userId = loginRes.data.user._id;

            console.log('\nCreating/Getting Wallet');
            const walletRes = await fetchAPI('/wallet/me');
            console.log('Wallet Response:', walletRes);

            console.log('\nAdmin Funding Wallet (10000)');
            const fundRes = await fetchAPI('/admin/seed-wallet', {
                method: 'POST',
                body: JSON.stringify({ userId, amount: 10000 })
            });
            console.log('Fund Response:', fundRes);

            console.log('\nCreating Withdrawal (5000)');
            const reqKey = crypto.randomUUID();
            const withRes = await fetchAPI('/withdrawals', {
                method: 'POST',
                headers: { 'idempotency-key': reqKey },
                body: JSON.stringify({ amount: 5000, destination: 'bank-acc-123' })
            });
            console.log('Withdrawal Response:', withRes);
            const withId = withRes.data._id;

            console.log('\nTesting Idempotency (same key)...');
            const withRes2 = await fetchAPI('/withdrawals', {
                method: 'POST',
                headers: { 'idempotency-key': reqKey },
                body: JSON.stringify({ amount: 5000, destination: 'bank-acc-123' })
            });
            console.log('Idempotency Response (should be same):', withRes2.data._id === withId ? 'SUCCESS' : 'FAILED');
            expect(withRes2.data._id).toBe(withId); // Jest assertion

            console.log('\nGetting My Withdrawals');
            const myWithRes = await fetchAPI('/withdrawals/my');
            console.log(`Found ${myWithRes.data.length} withdrawals`);

            console.log('\nGetting My Transactions');
            const myTxRes = await fetchAPI('/transactions/my');
            console.log(`Found ${myTxRes.data.length} transactions`);

            console.log('\n--- Waiting 6 seconds for background worker to process withdrawal... ---');
            await new Promise(r => setTimeout(r, 6000));

            console.log('\nChecking final status of withdrawal');
            const withFinalRes = await fetchAPI(`/withdrawals/${withId}`);
            console.log('Final Withdrawal Status:', withFinalRes.data.status);

            console.log('\nChecking final wallet balance');
            const finalWalletRes = await fetchAPI('/wallet/me');
            console.log('Final Wallet Balance:', finalWalletRes.data.balance.$numberDecimal);

            console.log('\nChecking final transaction logs length');
            const finalTxRes = await fetchAPI('/transactions/my');
            console.log(`Found ${finalTxRes.data.length} transactions in total.`);

            console.log('\n--- ALL TESTS PASSED! ---');

        } catch (err: any) {
            console.error('Test Failed:', err.message);
            throw err;
        }
    }, 30000); // 30 second timeout for E2E flow
});
