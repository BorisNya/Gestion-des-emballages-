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

export interface DepotRow {
  id: string;
  name: string;
  depot_type: string;
  status: string;
}

export interface PendingMovementRow {
  id: string;
  reference: string;
  quantity: number;
  status: string;
  movement_date: string;
  reason: string | null;
  source_depot_id: string | null;
  destination_depot_id: string | null;
}

export interface DebtAccountRow {
  id: string;
  status: string;
  debtor_depot_id: string;
  creditor_depot_id: string;
  item_id: string | null;
  created_at: string;
}

export async function fetchDepots(): Promise<DepotRow[]> {
  const { data, error } = await getClient().from("depots").select("id,name,depot_type,status").order("name");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createDepot(name: string, depotType: "DEPOT_PRINCIPAL" | "DEPOT_SECONDaire" | "BRASSERIE" | "CLIENT" | "PARTENAIRE") {
  const company = await getClient().rpc("bootstrap_tenant", { p_company_name: "Mon dépôt" });
  if (company.error) throw new Error(company.error.message);
  const { error } = await getClient().from("depots").insert({ company_id: company.data as string, name, depot_type: depotType, status: "ACTIVE" });
  if (error) throw new Error(error.message);
}

export async function fetchPendingMovements(): Promise<PendingMovementRow[]> {
  const { data, error } = await getClient().from("packaging_movements").select("id,reference,quantity,status,movement_date,reason,source_depot_id,destination_depot_id").eq("status", "EN_ATTENTE").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({ ...row, quantity: Number(row.quantity) }));
}

export async function validateMovement(movementId: string, decision: "VALIDÉ" | "REFUSÉ", reason: string) {
  const { error } = await getClient().rpc("validate_packaging_movement", { p_movement_id: movementId, p_decision: decision, p_reason: reason || null });
  if (error) throw new Error(error.message);
}

export async function fetchDebtAccounts(): Promise<DebtAccountRow[]> {
  const { data, error } = await getClient().from("debt_accounts").select("id,status,debtor_depot_id,creditor_depot_id,item_id,created_at").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function settleDebt(debtAccountId: string, quantity: number) {
  const key = crypto.randomUUID();
  const { error } = await getClient().rpc("settle_debt_account", { p_debt_account_id: debtAccountId, p_quantity: quantity, p_idempotency_key: key });
  if (error) throw new Error(error.message);
}

export async function closeBusinessDay(depotId: string, businessDate: string) {
  const { error } = await getClient().rpc("close_business_day", { p_depot_id: depotId, p_business_date: businessDate });
  if (error) throw new Error(error.message);
}

export interface CompanyRow {
  id: string;
  name: string;
  legal_name: string | null;
  status: string;
  timezone: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyOverview {
  id: string;
  name: string;
  legal_name: string | null;
  status: string;
  member_count: number;
  depot_count: number;
  item_count: number;
  movement_count: number;
  created_at: string;
}

export interface CompanyUserEmail {
  email: string;
}

export interface MembershipRow {
  id: string;
  company_id: string;
  user_id: string;
  role: "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE";
  status: string;
  created_at: string;
}

export async function fetchCompanies(): Promise<CompanyRow[]> {
  const { data: roleData, error: roleError } = await getClient().rpc("current_role");
  if (!roleError && roleData === "SUPER_ADMIN") {
    const { data, error } = await getClient().rpc("list_companies");
    if (error) throw new Error(error.message);
    return (data as CompanyRow[] | null) ?? [];
  }

  export async function fetchCompanyOverviews(): Promise<CompanyOverview[]> {
    const { data, error } = await getClient().rpc("list_company_overviews");
    if (error) throw new Error(error.message);
    return (data as CompanyOverview[] | null) ?? [];
  }

  export async function resetCompanyData(companyId: string): Promise<void> {
    const { error } = await getClient().rpc("reset_company_data", { p_company_id: companyId });
    if (error) throw new Error(error.message);
  }

  export async function deleteCompanyCompletely(companyId: string): Promise<void> {
    const { error } = await getClient().rpc("delete_company_completely", { p_company_id: companyId });
    if (error) throw new Error(error.message);
  }

  export async function fetchCompanyUserEmails(companyId: string): Promise<CompanyUserEmail[]> {
    const { data, error } = await getClient().rpc("list_company_user_emails", { p_company_id: companyId });
    if (error) throw new Error(error.message);
    return (data as CompanyUserEmail[] | null) ?? [];
  }
  const { data, error } = await getClient().from("companies").select("id,name,legal_name,status,timezone,phone,email,created_at,updated_at").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createCompany(name: string, legalName: string | null) {
  const { data, error } = await getClient().rpc("create_company", {
    p_name: name.trim(),
    p_legal_name: legalName?.trim() || null,
  });
  if (error) {
    if (error.message.includes("Permission super administrateur requise")) {
      throw new Error("Accès refusé : votre compte n’est pas identifié comme Super Administrateur.");
    }
    throw new Error(error.message);
  }
  if (!data) throw new Error("La société n’a pas pu être créée.");
}

export async function updateCompany(companyId: string, updates: { name?: string; legal_name?: string | null; status?: string }) {
  const { error } = await getClient().from("companies").update(updates).eq("id", companyId);
  if (error) throw new Error(error.message);
}

export async function deleteCompany(companyId: string) {
  const { error } = await getClient().from("companies").delete().eq("id", companyId);
  if (error) throw new Error(error.message);
}

export async function fetchMemberships(): Promise<MembershipRow[]> {
  const { data: roleData, error: roleError } = await getClient().rpc("current_role");
  if (!roleError && roleData === "SUPER_ADMIN") {
    const { data, error } = await getClient().rpc("list_memberships");
    if (error) throw new Error(error.message);
    return (data as MembershipRow[] | null) ?? [];
  }
  const { data, error } = await getClient().from("memberships").select("id,company_id,user_id,role,status,created_at").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchCurrentRole(): Promise<MembershipRow["role"] | null> {
  const { data, error } = await getClient().rpc("current_role");
  if (error) throw new Error(error.message);
  return (data as MembershipRow["role"] | null) ?? null;
}

export async function fetchCurrentCompanyId(): Promise<string | null> {
  const { data, error } = await getClient().rpc("current_company_id");
  if (error) throw new Error(error.message);
  return (data as string | null) ?? null;
}

export async function createMembership(email: string, _fullName: string | null, role: "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE", companyId: string | null) {
  if (!companyId) throw new Error("Sélectionnez une société avant d'ajouter un membre.");
  const { error } = await getClient().rpc("create_membership_by_email", {
    p_email: email,
    p_role: role,
    p_company_id: companyId,
  });
  if (error) throw new Error(error.message);
}

export async function createMembershipForUser(userId: string, role: "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE", companyId: string) {
  if (!companyId) throw new Error("Sélectionnez une société avant d'ajouter un membre.");
  const { error } = await getClient().rpc("create_membership_for_user", {
    p_user_id: userId,
    p_role: role,
    p_company_id: companyId,
  });
  if (error) throw new Error(error.message);
}
export async function updateMembership(membershipId: string, updates: { role?: "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE"; status?: string }) {
  const { error } = await getClient().from("memberships").update(updates).eq("id", membershipId);
  if (error) throw new Error(error.message);
}

export async function deleteMembership(membershipId: string) {
  const { error } = await getClient().from("memberships").delete().eq("id", membershipId);
  if (error) throw new Error(error.message);
}
