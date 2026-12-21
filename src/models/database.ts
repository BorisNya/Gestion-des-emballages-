import type { MovementType } from "./packaging";

export interface Database {
  public: {
    Tables: {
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
          partner?: string | null;
          movement_date?: string;
          note?: string | null;
          damage_source?: "available" | "circulating" | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["packaging_movements"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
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
