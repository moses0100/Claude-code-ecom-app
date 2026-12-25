// สร้างจาก schema จริงบน Supabase เก็บเฉพาะตารางที่หน้าเว็บใช้ตอนนี้
// เมื่อแก้ schema หรือใช้ตารางเพิ่ม ให้ generate types ใหม่
export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      categories: {
        Row: { created_at: string; id: number; name: string; slug: string };
        ComputedFields: never;
        Insert: { created_at?: string; id?: never; name: string; slug: string };
        Update: { created_at?: string; id?: never; name?: string; slug?: string };
        Relationships: [];
      };
      product_images: {
        Row: {
          alt_text: string | null;
          created_at: string;
          id: number;
          image_url: string;
          product_id: number;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          created_at?: string;
          id?: never;
          image_url: string;
          product_id: number;
          sort_order?: number;
        };
        Update: {
          alt_text?: string | null;
          created_at?: string;
          id?: never;
          image_url?: string;
          product_id?: number;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          category_id: number;
          created_at: string;
          description: string | null;
          id: number;
          is_active: boolean;
          name: string;
          price: number;
          slug: string;
          stock: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: number;
          created_at?: string;
          description?: string | null;
          id?: never;
          is_active?: boolean;
          name: string;
          price: number;
          slug: string;
          stock?: number;
          updated_at?: string;
        };
        Update: {
          category_id?: number;
          created_at?: string;
          description?: string | null;
          id?: never;
          is_active?: boolean;
          name?: string;
          price?: number;
          slug?: string;
          stock?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
