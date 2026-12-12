export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      niches: {
        Row: {
          id: string
          name: string
          slug: string
          sort: number | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          slug: string
          sort?: number | null
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          sort?: number | null
        }
        Relationships: []
      }
      offers: {
        Row: {
          active_ads: number | null
          ad_library_url: string | null
          advertiser: string
          checkout_platform: string | null
          checkout_raw: string | null
          checkout_url: string | null
          created_at: string | null
          days_seen: number | null
          days_total: number | null
          earliest_start: string | null
          example_ad_url: string | null
          face_dependent: string | null
          funnel: string | null
          hook: string | null
          id: string
          is_public_sample: boolean
          landing_url: string | null
          months_running: number | null
          niche: string
          page_id: string | null
          price: string | null
          price_status: string
          product: string | null
          rank: number
          run_id: string
          score: number | null
        }
        ComputedFields: never
        Insert: {
          active_ads?: number | null
          ad_library_url?: string | null
          advertiser: string
          checkout_platform?: string | null
          checkout_raw?: string | null
          checkout_url?: string | null
          created_at?: string | null
          days_seen?: number | null
          days_total?: number | null
          earliest_start?: string | null
          example_ad_url?: string | null
          face_dependent?: string | null
          funnel?: string | null
          hook?: string | null
          id?: string
          is_public_sample?: boolean
          landing_url?: string | null
          months_running?: number | null
          niche: string
          page_id?: string | null
          price?: string | null
          price_status: string
          product?: string | null
          rank: number
          run_id: string
          score?: number | null
        }
        Update: {
          active_ads?: number | null
          ad_library_url?: string | null
          advertiser?: string
          checkout_platform?: string | null
          checkout_raw?: string | null
          checkout_url?: string | null
          created_at?: string | null
          days_seen?: number | null
          days_total?: number | null
          earliest_start?: string | null
          example_ad_url?: string | null
          face_dependent?: string | null
          funnel?: string | null
          hook?: string | null
          id?: string
          is_public_sample?: boolean
          landing_url?: string | null
          months_running?: number | null
          niche?: string
          page_id?: string | null
          price?: string | null
          price_status?: string
          product?: string | null
          rank?: number
          run_id?: string
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "offers_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "runs"
            referencedColumns: ["id"]
          },
        ]
      }
      runs: {
        Row: {
          advertisers_analyzed: number | null
          created_at: string | null
          days_collected: number | null
          id: string
          niche_counts: Json | null
          niches: string[]
          notes: string | null
          offers_count: number | null
          run_date: string
          total_active_ads: number | null
          unique_ads: number | null
        }
        ComputedFields: never
        Insert: {
          advertisers_analyzed?: number | null
          created_at?: string | null
          days_collected?: number | null
          id?: string
          niche_counts?: Json | null
          niches: string[]
          notes?: string | null
          offers_count?: number | null
          run_date: string
          total_active_ads?: number | null
          unique_ads?: number | null
        }
        Update: {
          advertisers_analyzed?: number | null
          created_at?: string | null
          days_collected?: number | null
          id?: string
          niche_counts?: Json | null
          niches?: string[]
          notes?: string | null
          offers_count?: number | null
          run_date?: string
          total_active_ads?: number | null
          unique_ads?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
