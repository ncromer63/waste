import fs from 'node:fs';
const f = 'tests/deposit-limit.test.ts';
let s = fs.readFileSync(f, 'utf8');
const old = `    app = createApp({ maxPendingDeposits: 2 });
    expect((await post(citizenCookie, body())).status).toBe(201);
    const results = await Promise.all([post(citizenCookie, body()), post(citizenCookie, body())]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 429]);
    expect(await prismaClient.deposit.count({ where: { userId: citizenId, status: 'PENDING' } })).toBe(2);`;
if (!s.includes(old)) throw new Error('yok');
s = s.replace(old, `    app = createApp({ maxPendingDeposits: 5 });
    // 10 esZamanli istek: tam 5 kabul, 5 red; 500 (SQLITE_BUSY) olmamali.
    const results = await Promise.all(Array.from({ length: 10 }, () => post(citizenCookie, body())));
    const statuses = results.map((res) => res.status);
    expect(statuses.filter((st) => st === 201)).toHaveLength(5);
    expect(statuses.filter((st) => st === 429)).toHaveLength(5);
    expect(await prismaClient.deposit.count({ where: { userId: citizenId, status: 'PENDING' } })).toBe(5);`);
fs.writeFileSync(f, s);
