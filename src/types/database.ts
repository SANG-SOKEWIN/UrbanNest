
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
                },"leads": {
                  Row: {
                    "assigned_agent_id": string | null,"created_at": string,"email": string,"full_name": string,"id": string,"message": string | null,"phone": string | null,"property_id": string | null,"source": string,"status": Database["public"]['Enums']["lead_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_agent_id"?: string | null,"created_at"?: string,"email": string,"full_name": string,"id"?: string,"message"?: string | null,"phone"?: string | null,"property_id"?: string | null,"source"?: string,"status"?: Database["public"]['Enums']["lead_status"],"updated_at"?: string
                  }
                  Update: {
                    "assigned_agent_id"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"message"?: string | null,"phone"?: string | null,"property_id"?: string | null,"source"?: string,"status"?: Database["public"]['Enums']["lead_status"],"updated_at"?: string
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
                    "attempted_at": string | null,"channel": string,"created_at": string,"error": string | null,"id": string,"lead_id": string | null,"payload": NonNullable<Json>,"status": Database["public"]['Enums']["notification_status"],"updated_at": string,"viewing_request_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempted_at"?: string | null,"channel": string,"created_at"?: string,"error"?: string | null,"id"?: string,"lead_id"?: string | null,"payload"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["notification_status"],"updated_at"?: string,"viewing_request_id"?: string | null
                  }
                  Update: {
                    "attempted_at"?: string | null,"channel"?: string,"created_at"?: string,"error"?: string | null,"id"?: string,"lead_id"?: string | null,"payload"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["notification_status"],"updated_at"?: string,"viewing_request_id"?: string | null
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
                    "agent_id"?: string | null,"area_sqm": number,"availability"?: Database["public"]['Enums']["availability_status"],"bathrooms": number,"bedrooms": number,"created_at"?: string,"description"?: (string)[],"district": string,"features"?: (string)[],"id": string,"is_featured"?: boolean,"listed_on"?: string,"location": string,"monthly_rent"?: number | null,"price"?: never,"publication_status"?: Database["public"]['Enums']["publication_status"],"purpose": Database["public"]['Enums']["listing_purpose"],"sale_price"?: number | null,"search_text"?: never,"slug": string,"title": string,"type": Database["public"]['Enums']["property_type"],"updated_at"?: string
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
                },"viewing_requests": {
                  Row: {
                    "created_at": string,"id": string,"lead_id": string,"notes": string | null,"preferred_date": string | null,"property_id": string,"status": Database["public"]['Enums']["viewing_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"lead_id": string,"notes"?: string | null,"preferred_date"?: string | null,"property_id": string,"status"?: Database["public"]['Enums']["viewing_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"lead_id"?: string,"notes"?: string | null,"preferred_date"?: string | null,"property_id"?: string,"status"?: Database["public"]['Enums']["viewing_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "viewing_requests_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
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
            "is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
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
      } }
          }
          Enums: {
            "availability_status": "available"|"under_offer"|"unavailable","lead_status": "new"|"contacted"|"qualified"|"closed","listing_purpose": "sale"|"rent","notification_status": "pending"|"sent"|"failed","property_type": "Villa"|"Apartment"|"Townhouse"|"House","publication_status": "draft"|"published"|"archived","viewing_status": "requested"|"confirmed"|"completed"|"cancelled"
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
            "availability_status": ["available", "under_offer", "unavailable"],"lead_status": ["new", "contacted", "qualified", "closed"],"listing_purpose": ["sale", "rent"],"notification_status": ["pending", "sent", "failed"],"property_type": ["Villa", "Apartment", "Townhouse", "House"],"publication_status": ["draft", "published", "archived"],"viewing_status": ["requested", "confirmed", "completed", "cancelled"]
          }
        }
} as const
