f=src/app/screens.test.tsx
sed -i "s|import { EraseAccountSection } from|import { EraseAccountSection, finishAfterErase } from|; s|import { StoreOfferCard } from|import { StoreOfferCard, createIdempotencyKeys, isDefinitiveRedeemFailure } from|; s|import { TransparencyDaysList } from|import { TransparencyDaysList, TransparencySummaryStrip } from|; s|import { LoyaltyCard } from|import { LoyaltyCard, ReceiptRow } from|; s|^  OrgDashboard,|  OrgDashboard,\n  ReceiptSummary,|" $f
sed -i "0,/^import type {/s||import { ApiError } from '../services/api.ts';\nimport type {|" $f
