#!/bin/bash
# PostgreSQL uzerinde uygulama denemesi (ayri worktree _wt/v5pg, kendi node_modules)
set -u
W=/c/Users/omerncr/Desktop/WASTE/_wt
S=/c/Users/omerncr/AppData/Local/Temp/claude/s/129069330922/scratchpad
L=$W/v5-pg-run.log
: > $L
cd $W/v5
# compose'un kullandigi parola: yeni kapsayici icin yeniden kaldir
POSTGRES_PASSWORD=x docker compose down -v >> $L 2>&1
export POSTGRES_PASSWORD=$(node -e "console.log(require('crypto').randomBytes(18).toString('hex'))")
docker compose up -d --wait >> $L 2>&1 || { echo "COMPOSE FAIL" >> $L; exit 1; }
export DATABASE_URL="postgresql://waste:${POSTGRES_PASSWORD}@localhost:5433/waste"
cd $W/v5pg/backend
node ../node_modules/prisma/build/index.js generate --schema $S/pg/schema.prisma >> $L 2>&1 || { echo "GEN FAIL" >> $L; exit 1; }
node ../node_modules/prisma/build/index.js db push --schema $S/pg/schema.prisma --skip-generate --accept-data-loss >> $L 2>&1 || { echo "PUSH FAIL" >> $L; exit 1; }
node ../node_modules/tsx/dist/cli.mjs --env-file=../../../waste-backend/backend/.env prisma/seed.ts >> $L 2>&1 || { echo "SEED FAIL" >> $L; exit 1; }
echo "SEED OK" >> $L
SCALE_DEVICE_KEY=$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))") PORT=3006 node ../node_modules/tsx/dist/cli.mjs --env-file=../../../waste-backend/backend/.env src/server.ts > $W/v5-pg-server.log 2>&1 &
SP=$!
sleep 10
cd $W/v5pg
DEMO_PASSWORD='Demo1234!' node node_modules/tsx/dist/cli.mjs $S/v5-smoke.ts http://127.0.0.1:3006/api/v1 > $W/v5-pg-smoke.log 2>&1; echo "SMOKE EXIT $?" >> $L
for t in 1000 10000; do
  DEMO_PASSWORD='Demo1234!' node node_modules/tsx/dist/cli.mjs backend/scripts/load/load-test.ts --base http://127.0.0.1:3006/api/v1 --users $t --duration 15 --out $W/v5-pg-load-$t.json > $W/v5-pg-load-$t.log 2>&1; echo "LOAD $t EXIT $?" >> $L
done
kill $SP 2>/dev/null
sed -i "s/${POSTGRES_PASSWORD}/***/g" $L $W/v5-pg-server.log 2>/dev/null
echo DONE >> $L
