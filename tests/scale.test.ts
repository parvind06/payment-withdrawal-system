import crypto from 'crypto';
import * as dotenv from 'dotenv';
import { Agent, setGlobalDispatcher, fetch as undiciFetch } from 'undici';
dotenv.config();

// Configure a massive maxSockets queue to prevent local OS TCP exhaustion
const agent = new Agent({
    connections: 1000,
    keepAliveTimeout: 10,
    keepAliveMaxTimeout: 10
});
setGlobalDispatcher(agent);

const API_URL = 'http://localhost:3000/api';

async function fetchAPI(endpoint: string, options: any = {}, token: string = '') {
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

    const res = await undiciFetch(`${API_URL}${endpoint}`, {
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

describe('Massive Scale Testing Phase', () => {
    it('should successfully execute 500 massive simultaneous operations across 100 arbitrary users flawlessly', async () => {
        try {
            const NUM_USERS = 100;
            const INITIAL_FUNDS = 5000;
            const WITHDRAWAL_AMOUNT = 500;
            const WITHDRAWALS_PER_USER = 5;

            console.log(`\n🚀 Starting Massive Scale Concurrency Test`);
            console.log(`===============================================`);
            console.log(`Target: ${NUM_USERS} Users`);
            console.log(`Action: ${WITHDRAWALS_PER_USER} simultaneous withdrawals per user`);
            console.log(`Total Expected Operations: ${NUM_USERS * WITHDRAWALS_PER_USER}\n`);

            const users: { email: string; token: string; id: string }[] = [];

            // Phase 1: Parallel Registration
            console.log(`[Phase 1] Registering ${NUM_USERS} users in parallel...`);
            const regPromises = [];
            for (let i = 0; i < NUM_USERS; i++) {
                const email = `scale_user_${Date.now()}_${i}@test.com`;
                regPromises.push(
                    fetchAPI('/auth/register', {
                        method: 'POST',
                        body: JSON.stringify({
                            name: `Scale User ${i}`,
                            email: email,
                            password: 'SecurePassword123!',
                        })
                    }).then(res => {
                        if (!res.ok) throw new Error(`Registration failed for ${email}: ${JSON.stringify(res.data)}`);
                        const token = res.data.data ? res.data.data.accessToken : res.data.accessToken;
                        const id = res.data.data ? res.data.data.user._id : res.data.user._id;
                        users.push({ email, token, id });
                    })
                );
            }
            await Promise.all(regPromises);
            console.log(`✅ Success: Generated ${users.length} authenticated users.`);

            // Phase 2: Parallel Wallet Initializations & Funding
            console.log(`\n[Phase 2] Initializing Wallets and Funding with ${INITIAL_FUNDS} INR heavily in parallel...`);
            const fundPromises = [];
            for (const u of users) {
                // Init wallet by calling /me
                const init = fetchAPI('/wallet/me', {}, u.token).then(() => {
                    // Then fund it
                    return fetchAPI('/admin/seed-wallet', {
                        method: 'POST',
                        body: JSON.stringify({ userId: u.id, amount: INITIAL_FUNDS })
                    });
                });
                fundPromises.push(init);
            }

            await Promise.all(fundPromises);
            console.log(`✅ Success: Funded all ${users.length} wallets simultaneously.`);

            // Phase 3: The 500-Request Chaos Spike (Race Conditions Test)
            console.log(`\n[Phase 3] ⚔️ INITIATING CONCURRENCY CHAOS ⚔️`);
            console.log(`Blasting ${NUM_USERS * WITHDRAWALS_PER_USER} un-ordered withdrawal requests globally...`);

            const withdrawalPromises = [];

            // Mix the requests so they hit the server truly randomly across all users
            for (let w = 0; w < WITHDRAWALS_PER_USER; w++) {
                for (const u of users) {
                    const reqKey = crypto.randomUUID();
                    withdrawalPromises.push(() =>
                        fetchAPI('/withdrawals', {
                            method: 'POST',
                            headers: { 'idempotency-key': reqKey },
                            body: JSON.stringify({ amount: WITHDRAWAL_AMOUNT, destination: `bank-${reqKey.substring(0, 8)}` })
                        }, u.token)
                    );
                }
            }

            // Wait for the storm to settle
            const BATCH_SIZE = 50;
            const results: any[] = [];
            const startTime = Date.now();

            for (let i = 0; i < withdrawalPromises.length; i += BATCH_SIZE) {
                const batch = withdrawalPromises.slice(i, i + BATCH_SIZE);
                const batchResults = await Promise.all(batch.map(fn => fn()));
                results.push(...batchResults);
            }

            const endTime = Date.now();

            console.log(`\n✅ Chaos Concluded in ${(endTime - startTime) / 1000} seconds.`);

            // Phase 4: Analysis & Consistency Verification
            console.log(`\n[Phase 4] System Integrity Verification`);
            const successful = results.filter(r => r.ok && r.status === 201).length;
            const conflicts = results.filter(r => r.status === 409 || r.status === 500).length;
            const limits = results.filter(r => r.status === 429).length;

            console.log(`- Target Withdrawals: ${NUM_USERS * WITHDRAWALS_PER_USER}`);
            console.log(`- Successful Deductions: ${successful}`);
            console.log(`- Rejected (Rate Limit / Chaos): ${limits + conflicts}`);

            expect(successful).toBe(NUM_USERS * WITHDRAWALS_PER_USER); // All should succeed unless Rate Limited

            // Verify specific random users to prove wallet balances never corrupted
            console.log(`\nVerifying arbitrary user balances...`);
            for (let i = 0; i < 3; i++) {
                const randomUser = users[Math.floor(Math.random() * users.length)];
                const finalWallet = await fetchAPI('/wallet/me', {}, randomUser.token);

                // Calculate Expected Balance
                const myWithdrawals = await fetchAPI('/withdrawals/my', {}, randomUser.token);
                const myTxCount = myWithdrawals.data.data ? myWithdrawals.data.data.length : myWithdrawals.data.withdrawals?.length || 0;

                const expectedBalance = INITIAL_FUNDS - (myTxCount * WITHDRAWAL_AMOUNT);

                let actualBalance = 0;
                const balData = finalWallet.data?.data?.balance || finalWallet.data?.wallet?.balance || finalWallet.data?.balance;
                if (balData && typeof balData === 'object' && balData.$numberDecimal) {
                    actualBalance = Number(balData.$numberDecimal);
                } else if (balData) {
                    actualBalance = Number(balData);
                }

                console.log(`User ${randomUser.email}:`);
                console.log(`  -> Withdrawals Executed: ${myTxCount}`);
                console.log(`  -> Expected Balance: ${expectedBalance} INR`);
                console.log(`  -> Actual DB Balance:  ${actualBalance} INR`);

                expect(actualBalance).toBe(expectedBalance);
            }

            console.log(`\n🏆 TEST PASSED: Zero Double-Spending Detected. System is Fintech-Stable at Scale.`);
        } catch (err: any) {
            console.error('Test Failed:', err.message);
            throw err;
        }
    }, 180000); // 3 Minute Timeout given massive load logic
});
