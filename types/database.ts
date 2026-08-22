// Tipos generados a mano a partir de supabase/migrations/20260101000001_init_schema.sql.
// Una vez que el proyecto esté vinculado a una instancia real de Supabase, regenerar con:
//   npx supabase gen types typescript --linked > types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// Los montos (numeric de Postgres) viajan como string vía PostgREST para no
// perder precisión — ver lib/money.ts para el formateo.
type Money = string;

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          name: string;
          trade_name: string | null;
          logo_url: string | null;
          phone: string | null;
          whatsapp: string | null;
          address: string | null;
          email: string | null;
          business_hours: string | null;
          receipt_footer_text: string | null;
          whatsapp_templates: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["companies"]["Row"], "id" | "created_at" | "updated_at">> & {
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["companies"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          company_id: string;
          full_name: string;
          role: "admin" | "technician";
          phone: string | null;
          created_at: string;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["profiles"]["Row"], "id" | "created_at">> & {
          id: string;
          company_id: string;
          full_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      company_invites: {
        Row: {
          id: string;
          company_id: string;
          email: string;
          role: "admin" | "technician";
          invited_by: string | null;
          created_at: string;
          accepted_at: string | null;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["company_invites"]["Row"], "id" | "created_at">> & {
          company_id: string;
          email: string;
        };
        Update: Partial<Database["public"]["Tables"]["company_invites"]["Insert"]>;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          company_id: string;
          full_name: string;
          dni: string | null;
          phone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["customers"]["Row"], "id" | "created_at" | "updated_at">> & {
          company_id: string;
          full_name: string;
          phone: string;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>;
        Relationships: [];
      };
      suppliers: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          contact_phone: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["suppliers"]["Row"], "id" | "created_at">> & {
          company_id: string;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["suppliers"]["Insert"]>;
        Relationships: [];
      };
      equipment_categories: {
        Row: {
          id: string;
          company_id: string | null;
          name: string;
          slug: string;
          created_at: string;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["equipment_categories"]["Row"], "id" | "created_at">> & {
          name: string;
          slug: string;
        };
        Update: Partial<Database["public"]["Tables"]["equipment_categories"]["Insert"]>;
        Relationships: [];
      };
      repairs: {
        Row: {
          id: string;
          company_id: string;
          order_number: string | null;
          customer_id: string;
          category_id: string | null;
          equipment_type_manual: string | null;
          brand: string | null;
          model: string | null;
          serial_number: string | null;
          password_pattern: string | null;
          accessories: string | null;
          declared_fault: string | null;
          physical_condition: string | null;
          observations: string | null;
          status:
            | "ingresado"
            | "presupuesto"
            | "aceptado"
            | "rechazado"
            | "reparado"
            | "sin_reparacion"
            | "retirado_sin_reparacion"
            | "retirado_y_reparado";
          profit_amount: Money;
          total_amount: Money;
          total_paid: Money;
          balance: Money;
          entry_date: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<
          Omit<
            Database["public"]["Tables"]["repairs"]["Row"],
            "id" | "order_number" | "total_amount" | "total_paid" | "balance" | "created_at" | "updated_at"
          >
        > & {
          company_id: string;
          customer_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["repairs"]["Insert"]>;
        Relationships: [];
      };
      repair_items: {
        Row: {
          id: string;
          repair_id: string;
          company_id: string;
          item_type: "part" | "labor" | "other";
          description: string;
          quantity: string;
          supplier_id: string | null;
          cost_amount: Money;
          charged_amount: Money;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<
          Omit<Database["public"]["Tables"]["repair_items"]["Row"], "id" | "created_at" | "updated_at">
        > & {
          repair_id: string;
          company_id: string;
          item_type: "part" | "labor" | "other";
          description: string;
        };
        Update: Partial<Database["public"]["Tables"]["repair_items"]["Insert"]>;
        Relationships: [];
      };
      repair_status_history: {
        Row: {
          id: string;
          repair_id: string;
          company_id: string;
          previous_status: string | null;
          new_status: string;
          changed_by: string | null;
          changed_at: string;
          note: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          repair_id: string;
          company_id: string;
          amount: Money;
          payment_method: "cash" | "transfer" | "card" | "other";
          payment_date: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["payments"]["Row"], "id" | "created_at">> & {
          repair_id: string;
          company_id: string;
          amount: Money;
          payment_method: "cash" | "transfer" | "card" | "other";
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>;
        Relationships: [];
      };
      deliveries: {
        Row: {
          id: string;
          repair_id: string;
          company_id: string;
          delivery_type: "retirado_reparado" | "retirado_sin_reparacion";
          delivered_at: string;
          delivered_by: string | null;
          total_amount: Money;
          total_paid: Money;
          balance: Money;
          notes: string | null;
          created_at: string;
        };
        Insert: Partial<Omit<Database["public"]["Tables"]["deliveries"]["Row"], "id" | "created_at">> & {
          repair_id: string;
          company_id: string;
          delivery_type: "retirado_reparado" | "retirado_sin_reparacion";
        };
        Update: Partial<Database["public"]["Tables"]["deliveries"]["Insert"]>;
        Relationships: [];
      };
      order_sequences: {
        Row: { company_id: string; last_number: number };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_company_and_owner: {
        Args: { p_company_name: string; p_full_name: string };
        Returns: string;
      };
      accept_company_invite: {
        Args: Record<string, never>;
        Returns: string;
      };
      get_my_company_id: {
        Args: Record<string, never>;
        Returns: string;
      };
    };
  };
}
