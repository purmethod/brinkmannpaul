
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "applications": {
                  Row: {
                    "bio": string | null,"cert_level": number,"certificate_path": string,"country": string,"created_at": string,"email": string,"full_name": string,"id": string,"instagram": string | null,"instructor_id": string | null,"motivation": string,"phone": string | null,"photo_path": string | null,"referral_code": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"sessions_led": number,"status": Database["public"]['Enums']["instructor_status"],"video_url": string,"website": string | null,"years_experience": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"cert_level": number,"certificate_path": string,"country": string,"created_at"?: string,"email": string,"full_name": string,"id"?: string,"instagram"?: string | null,"instructor_id"?: string | null,"motivation": string,"phone"?: string | null,"photo_path"?: string | null,"referral_code"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"sessions_led": number,"status"?: Database["public"]['Enums']["instructor_status"],"video_url": string,"website"?: string | null,"years_experience": number
                  }
                  Update: {
                    "bio"?: string | null,"cert_level"?: number,"certificate_path"?: string,"country"?: string,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"instagram"?: string | null,"instructor_id"?: string | null,"motivation"?: string,"phone"?: string | null,"photo_path"?: string | null,"referral_code"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"sessions_led"?: number,"status"?: Database["public"]['Enums']["instructor_status"],"video_url"?: string,"website"?: string | null,"years_experience"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "applications_instructor_id_fkey"
      columns: ["instructor_id"]
isOneToOne: false
      referencedRelation: "instructors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "applications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contributions": {
                  Row: {
                    "amount_cents": number,"created_at": string,"currency": string,"email": string | null,"full_name": string | null,"id": string,"stripe_session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"currency"?: string,"email"?: string | null,"full_name"?: string | null,"id"?: string,"stripe_session_id": string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"currency"?: string,"email"?: string | null,"full_name"?: string | null,"id"?: string,"stripe_session_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"house_blocks": {
                  Row: {
                    "created_at": string,"created_by": string | null,"ends_on": string,"id": string,"note": string | null,"starts_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"ends_on": string,"id"?: string,"note"?: string | null,"starts_on": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"ends_on"?: string,"id"?: string,"note"?: string | null,"starts_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "house_blocks_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"house_bookings": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"ends_on": string,"id": string,"instructor_id": string,"note": string | null,"starts_on": string,"status": Database["public"]['Enums']["booking_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"ends_on": string,"id"?: string,"instructor_id": string,"note"?: string | null,"starts_on": string,"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"ends_on"?: string,"id"?: string,"instructor_id"?: string,"note"?: string | null,"starts_on"?: string,"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "house_bookings_instructor_id_fkey"
      columns: ["instructor_id"]
isOneToOne: false
      referencedRelation: "instructors"
      referencedColumns: ["id"]
    }
                  ]
                },"house_settings": {
                  Row: {
                    "beds": number,"id": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "beds"?: number,"id"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "beds"?: number,"id"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ideas": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"idea": string,"link": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name": string,"id"?: string,"idea": string,"link"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"idea"?: string,"link"?: string | null,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"instructors": {
                  Row: {
                    "approved_at": string | null,"bio": string | null,"cert_level": number,"country": string | null,"created_at": string,"display_name": string,"headline": string | null,"id": string,"instagram": string | null,"photo_path": string | null,"sessions_led": number | null,"slug": string,"status": Database["public"]['Enums']["instructor_status"],"updated_at": string,"video_url": string | null,"website": string | null,"years_experience": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"bio"?: string | null,"cert_level": number,"country"?: string | null,"created_at"?: string,"display_name": string,"headline"?: string | null,"id": string,"instagram"?: string | null,"photo_path"?: string | null,"sessions_led"?: number | null,"slug": string,"status"?: Database["public"]['Enums']["instructor_status"],"updated_at"?: string,"video_url"?: string | null,"website"?: string | null,"years_experience"?: number | null
                  }
                  Update: {
                    "approved_at"?: string | null,"bio"?: string | null,"cert_level"?: number,"country"?: string | null,"created_at"?: string,"display_name"?: string,"headline"?: string | null,"id"?: string,"instagram"?: string | null,"photo_path"?: string | null,"sessions_led"?: number | null,"slug"?: string,"status"?: Database["public"]['Enums']["instructor_status"],"updated_at"?: string,"video_url"?: string | null,"website"?: string | null,"years_experience"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "instructors_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"login_requests": {
                  Row: {
                    "created_at": string,"email_hash": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email_hash": string,"id"?: never
                  }
                  Update: {
                    "created_at"?: string,"email_hash"?: string,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"plaque_spots": {
                  Row: {
                    "description": string,"key": string,"label": string,"places": number,"price_cents": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"key": string,"label": string,"places": number,"price_cents"?: number,"sort"?: number
                  }
                  Update: {
                    "description"?: string,"key"?: string,"label"?: string,"places"?: number,"price_cents"?: number,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"plaques": {
                  Row: {
                    "amount_cents": number,"created_at": string,"currency": string,"email": string,"full_name": string,"held_until": string | null,"id": string,"inscription": string,"note": string | null,"paid_at": string | null,"spot": string,"status": string,"stripe_session_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"currency"?: string,"email": string,"full_name": string,"held_until"?: string | null,"id"?: string,"inscription": string,"note"?: string | null,"paid_at"?: string | null,"spot": string,"status"?: string,"stripe_session_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"currency"?: string,"email"?: string,"full_name"?: string,"held_until"?: string | null,"id"?: string,"inscription"?: string,"note"?: string | null,"paid_at"?: string | null,"spot"?: string,"status"?: string,"stripe_session_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plaques_spot_fkey"
      columns: ["spot"]
isOneToOne: false
      referencedRelation: "plaque_spots"
      referencedColumns: ["key"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string | null,"id": string,"phone": string | null,"role": Database["public"]['Enums']["app_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"referral_codes": {
                  Row: {
                    "code": string,"created_at": string,"instructor_id": string,"used_at": string | null,"used_by_application": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"instructor_id": string,"used_at"?: string | null,"used_by_application"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"instructor_id"?: string,"used_at"?: string | null,"used_by_application"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "referral_codes_instructor_id_fkey"
      columns: ["instructor_id"]
isOneToOne: false
      referencedRelation: "instructors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referral_codes_used_by_application_fkey"
      columns: ["used_by_application"]
isOneToOne: false
      referencedRelation: "applications"
      referencedColumns: ["id"]
    }
                  ]
                },"registrations": {
                  Row: {
                    "cancelled_at": string | null,"confirmed_at": string | null,"created_at": string,"email": string,"full_name": string,"health_confirmed": boolean,"id": string,"paid_status": Database["public"]['Enums']["paid_status"],"phone": string,"retreat_id": string,"status": Database["public"]['Enums']["registration_status"],"updated_at": string,"user_id": string,"waiver_accepted": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"confirmed_at"?: string | null,"created_at"?: string,"email": string,"full_name": string,"health_confirmed": boolean,"id"?: string,"paid_status"?: Database["public"]['Enums']["paid_status"],"phone": string,"retreat_id": string,"status": Database["public"]['Enums']["registration_status"],"updated_at"?: string,"user_id": string,"waiver_accepted": boolean
                  }
                  Update: {
                    "cancelled_at"?: string | null,"confirmed_at"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string,"health_confirmed"?: boolean,"id"?: string,"paid_status"?: Database["public"]['Enums']["paid_status"],"phone"?: string,"retreat_id"?: string,"status"?: Database["public"]['Enums']["registration_status"],"updated_at"?: string,"user_id"?: string,"waiver_accepted"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "registrations_retreat_id_fkey"
      columns: ["retreat_id"]
isOneToOne: false
      referencedRelation: "retreats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "registrations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"retreats": {
                  Row: {
                    "approved_at": string | null,"booking_id": string | null,"capacity": number,"cover_path": string | null,"created_at": string,"currency": string,"description": string,"duration_days": number,"ends_on": string | null,"id": string,"instructor_id": string,"price_cents": number,"program": string | null,"review_note": string | null,"seats_taken": number,"slug": string,"starts_on": string,"status": Database["public"]['Enums']["retreat_status"],"submitted_at": string | null,"summary": string | null,"title": string,"updated_at": string,"waitlist_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"booking_id"?: string | null,"capacity": number,"cover_path"?: string | null,"created_at"?: string,"currency"?: string,"description": string,"duration_days": number,"ends_on"?: never,"id"?: string,"instructor_id": string,"price_cents": number,"program"?: string | null,"review_note"?: string | null,"seats_taken"?: number,"slug": string,"starts_on": string,"status"?: Database["public"]['Enums']["retreat_status"],"submitted_at"?: string | null,"summary"?: string | null,"title": string,"updated_at"?: string,"waitlist_count"?: number
                  }
                  Update: {
                    "approved_at"?: string | null,"booking_id"?: string | null,"capacity"?: number,"cover_path"?: string | null,"created_at"?: string,"currency"?: string,"description"?: string,"duration_days"?: number,"ends_on"?: never,"id"?: string,"instructor_id"?: string,"price_cents"?: number,"program"?: string | null,"review_note"?: string | null,"seats_taken"?: number,"slug"?: string,"starts_on"?: string,"status"?: Database["public"]['Enums']["retreat_status"],"submitted_at"?: string | null,"summary"?: string | null,"title"?: string,"updated_at"?: string,"waitlist_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "retreats_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "house_bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "retreats_instructor_id_fkey"
      columns: ["instructor_id"]
isOneToOne: false
      referencedRelation: "instructors"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "approve_application":
{ Args: { "p_application_id": string,"p_user_id": string }; Returns: {
              "codes": (string)[],"instructor_slug": string
            }[]
                           },
"cancel_registration":
{ Args: { "p_registration_id": string }; Returns: {
              "promoted_id": string
            }[]
                           },
"house_beds":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"house_calendar":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "day": string,"mine": boolean,"state": string
            }[]
                           },
"house_schedule":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "ends_on": string,"instructor_name": string,"instructor_slug": string,"kind": string,"places_left": number,"retreat_slug": string,"retreat_title": string,"starts_on": string
            }[]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_approved_instructor":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_client_call":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"new_referral_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"plaque_is_taken":
{ Args: { "p_held_until": string,"p_status": string }; Returns: boolean
                           },
"plaque_places":
{ Args: Record<PropertyKey, never>; Returns: {
              "description": string,"key": string,"label": string,"places": number,"places_left": number,"price_cents": number
            }[]
                           },
"plaque_wall":
{ Args: Record<PropertyKey, never>; Returns: {
              "inscription": string,"spot_label": string
            }[]
                           },
"promote_waitlist":
{ Args: { "p_retreat_id": string }; Returns: string[]
                           },
"promote_waitlist_internal":
{ Args: { "p_retreat_id": string }; Returns: string[]
                           },
"register_for_retreat":
{ Args: { "p_full_name": string,"p_health_confirmed": boolean,"p_phone": string,"p_retreat_id": string,"p_waiver_accepted": boolean }; Returns: {
              "registration_id": string,"status": Database["public"]['Enums']["registration_status"],"waitlist_position": number
            }[]
                           },
"register_for_retreat_as":
{ Args: { "p_full_name": string,"p_health_confirmed": boolean,"p_phone": string,"p_retreat_id": string,"p_user_id": string,"p_waiver_accepted": boolean }; Returns: {
              "is_new": boolean,"registration_id": string,"status": Database["public"]['Enums']["registration_status"],"waitlist_position": number
            }[]
                           },
"reject_application":
{ Args: { "p_application_id": string }; Returns: undefined
                           },
"reserve_plaque":
{ Args: { "p_email": string,"p_full_name": string,"p_inscription": string,"p_minutes"?: number,"p_note"?: string,"p_spot": string }; Returns: {
              "amount_cents": number,"outcome": string,"plaque_id": string,"spot_label": string
            }[]
                           },
"slugify":
{ Args: { "value": string }; Returns: string
                           },
"submit_application":
{ Args: { "p_bio"?: string,"p_cert_level": number,"p_certificate_path": string,"p_country": string,"p_email": string,"p_full_name": string,"p_instagram"?: string,"p_motivation": string,"p_phone"?: string,"p_photo_path"?: string,"p_referral_code": string,"p_sessions_led": number,"p_video_url": string,"p_website"?: string,"p_years_experience": number }; Returns: {
              "application_id": string,"outcome": string
            }[]
                           }
          }
          Enums: {
            "app_role": "admin"|"instructor"|"participant","booking_status": "requested"|"confirmed"|"declined"|"cancelled","instructor_status": "pending"|"approved"|"rejected","paid_status": "unpaid"|"pending"|"paid"|"refunded"|"waived","registration_status": "confirmed"|"waitlisted"|"cancelled","retreat_status": "draft"|"pending"|"approved"|"rejected"|"cancelled"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "app_role": ["admin", "instructor", "participant"],"booking_status": ["requested", "confirmed", "declined", "cancelled"],"instructor_status": ["pending", "approved", "rejected"],"paid_status": ["unpaid", "pending", "paid", "refunded", "waived"],"registration_status": ["confirmed", "waitlisted", "cancelled"],"retreat_status": ["draft", "pending", "approved", "rejected", "cancelled"]
          }
        }
} as const
