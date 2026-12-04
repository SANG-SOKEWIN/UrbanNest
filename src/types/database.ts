
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "agent_profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"is_active": boolean,"phone": string | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name": string,"id"?: string,"is_active"?: boolean,"phone"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"phone"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ai_usage": {
                  Row: {
                    "bucket": string,"day": string,"used": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"day": string,"used"?: number
                  }
                  Update: {
                    "bucket"?: string,"day"?: string,"used"?: number
                  }
                  Relationships: [
                    
                  ]
                },"amenities": {
                  Row: {
                    "created_at": string,"id": number,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lead_events": {
                  Row: {
                    "actor_id": string | null,"body": string,"created_at": string,"id": string,"lead_id": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"body": string,"created_at"?: string,"id"?: string,"lead_id": string,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"lead_id"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "agent_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lead_events_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "assigned_agent_id": string | null,"consented_at": string,"created_at": string,"email": string | null,"full_name": string,"id": string,"kind": Database["public"]['Enums']["lead_kind"],"message": string | null,"phone": string,"preferred_contact": string,"property_id": string | null,"reference": string,"source": string,"status": Database["public"]['Enums']["lead_status"],"submission_key": string,"topic": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_agent_id"?: string | null,"consented_at": string,"created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"kind": Database["public"]['Enums']["lead_kind"],"message"?: string | null,"phone": string,"preferred_contact": string,"property_id"?: string | null,"reference"?: string,"source"?: string,"status"?: Database["public"]['Enums']["lead_status"],"submission_key": string,"topic"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "assigned_agent_id"?: string | null,"consented_at"?: string,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["lead_kind"],"message"?: string | null,"phone"?: string,"preferred_contact"?: string,"property_id"?: string | null,"reference"?: string,"source"?: string,"status"?: Database["public"]['Enums']["lead_status"],"submission_key"?: string,"topic"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_assigned_agent_id_fkey"
      columns: ["assigned_agent_id"]
isOneToOne: false
      referencedRelation: "agent_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_logs": {
                  Row: {
                    "attempt_count": number,"attempted_at": string | null,"channel": string,"claimed_at": string | null,"created_at": string,"error": string | null,"id": string,"lead_id": string | null,"notification_type": string,"payload": NonNullable<Json>,"status": Database["public"]['Enums']["notification_status"],"updated_at": string,"viewing_request_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_count"?: number,"attempted_at"?: string | null,"channel": string,"claimed_at"?: string | null,"created_at"?: string,"error"?: string | null,"id"?: string,"lead_id"?: string | null,"notification_type": string,"payload"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["notification_status"],"updated_at"?: string,"viewing_request_id"?: string | null
                  }
                  Update: {
                    "attempt_count"?: number,"attempted_at"?: string | null,"channel"?: string,"claimed_at"?: string | null,"created_at"?: string,"error"?: string | null,"id"?: string,"lead_id"?: string | null,"notification_type"?: string,"payload"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["notification_status"],"updated_at"?: string,"viewing_request_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_logs_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_logs_viewing_request_id_fkey"
      columns: ["viewing_request_id"]
isOneToOne: false
      referencedRelation: "viewing_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"properties": {
                  Row: {
                    "agent_id": string | null,"area_sqm": number,"availability": Database["public"]['Enums']["availability_status"],"bathrooms": number,"bedrooms": number,"created_at": string,"description": (string)[],"district": string,"features": (string)[],"id": string,"is_featured": boolean,"listed_on": string,"location": string,"monthly_rent": number | null,"price": number | null,"publication_status": Database["public"]['Enums']["publication_status"],"purpose": Database["public"]['Enums']["listing_purpose"],"sale_price": number | null,"search_text": string | null,"slug": string,"title": string,"type": Database["public"]['Enums']["property_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_id"?: string | null,"area_sqm": number,"availability"?: Database["public"]['Enums']["availability_status"],"bathrooms": number,"bedrooms": number,"created_at"?: string,"description"?: (string)[],"district": string,"features"?: (string)[],"id"?: string,"is_featured"?: boolean,"listed_on"?: string,"location": string,"monthly_rent"?: number | null,"price"?: never,"publication_status"?: Database["public"]['Enums']["publication_status"],"purpose": Database["public"]['Enums']["listing_purpose"],"sale_price"?: number | null,"search_text"?: never,"slug": string,"title": string,"type": Database["public"]['Enums']["property_type"],"updated_at"?: string
                  }
                  Update: {
                    "agent_id"?: string | null,"area_sqm"?: number,"availability"?: Database["public"]['Enums']["availability_status"],"bathrooms"?: number,"bedrooms"?: number,"created_at"?: string,"description"?: (string)[],"district"?: string,"features"?: (string)[],"id"?: string,"is_featured"?: boolean,"listed_on"?: string,"location"?: string,"monthly_rent"?: number | null,"price"?: never,"publication_status"?: Database["public"]['Enums']["publication_status"],"purpose"?: Database["public"]['Enums']["listing_purpose"],"sale_price"?: number | null,"search_text"?: never,"slug"?: string,"title"?: string,"type"?: Database["public"]['Enums']["property_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "properties_agent_id_fkey"
      columns: ["agent_id"]
isOneToOne: false
      referencedRelation: "agent_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"property_amenities": {
                  Row: {
                    "amenity_id": number,"created_at": string,"position": number,"property_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amenity_id": number,"created_at"?: string,"position"?: number,"property_id": string,"updated_at"?: string
                  }
                  Update: {
                    "amenity_id"?: number,"created_at"?: string,"position"?: number,"property_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_amenities_amenity_id_fkey"
      columns: ["amenity_id"]
isOneToOne: false
      referencedRelation: "amenities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "property_amenities_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"property_images": {
                  Row: {
                    "alt": string,"created_at": string,"credit_license": string | null,"credit_source": string | null,"id": string,"path": string,"position": number,"property_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt": string,"created_at"?: string,"credit_license"?: string | null,"credit_source"?: string | null,"id"?: string,"path": string,"position": number,"property_id": string,"updated_at"?: string
                  }
                  Update: {
                    "alt"?: string,"created_at"?: string,"credit_license"?: string | null,"credit_source"?: string | null,"id"?: string,"path"?: string,"position"?: number,"property_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_images_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "bucket": string,"hits": number,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"hits"?: number,"window_start": string
                  }
                  Update: {
                    "bucket"?: string,"hits"?: number,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"viewing_requests": {
                  Row: {
                    "agent_id": string | null,"created_at": string,"id": string,"lead_id": string,"notes": string | null,"preferred_date": string,"preferred_time": string,"property_id": string,"scheduled_date": string | null,"scheduled_time": string | null,"status": Database["public"]['Enums']["viewing_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_id"?: string | null,"created_at"?: string,"id"?: string,"lead_id": string,"notes"?: string | null,"preferred_date": string,"preferred_time": string,"property_id": string,"scheduled_date"?: string | null,"scheduled_time"?: string | null,"status"?: Database["public"]['Enums']["viewing_status"],"updated_at"?: string
                  }
                  Update: {
                    "agent_id"?: string | null,"created_at"?: string,"id"?: string,"lead_id"?: string,"notes"?: string | null,"preferred_date"?: string,"preferred_time"?: string,"property_id"?: string,"scheduled_date"?: string | null,"scheduled_time"?: string | null,"status"?: Database["public"]['Enums']["viewing_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "viewing_requests_agent_id_fkey"
      columns: ["agent_id"]
isOneToOne: false
      referencedRelation: "agent_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "viewing_requests_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: true
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "viewing_requests_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "claim_notification":
{ Args: { "p_id": string,"p_max_attempts"?: number }; Returns: {
              "kind": Database["public"]['Enums']["lead_kind"],"preferred_date": string,"preferred_time": string,"property_title": string,"reference": string,"status": string,"submitted_at": string
            }[]
                           },
"consume_ai_quota":
{ Args: { "p_minute_limit": number,"p_pool": string,"p_pool_limit": number,"p_visitor": string,"p_visitor_limit": number }; Returns: boolean
                           },
"current_agent_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hit_rate_limit":
{ Args: { "p_bucket": string,"p_limit": number,"p_window_seconds": number }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"new_lead_reference":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"purge_expired_enquiries":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"related_properties":
{ Args: { "max_results"?: number,"property_id": string }; Returns: {
              "agent_id": string | null,
"area_sqm": number,
"availability": Database["public"]['Enums']["availability_status"],
"bathrooms": number,
"bedrooms": number,
"created_at": string,
"description": (string)[],
"district": string,
"features": (string)[],
"id": string,
"is_featured": boolean,
"listed_on": string,
"location": string,
"monthly_rent": number | null,
"price": number | null,
"publication_status": Database["public"]['Enums']["publication_status"],
"purpose": Database["public"]['Enums']["listing_purpose"],
"sale_price": number | null,
"search_text": string | null,
"slug": string,
"title": string,
"type": Database["public"]['Enums']["property_type"],
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "properties"
        isOneToOne: false
        isSetofReturn: true
      } },
"save_property":
{ Args: { "p": Json }; Returns: string
                           },
"set_publication":
{ Args: { "p_id": string,"p_status": Database["public"]['Enums']["publication_status"] }; Returns: undefined
                           },
"submit_enquiry":
{ Args: { "p_email"?: string,"p_full_name": string,"p_kind": Database["public"]['Enums']["lead_kind"],"p_message"?: string,"p_phone": string,"p_preferred_contact": string,"p_preferred_date"?: string,"p_preferred_time"?: string,"p_property_id"?: string,"p_submission_key": string,"p_topic"?: string }; Returns: {
              "duplicate": boolean,"notification_id": string,"reference": string
            }[]
                           }
          }
          Enums: {
            "availability_status": "available"|"under_offer"|"unavailable","lead_kind": "property"|"consultation"|"viewing","lead_status": "new"|"contacted"|"viewing_scheduled"|"negotiating"|"closed"|"lost","listing_purpose": "sale"|"rent","notification_status": "pending"|"sent"|"failed","property_type": "Villa"|"Apartment"|"Townhouse"|"House","publication_status": "draft"|"published"|"archived","viewing_status": "pending"|"confirmed"|"completed"|"cancelled"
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
            "availability_status": ["available", "under_offer", "unavailable"],"lead_kind": ["property", "consultation", "viewing"],"lead_status": ["new", "contacted", "viewing_scheduled", "negotiating", "closed", "lost"],"listing_purpose": ["sale", "rent"],"notification_status": ["pending", "sent", "failed"],"property_type": ["Villa", "Apartment", "Townhouse", "House"],"publication_status": ["draft", "published", "archived"],"viewing_status": ["pending", "confirmed", "completed", "cancelled"]
          }
        }
} as const
