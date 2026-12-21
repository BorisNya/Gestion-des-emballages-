import type {
  NewPackagingItem,
  NewPackagingMovement,
  PackagingData,
} from "../models/packaging";
import { supabase } from "./supabaseClient";

function getClient() {
  if (!supabase) {
    throw new Error("Configuration Supabase absente. Créez un fichier .env.local.");
  }
  return supabase;
}

async function fetchAll<T>(
  queryFactory: (from: number, to: number) => PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
  }>,
): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await queryFactory(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export async function fetchPackagingData(): Promise<PackagingData> {
  const client = getClient();
  const [packages, movements] = await Promise.all([
    fetchAll((from, to) =>
      client
        .from("packaging_items")
        .select("id,name,unit,available,circulating,threshold")
        .order("name")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      client
        .from("packaging_movements")
        .select("id,type,package_id,quantity,partner,movement_date,note,damage_source,created_at")
        .order("movement_date", { ascending: false })
        .order("created_at", { ascending: false })
        .range(from, to),
    ),
  ]);
  return {
    packages,
    movements: movements.map((movement) => ({
      id: movement.id,
      type: movement.type,
      packageId: movement.package_id,
      quantity: movement.quantity,
      partner: movement.partner ?? "",
      date: movement.movement_date,
      note: movement.note ?? "",
      damageSource: movement.damage_source ?? "",
      createdAt: movement.created_at,
    })),
  };
}

export async function createPackagingItem(item: NewPackagingItem): Promise<void> {
  const { error } = await getClient().from("packaging_items").insert(item);
  if (error) throw new Error(error.message);
}

export async function createPackagingMovement(
  movement: NewPackagingMovement,
): Promise<void> {
  const { error } = await getClient().rpc("record_packaging_movement", {
    p_type: movement.type,
    p_package_id: movement.packageId,
    p_quantity: movement.quantity,
    p_partner: movement.partner || null,
    p_movement_date: movement.date,
    p_note: movement.note || null,
    p_damage_source: movement.damageSource ?? null,
  });
  if (error) throw new Error(error.message);
}

export function subscribeToPackagingChanges(onChange: () => void) {
  const client = getClient();
  return client
    .channel("shared-packaging-data")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "packaging_items" },
      onChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "packaging_movements" },
      onChange,
    )
    .subscribe();
}

export async function removePackagingSubscription(channel: ReturnType<typeof subscribeToPackagingChanges>) {
  if (supabase) await supabase.removeChannel(channel);
}
