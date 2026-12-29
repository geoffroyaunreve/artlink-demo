export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type PublicationStatus = "draft" | "published" | "archived";

export type Database = {
  public: {
    Tables: {
      catalog_collection_items: {
        Row: {
          first_seen_at: string;
          last_changed_at: string;
          last_seen_at: string;
          observations: Json;
          source_url: string;
        };
        Insert: {
          first_seen_at?: string;
          last_changed_at?: string;
          last_seen_at?: string;
          observations?: Json;
          source_url: string;
        };
        Update: {
          first_seen_at?: string;
          last_changed_at?: string;
          last_seen_at?: string;
          observations?: Json;
          source_url?: string;
        };
        Relationships: [];
      };
      catalog_collection_runs: {
        Row: {
          changed_count: number;
          discovered_count: number;
          error_messages: Json;
          finished_at: string | null;
          id: string;
          residency_count: number;
          source_key: string;
          started_at: string;
          status: string;
        };
        Insert: {
          changed_count?: number;
          discovered_count?: number;
          error_messages?: Json;
          finished_at?: string | null;
          id?: string;
          residency_count?: number;
          source_key: string;
          started_at?: string;
          status?: string;
        };
        Update: {
          changed_count?: number;
          discovered_count?: number;
          error_messages?: Json;
          finished_at?: string | null;
          id?: string;
          residency_count?: number;
          source_key?: string;
          started_at?: string;
          status?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          slug: string;
          official_name: string | null;
          name_zh: string | null;
          name_en: string;
          description_zh: string | null;
          description_en: string | null;
          website_url: string | null;
          country_code: string | null;
          city_zh: string | null;
          city_en: string | null;
          publication_status: PublicationStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["organizations"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organizations"]["Insert"]>;
        Relationships: [];
      };
      residency_programs: {
        Row: {
          id: string;
          organization_id: string;
          slug: string;
          name_zh: string | null;
          name_en: string;
          summary_zh: string | null;
          summary_en: string;
          description_zh: string | null;
          description_en: string;
          category_code: string | null;
          classification_evidence: Json | null;
          region_code: string | null;
          country_code: string | null;
          city_zh: string | null;
          city_en: string | null;
          map_latitude: number | null;
          map_longitude: number | null;
          map_coordinate_source_url: string | null;
          discipline_codes: string[];
          medium_codes: string[];
          theme_codes: string[];
          publication_status: PublicationStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["residency_programs"]["Row"], "id" | "created_at" | "updated_at" | "map_latitude" | "map_longitude" | "map_coordinate_source_url" | "classification_evidence"> & {
          classification_evidence?: Json | null;
          map_latitude?: number | null;
          map_longitude?: number | null;
          map_coordinate_source_url?: string | null;
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["residency_programs"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "residency_programs_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      opportunities: {
        Row: {
          destination_country_codes: string[];
          collection_source_url: string | null;
          collection_content_hash: string | null;
          preparation_fingerprint: string | null;
          source_collected_at: string | null;
          source_summary_en: string | null;
          source_description_en: string | null;
          id: string;
          residency_program_id: string;
          slug: string;
          title_zh: string | null;
          title_en: string;
          application_open_at: string | null;
          deadline_type: "fixed" | "rolling";
          deadline_precision: "exact_timestamp" | "date_only" | "ambiguous" | "not_applicable";
          deadline_raw_text: string;
          deadline_source_language: string;
          deadline_at: string | null;
          deadline_date: string | null;
          deadline_timezone: string | null;
          deadline_notes_zh: string | null;
          deadline_notes_en: string | null;
          residency_start_on: string | null;
          residency_end_on: string | null;
          duration_zh: string | null;
          duration_en: string | null;
          application_url: string;
          source_name: string;
          source_url: string;
          source_checked_at: string | null;
          verification_status: "draft" | "verified" | "source_listed" | "rejected";
          verified_at: string | null;
          publication_status: PublicationStatus;
          published_at: string | null;
          featured_rank: number | null;
          funding_type: "fully_funded" | "partially_funded" | "self_funded" | "unknown";
          application_fee_status: "free" | "paid" | "unknown";
          application_fee_amount: number | null;
          application_fee_currency: string | null;
          program_fee_status: "free" | "paid" | "unknown";
          program_fee_amount: number | null;
          program_fee_currency: string | null;
          accommodation_status: "provided" | "subsidized" | "self_arranged" | "unknown";
          studio_status: "provided" | "shared" | "not_provided" | "unknown";
          stipend_status: "provided" | "not_provided" | "unknown";
          travel_support_status: "provided" | "partial" | "not_provided" | "unknown";
          cost_details_zh: string | null;
          cost_details_en: string | null;
          support_details_zh: string | null;
          support_details_en: string | null;
          requirements_zh: string[];
          requirements_en: string[];
          eligibility_zh: string[];
          eligibility_en: string[];
          risk_notes_zh: string[];
          risk_notes_en: string[];
          application_languages: string[];
          accepts_international: boolean | null;
          accepts_students: boolean | null;
          suitable_for_emerging_artists: boolean | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["opportunities"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["opportunities"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "opportunities_residency_program_id_fkey";
            columns: ["residency_program_id"];
            isOneToOne: false;
            referencedRelation: "residency_programs";
            referencedColumns: ["id"];
          },
        ];
      };
      applications: {
        Row: { id: string; user_id: string; opportunity_slug: string; created_at: string };
        Insert: { id?: string; user_id: string; opportunity_slug: string; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["applications"]["Insert"]>;
        Relationships: [];
      };
      application_custom_items: {
        Row: Database["public"]["Tables"]["application_custom_items"]["Insert"] & { item_id: string; created_at: string };
        Insert: { user_id: string; application_id: string; group_id: string; kind: "file" | "check"; label: string };
        Update: never;
        Relationships: [];
      };
      application_steps: {
        Row: Database["public"]["Tables"]["application_steps"]["Insert"] & { custom_item_id: string | null };
        Insert: { user_id: string; application_id: string; item_id: string; state: "done" | "excluded" };
        Update: Partial<Database["public"]["Tables"]["application_steps"]["Insert"]>;
        Relationships: [];
      };
      application_attachments: {
        Row: Database["public"]["Tables"]["application_attachments"]["Insert"] & { custom_item_id: string | null };
        Insert: { user_id: string; application_id: string; item_id: string; material_id: string; linked: boolean };
        Update: Partial<Database["public"]["Tables"]["application_attachments"]["Insert"]>;
        Relationships: [];
      };
      material_library: {
        Row: { id: string; user_id: string; name: string; size: number; category: string | null; reusable: boolean; created_at: string };
        Insert: { id?: string; user_id: string; name: string; size: number; category?: string | null; reusable?: boolean; created_at?: string };
        Update: { category?: string | null; reusable?: boolean };
        Relationships: [];
      };
      profiles: {
        Row: {
          user_id: string;
          display_name: string;
          avatar_data: string | null;
        };
        Insert: {
          user_id: string;
          display_name: string;
          avatar_data?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      residency_preferences: {
        Row: { user_id: string; filters: Json };
        Insert: { user_id: string; filters: Json };
        Update: Partial<Database["public"]["Tables"]["residency_preferences"]["Insert"]>;
        Relationships: [];
      };
      favorite_groups: {
        Row: { id: string; user_id: string; name: string; created_at: string };
        Insert: { id?: string; user_id: string; name: string; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["favorite_groups"]["Insert"]>;
        Relationships: [];
      };
      saved_opportunities: {
        Row: {
          user_id: string;
          opportunity_slug: string;
          created_at: string;
          group_id: string | null;
          note: string;
          reminder_days: number | null;
        };
        Insert: {
          user_id: string;
          opportunity_slug: string;
          created_at?: string;
          group_id?: string | null;
          note?: string;
          reminder_days?: number | null;
        };
        Update: Partial<Database["public"]["Tables"]["saved_opportunities"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "saved_group_owner";
            columns: ["user_id", "group_id"];
            isOneToOne: false;
            referencedRelation: "favorite_groups";
            referencedColumns: ["user_id", "id"];
          },
          {
            foreignKeyName: "saved_opportunities_opportunity_slug_fkey";
            columns: ["opportunity_slug"];
            isOneToOne: false;
            referencedRelation: "opportunities";
            referencedColumns: ["slug"];
          },
        ];
      };
      catalog_import_drafts: {
        Row: {
          opportunity_slug: string;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          opportunity_slug: string;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["catalog_import_drafts"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      delete_my_account: { Args: Record<never, never>; Returns: undefined };
      publish_program_classification_draft: {
        Args: { target_slug: string; expected_payload: Json };
        Returns: boolean;
      };
      publish_source_listing_draft: {
        Args: { target_slug: string; expected_payload: Json };
        Returns: boolean;
      };
      record_catalog_collection_item: {
        Args: { channel: string; candidate: Json };
        Returns: boolean;
      };
      archive_catalog_opportunity: {
        Args: { target_slug: string };
        Returns: string;
      };
      publish_catalog_import_draft: {
        Args: { target_slug: string; reactivate_archived?: boolean };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
