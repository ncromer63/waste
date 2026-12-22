#!/bin/bash
# kullanim: run-load.sh <agac> <etiket> <kademe:users:conc ...>
TREE="$1"; LABEL="$2"; shift 2
cd "$TREE/backend" || exit 1
export DATABASE_URL="file:./v5-perf.db" PORT=3007 HOST=127.0.0.1
export SCALE_DEVICE_KEY="$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")"
export DEMO_PASSWORD='Demo1234!'
rm -f prisma/v5-perf.db*
npx prisma migrate deploy >/dev/null 2>&1
npx tsx prisma/seed.ts >/dev/null 2>&1
node --env-file=../../../waste-backend/backend/.env --import tsx src/server.ts > "../../v5-perf-server-$LABEL.log" 2>&1 &
PID=$!
echo "$PID" > "../../v5-perf-$LABEL.pid"
for i in $(seq 1 40); do curl -s -o /dev/null http://127.0.0.1:3007/api/v1/health && break; sleep 0.5; done
for spec in "$@"; do
  IFS=: read U C <<< "$spec"
  node --import tsx scripts/load/load-test.ts --base http://127.0.0.1:3007/api/v1 --users "$U" --duration 15 --concurrency "$C" --out "../../v5-perf-$LABEL-$U.json" > /dev/null 2>&1
done
powershell -c "Get-NetTCPConnection -LocalPort 3007 -ErrorAction SilentlyContinue | % { Stop-Process -Id \$_.OwningProcess -Force }"
echo "bitti $LABEL"
