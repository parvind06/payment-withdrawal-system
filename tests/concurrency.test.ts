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
    return { ok: res.ok, status: res.status, data };
}

describe('Wallet & Withdrawal Concurrency Tests', () => {
    it('should prevent double spending across 50 simultaneous parallel requests', async () => {
        try {
            console.log('--- Starting Fintech Concurrency Tests ---');

            // 1. Setup User (Login as existing user)
            const email = 'parvind@gmail.com';
            console.log(`\nLogging in user: ${email}`);
            const loginRes = await fetchAPI('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: email,
                    password: 'Test@1234',
                })
            });
            if (!loginRes.ok) throw new Error('Login failed: ' + JSON.stringify(loginRes.data));
            token = loginRes.data.data.accessToken;
            userId = loginRes.data.data.user._id;

            // 2. Setup Wallet & Funding
            console.log('\nCreating Wallet & Funding with 10,000 INR');
            await fetchAPI('/wallet/me');
            await fetchAPI('/admin/seed-wallet', {
                method: 'POST',
                body: JSON.stringify({ userId, amount: 10000 })
            });
            const initialWallet = await fetchAPI('/wallet/me');
            console.log(`Initial Balance: ${initialWallet.data.data.balance.$numberDecimal}`);

            // 3. Spawning 50 concurrent requests for 250 INR each. 
            // Total attempting 12,500 INR (should fail eventually as balance is 10,000)
            console.log('\nSpawning 50 concurrent withdrawal requests of 250 INR each...');
            const promises = [];
            for (let i = 0; i < 50; i++) {
                const reqKey = crypto.randomUUID();
                promises.push(
                    fetchAPI('/withdrawals', {
                        method: 'POST',
                        headers: { 'idempotency-key': reqKey },
                        body: JSON.stringify({ amount: 250, destination: `bank-acc-${i}` })
                    })
                );
            }

            const results = await Promise.all(promises);

            const successes = results.filter(r => r.ok && r.status === 201).length;
            const insufficientFunds = results.filter(r => !r.ok && r.data.message.includes('Insufficient balance')).length;
            const otherErrors = results.filter(r => !r.ok && !r.data.message.includes('Insufficient balance'));

            console.log('\n--- 50 Concurrent Requests Results ---');
            console.log(`Successful deductions: ${successes} (Expected max 40 since 40 * 250 = 10,000)`);
            console.log(`Insufficient Funds prevented: ${insufficientFunds}`);
            if (otherErrors.length > 0) console.error('Other Errors:', otherErrors);

            expect(successes).toBeLessThanOrEqual(40);

            // 4. Test Idempotency with exact same key 10 times concurrently
            console.log('\nFunding wallet with 5,000 INR for idempotency test...');
            await fetchAPI('/admin/seed-wallet', {
                method: 'POST',
                body: JSON.stringify({ userId, amount: 5000 })
            });

            console.log('\nSpawning 10 concurrent requests with the EXACT SAME Idempotency Key...');
            const sameKey = crypto.randomUUID();
            const idempPromises = [];
            for (let i = 0; i < 10; i++) {
                idempPromises.push(
                    fetchAPI('/withdrawals', {
                        method: 'POST',
                        headers: { 'idempotency-key': sameKey },
                        body: JSON.stringify({ amount: 1000, destination: `idemp-bank-acc` })
                    })
                );
            }

            const idempResults = await Promise.all(idempPromises);
            const idempSuccesses = idempResults.filter(r => r.status === 201 || r.status === 200).length;

            // Count how many unique IDs we got back even across 200/201
            const uniqueIds = new Set(idempResults.filter(r => r.data?.data?._id).map(r => r.data.data._id));

            console.log('\n--- 10 Concurrent Idempotent Requests Results ---');
            console.log(`Responses (20x status): ${idempSuccesses}`);
            console.log(`Unique Withdrawal Records Created: ${uniqueIds.size} (CRITICAL: MUST BE 1)`);

            expect(uniqueIds.size).toBe(1);

            console.log('\nChecking final wallet balance after all concurrency attempts');
            const finalWalletRes = await fetchAPI('/wallet/me');
            console.log('Final Wallet Balance:', finalWalletRes.data.data.balance.$numberDecimal);

        } catch (err: any) {
            console.error('Test Failed:', err.message);
            throw err;
        }
    }, 60000);
});
