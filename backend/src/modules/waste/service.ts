import { findActiveCollectionPoints, findActiveWasteTypes } from './repository.ts';
import {
  collectionPointOutSchema,
  wasteTypeOutSchema,
  type CollectionPointOut,
  type WasteTypeOut,
} from './schemas.ts';

export async function listWasteTypes(): Promise<WasteTypeOut[]> {
  const rows = await findActiveWasteTypes();
  return rows.map((r) => wasteTypeOutSchema.parse(r));
}

export async function listCollectionPoints(): Promise<CollectionPointOut[]> {
  const rows = await findActiveCollectionPoints();
  return rows.map((r) =>
    collectionPointOutSchema.parse({
      id: r.id,
      name: r.name,
      capacityKg: r.capacityKg,
      ...(r.address ? { address: r.address } : {}),
    }),
  );
}
