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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          booking_time: string
          created_at: string
          group_number: number | null
          id: string
          interview_id: string
          is_walkin: boolean
          panel: string | null
          slot_id: string | null
          status: Database["public"]["Enums"]["booking_status"]
          student_email: string
          student_name: string
          student_phone: string
        }
        Insert: {
          booking_time?: string
          created_at?: string
          group_number?: number | null
          id?: string
          interview_id: string
          is_walkin?: boolean
          panel?: string | null
          slot_id?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          student_email: string
          student_name: string
          student_phone: string
        }
        Update: {
          booking_time?: string
          created_at?: string
          group_number?: number | null
          id?: string
          interview_id?: string
          is_walkin?: boolean
          panel?: string | null
          slot_id?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          student_email?: string
          student_name?: string
          student_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_interview_id_fkey"
            columns: ["interview_id"]
            isOneToOne: false
            referencedRelation: "interviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "slots"
            referencedColumns: ["id"]
          },
        ]
      }
      certifications: {
        Row: {
          booking_id: string
          certificate_url: string | null
          created_at: string
          id: string
          is_scheduled: boolean
          is_sent: boolean
          scheduled_time: string | null
          sent_at: string | null
        }
        Insert: {
          booking_id: string
          certificate_url?: string | null
          created_at?: string
          id?: string
          is_scheduled?: boolean
          is_sent?: boolean
          scheduled_time?: string | null
          sent_at?: string | null
        }
        Update: {
          booking_id?: string
          certificate_url?: string | null
          created_at?: string
          id?: string
          is_scheduled?: boolean
          is_sent?: boolean
          scheduled_time?: string | null
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          attitude_behavior: number
          award: Database["public"]["Enums"]["award_type"]
          booking_id: string
          communication_skills: number
          confidence_body_language: number
          evaluated_at: string
          evaluated_by: string | null
          feedback: string | null
          id: string
          problem_solving: number
          technical_knowledge: number
          total_score: number
        }
        Insert: {
          attitude_behavior: number
          award: Database["public"]["Enums"]["award_type"]
          booking_id: string
          communication_skills: number
          confidence_body_language: number
          evaluated_at?: string
          evaluated_by?: string | null
          feedback?: string | null
          id?: string
          problem_solving: number
          technical_knowledge: number
          total_score?: number
        }
        Update: {
          attitude_behavior?: number
          award?: Database["public"]["Enums"]["award_type"]
          booking_id?: string
          communication_skills?: number
          confidence_body_language?: number
          evaluated_at?: string
          evaluated_by?: string | null
          feedback?: string | null
          id?: string
          problem_solving?: number
          technical_knowledge?: number
          total_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      interviews: {
        Row: {
          batch: string | null
          break_duration: number
          created_at: string
          created_by: string | null
          end_time: string
          id: string
          interview_date: string
          is_active: boolean
          panels: number
          slot_duration: number
          start_time: string
          title: string
          total_slots: number
          updated_at: string
        }
        Insert: {
          batch?: string | null
          break_duration?: number
          created_at?: string
          created_by?: string | null
          end_time: string
          id?: string
          interview_date: string
          is_active?: boolean
          panels?: number
          slot_duration?: number
          start_time: string
          title: string
          total_slots?: number
          updated_at?: string
        }
        Update: {
          batch?: string | null
          break_duration?: number
          created_at?: string
          created_by?: string | null
          end_time?: string
          id?: string
          interview_date?: string
          is_active?: boolean
          panels?: number
          slot_duration?: number
          start_time?: string
          title?: string
          total_slots?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      slots: {
        Row: {
          created_at: string
          end_time: string
          group_number: number
          id: string
          interview_id: string
          is_booked: boolean
          panel: string
          start_time: string
          time_slot: string
        }
        Insert: {
          created_at?: string
          end_time: string
          group_number: number
          id?: string
          interview_id: string
          is_booked?: boolean
          panel: string
          start_time: string
          time_slot: string
        }
        Update: {
          created_at?: string
          end_time?: string
          group_number?: number
          id?: string
          interview_id?: string
          is_booked?: boolean
          panel?: string
          start_time?: string
          time_slot?: string
        }
        Relationships: [
          {
            foreignKeyName: "slots_interview_id_fkey"
            columns: ["interview_id"]
            isOneToOne: false
            referencedRelation: "interviews"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          approval_token: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["admin_status"]
          user_id: string
        }
        Insert: {
          approval_token?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["admin_status"]
          user_id: string
        }
        Update: {
          approval_token?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["admin_status"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_admin_status: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      admin_status: "pending" | "approved" | "rejected"
      app_role: "admin" | "user"
      award_type: "excellent" | "very_good" | "good" | "average" | "poor"
      booking_status: "pending" | "done" | "absent"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      admin_status: ["pending", "approved", "rejected"],
      app_role: ["admin", "user"],
      award_type: ["excellent", "very_good", "good", "average", "poor"],
      booking_status: ["pending", "done", "absent"],
    },
  },
} as const
