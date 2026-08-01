export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      aviation_inquiries: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          intent: string;
          leg_id: string | null;
          notes: string | null;
          passengers: number | null;
          phone: string;
          source: string | null;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          full_name: string;
          id?: string;
          intent: string;
          leg_id?: string | null;
          notes?: string | null;
          passengers?: number | null;
          phone: string;
          source?: string | null;
          submitted_at?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          intent?: string;
          leg_id?: string | null;
          notes?: string | null;
          passengers?: number | null;
          phone?: string;
          source?: string | null;
          submitted_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          amount: number | null;
          created_at: string;
          currency: string;
          details: Json;
          id: string;
          product_type: string;
          reference: string;
          status: string;
          supplier: string | null;
          title: string;
          travel_date: string | null;
          trip_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          amount?: number | null;
          created_at?: string;
          currency?: string;
          details?: Json;
          id?: string;
          product_type: string;
          reference: string;
          status?: string;
          supplier?: string | null;
          title: string;
          travel_date?: string | null;
          trip_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number | null;
          created_at?: string;
          currency?: string;
          details?: Json;
          id?: string;
          product_type?: string;
          reference?: string;
          status?: string;
          supplier?: string | null;
          title?: string;
          travel_date?: string | null;
          trip_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_trip_id_fkey";
            columns: ["trip_id"];
            isOneToOne: false;
            referencedRelation: "trips";
            referencedColumns: ["id"];
          },
        ];
      };
      catalogue_events: {
        Row: {
          created_at: string;
          event_type: string;
          filters: Json;
          id: string;
          kind: string | null;
          query: string | null;
          slug: string | null;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          event_type: string;
          filters?: Json;
          id?: string;
          kind?: string | null;
          query?: string | null;
          slug?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          filters?: Json;
          id?: string;
          kind?: string | null;
          query?: string | null;
          slug?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          category: string;
          created_at: string;
          email: string;
          id: string;
          message: string;
          name: string;
          phone: string | null;
          status: string;
          subject: string;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          category?: string;
          created_at?: string;
          email: string;
          id?: string;
          message: string;
          name: string;
          phone?: string | null;
          status?: string;
          subject: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          email?: string;
          id?: string;
          message?: string;
          name?: string;
          phone?: string | null;
          status?: string;
          subject?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      documents: {
        Row: {
          created_at: string;
          doc_type: string;
          expires_on: string | null;
          file_path: string | null;
          id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          doc_type: string;
          expires_on?: string | null;
          file_path?: string | null;
          id?: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          doc_type?: string;
          expires_on?: string | null;
          file_path?: string | null;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          created_at: string;
          email_enabled: boolean;
          id: string;
          marketing_enabled: boolean;
          sms_enabled: boolean;
          trip_alerts: boolean;
          updated_at: string;
          user_id: string;
          whatsapp_enabled: boolean;
        };
        Insert: {
          created_at?: string;
          email_enabled?: boolean;
          id?: string;
          marketing_enabled?: boolean;
          sms_enabled?: boolean;
          trip_alerts?: boolean;
          updated_at?: string;
          user_id: string;
          whatsapp_enabled?: boolean;
        };
        Update: {
          created_at?: string;
          email_enabled?: boolean;
          id?: string;
          marketing_enabled?: boolean;
          sms_enabled?: boolean;
          trip_alerts?: boolean;
          updated_at?: string;
          user_id?: string;
          whatsapp_enabled?: boolean;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          company: string | null;
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
          phone: string | null;
          tier: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          company?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
          phone?: string | null;
          tier?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          company?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          tier?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      quote_requests: {
        Row: {
          budget: string | null;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          message: string | null;
          party_size: number | null;
          phone: string | null;
          product_kind: string;
          product_slug: string;
          product_title: string;
          status: string;
          travel_month: string | null;
          user_id: string | null;
        };
        Insert: {
          budget?: string | null;
          created_at?: string;
          email: string;
          full_name: string;
          id?: string;
          message?: string | null;
          party_size?: number | null;
          phone?: string | null;
          product_kind: string;
          product_slug: string;
          product_title: string;
          status?: string;
          travel_month?: string | null;
          user_id?: string | null;
        };
        Update: {
          budget?: string | null;
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          message?: string | null;
          party_size?: number | null;
          phone?: string | null;
          product_kind?: string;
          product_slug?: string;
          product_title?: string;
          status?: string;
          travel_month?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      saved_items: {
        Row: {
          created_at: string;
          details: Json;
          id: string;
          item_type: string;
          label: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          details?: Json;
          id?: string;
          item_type: string;
          label: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          details?: Json;
          id?: string;
          item_type?: string;
          label?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      travellers: {
        Row: {
          created_at: string;
          date_of_birth: string | null;
          frequent_flyer: string | null;
          full_name: string;
          id: string;
          nationality: string | null;
          passport_expiry: string | null;
          passport_number: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          date_of_birth?: string | null;
          frequent_flyer?: string | null;
          full_name: string;
          id?: string;
          nationality?: string | null;
          passport_expiry?: string | null;
          passport_number?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          date_of_birth?: string | null;
          frequent_flyer?: string | null;
          full_name?: string;
          id?: string;
          nationality?: string | null;
          passport_expiry?: string | null;
          passport_number?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      trips: {
        Row: {
          created_at: string;
          destination: string | null;
          end_date: string | null;
          id: string;
          name: string;
          notes: string | null;
          start_date: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          destination?: string | null;
          end_date?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          start_date?: string | null;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          destination?: string | null;
          end_date?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          start_date?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "super_admin" | "admin" | "agent" | "b2b" | "b2c";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "admin", "agent", "b2b", "b2c"],
    },
  },
} as const;
