import type { MovementType } from "./packaging";

export interface Database {
  public: {
    Tables: {
      depots: {
        Row: { id: string; company_id: string; name: string; depot_type: "BRASSERIE" | "DEPOT_PRINCIPAL" | "DEPOT_SECONDaire" | "CLIENT" | "PARTENAIRE"; status: "ACTIVE" | "INACTIVE"; created_at: string };
        Insert: { id?: string; company_id: string; name: string; depot_type: "BRASSERIE" | "DEPOT_PRINCIPAL" | "DEPOT_SECONDaire" | "CLIENT" | "PARTENAIRE"; status?: "ACTIVE" | "INACTIVE"; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["depots"]["Insert"]>;
        Relationships: [];
      };
      debt_accounts: {
        Row: { id: string; company_id: string; debtor_depot_id: string; creditor_depot_id: string; item_id: string | null; status: "ACTIVE" | "SETTLED" | "CANCELLED"; created_at: string };
        Insert: { id?: string; company_id: string; debtor_depot_id: string; creditor_depot_id: string; item_id?: string | null; status?: "ACTIVE" | "SETTLED" | "CANCELLED"; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["debt_accounts"]["Insert"]>;
        Relationships: [];
      };
      packaging_items: {
        Row: {
          id: string;
          name: string;
          unit: string;
          available: number;
          circulating: number;
          threshold: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          unit: string;
          available?: number;
          circulating?: number;
          threshold?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["packaging_items"]["Insert"]>;
        Relationships: [];
      };
      packaging_movements: {
        Row: {
          id: string;
          type: MovementType;
          package_id: string;
          quantity: number;
          status: "BROUILLON" | "EN_ATTENTE" | "VALIDÉ" | "REFUSÉ" | "ANNULÉ" | "CONTREPASSÉ";
          reference: string;
          company_id: string;
          source_depot_id: string | null;
          destination_depot_id: string | null;
          created_by: string | null;
          approved_by: string | null;
          approved_at: string | null;
          idempotency_key: string | null;
          reason: string | null;
          partner: string | null;
          movement_date: string;
          note: string | null;
          damage_source: "available" | "circulating" | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          type: MovementType;
          package_id: string;
          quantity: number;
          status: "BROUILLON" | "EN_ATTENTE" | "VALIDÉ" | "REFUSÉ" | "ANNULÉ" | "CONTREPASSÉ";
          reference: string;
          company_id: string;
          source_depot_id: string | null;
          destination_depot_id: string | null;
          created_by: string | null;
          approved_by: string | null;
          approved_at: string | null;
          idempotency_key: string | null;
          reason: string | null;
          partner?: string | null;
          movement_date?: string;
          note?: string | null;
          damage_source?: "available" | "circulating" | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["packaging_movements"]["Insert"]>;
        Relationships: [];
      };
      companies: {
        Row: { id: string; name: string; legal_name: string | null; status: string; timezone: string | null; phone: string | null; email: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; legal_name?: string | null; status?: string; timezone?: string | null; phone?: string | null; email?: string | null; created_at?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["companies"]["Insert"]>;
        Relationships: [];
      };
      memberships: {
        Row: { id: string; company_id: string; user_id: string; role: "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE"; status: string; created_at: string };
        Insert: { id?: string; company_id: string; user_id: string; role?: "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE"; status?: string; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["memberships"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      bootstrap_tenant: { Args: { p_company_name?: string }; Returns: string };
      create_company: { Args: { p_name: string; p_legal_name?: string | null }; Returns: string };
      list_companies: { Args: Record<string, never>; Returns: Database["public"]["Tables"]["companies"]["Row"][] };
      list_memberships: { Args: Record<string, never>; Returns: Database["public"]["Tables"]["memberships"]["Row"][] };
      list_company_overviews: { Args: Record<string, never>; Returns: unknown[] };
      reset_company_data: { Args: { p_company_id: string }; Returns: unknown };
      delete_company_completely: { Args: { p_company_id: string }; Returns: unknown };
      list_company_user_emails: { Args: { p_company_id: string }; Returns: { email: string }[] };
      current_role: { Args: Record<string, never>; Returns: string };
      current_company_id: { Args: Record<string, never>; Returns: string };
      submit_packaging_movement: { Args: { p_idempotency_key: string; p_source_depot: string | null; p_destination_depot: string | null; p_item_id: string; p_quantity: number; p_movement_date?: string; p_reason?: string | null }; Returns: string };
      validate_packaging_movement: { Args: { p_movement_id: string; p_decision: "VALIDÉ" | "REFUSÉ"; p_reason?: string | null }; Returns: unknown };
      settle_debt_account: {
        Args: { p_debt_account_id: string; p_quantity: number; p_idempotency_key: string };
        Returns: string | null;
      };
      close_business_day: {
        Args: { p_depot_id: string; p_business_date: string };
        Returns: string | null;
      };
      create_membership_by_email: {
        Args: { p_email: string; p_role: string; p_company_id: string };
        Returns: string;
      };
      create_membership_for_user: {
        Args: { p_user_id: string; p_role: string; p_company_id: string };
        Returns: string;
      };
      record_packaging_movement: {
        Args: {
          p_type: MovementType;
          p_package_id: string;
          p_quantity: number;
          p_partner?: string | null;
          p_movement_date?: string;
          p_note?: string | null;
          p_damage_source?: "available" | "circulating" | null;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
