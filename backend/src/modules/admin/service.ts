import { getMethodology } from '../../shared/methodology.ts';
import { gToKg, whToKwh } from '../../shared/units.ts';
import { readAdminDashboardSnapshot, type AdminDashboardSnapshot } from './repository.ts';
import {
  adminDashboardOutSchema,
  type AdminDashboardOut,
  type AdminWasteTypeBreakdown,
} from './schemas.ts';
import { parseOutput } from '../../shared/output.ts';

function compareWasteTypeBreakdown(a: AdminWasteTypeBreakdown, b: AdminWasteTypeBreakdown): number {
  if (b.verifiedKg !== a.verifiedKg) return b.verifiedKg - a.verifiedKg;
  if (a.code < b.code) return -1;
  if (a.code > b.code) return 1;
  return 0;
}

function buildWasteTypeBreakdown(snapshot: AdminDashboardSnapshot): AdminWasteTypeBreakdown[] {
  const wasteTypesById = new Map(snapshot.wasteTypes.map((wt) => [wt.id, wt]));
  const items: AdminWasteTypeBreakdown[] = [];

  for (const row of snapshot.byWasteType) {
    if (row.verifiedWeightG <= 0) continue;
    const wasteType = wasteTypesById.get(row.wasteTypeId);
    if (!wasteType) continue;
    items.push({
      code: wasteType.code,
      name: wasteType.name,
      verifiedKg: gToKg(row.verifiedWeightG),
    });
  }

  return items.sort(compareWasteTypeBreakdown);
}

/** Yonetim ozeti yalniz VERIFIED kayitlari ve vatandas sayisini toplar; yeniden hesap yapmaz. */
export async function getAdminDashboard(): Promise<AdminDashboardOut> {
  const snapshot = await readAdminDashboardSnapshot();

  return parseOutput(adminDashboardOutSchema, {
    verifiedKg: gToKg(snapshot.verifiedWeightG),
    co2eAvoidedKg: gToKg(snapshot.co2eAvoidedG),
    energyKwh: whToKwh(snapshot.energyWh),
    userCount: snapshot.userCount,
    pendingCount: snapshot.pendingCount,
    byWasteType: buildWasteTypeBreakdown(snapshot),
    includesDemoData: snapshot.includesDemoData,
    methodology: getMethodology(),
  });
}
