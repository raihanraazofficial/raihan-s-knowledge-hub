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
      admin_2fa_sessions: {
        Row: {
          created_at: string
          device_fingerprint: string
          expires_at: string
          id: string
          ip_address: string | null
          is_valid: boolean | null
          session_token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          device_fingerprint: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          is_valid?: boolean | null
          session_token: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_fingerprint?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          is_valid?: boolean | null
          session_token?: string
          user_id?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          category: string
          color: string
          created_at: string
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          points_value: number
          requirement_type: string
          requirement_value: number
        }
        Insert: {
          category?: string
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          points_value?: number
          requirement_type: string
          requirement_value?: number
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          points_value?: number
          requirement_type?: string
          requirement_value?: number
        }
        Relationships: []
      }
      blog_categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      blog_comments: {
        Row: {
          author_email: string | null
          author_name: string
          content: string
          created_at: string | null
          id: string
          parent_id: string | null
          post_id: string
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          author_email?: string | null
          author_name: string
          content: string
          created_at?: string | null
          id?: string
          parent_id?: string | null
          post_id: string
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          author_email?: string | null
          author_name?: string
          content?: string
          created_at?: string | null
          id?: string
          parent_id?: string | null
          post_id?: string
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "blog_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_post_tags: {
        Row: {
          post_id: string
          tag_id: string
        }
        Insert: {
          post_id: string
          tag_id: string
        }
        Update: {
          post_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_post_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "blog_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author_id: string | null
          category_id: string | null
          content: string
          created_at: string | null
          excerpt: string | null
          featured_image: string | null
          id: string
          is_featured: boolean | null
          meta_description: string | null
          meta_title: string | null
          published_at: string | null
          reading_time: number | null
          scheduled_at: string | null
          series_id: string | null
          series_order: number | null
          slug: string
          status: string | null
          title: string
          updated_at: string | null
          view_count: number | null
        }
        Insert: {
          author_id?: string | null
          category_id?: string | null
          content: string
          created_at?: string | null
          excerpt?: string | null
          featured_image?: string | null
          id?: string
          is_featured?: boolean | null
          meta_description?: string | null
          meta_title?: string | null
          published_at?: string | null
          reading_time?: number | null
          scheduled_at?: string | null
          series_id?: string | null
          series_order?: number | null
          slug: string
          status?: string | null
          title: string
          updated_at?: string | null
          view_count?: number | null
        }
        Update: {
          author_id?: string | null
          category_id?: string | null
          content?: string
          created_at?: string | null
          excerpt?: string | null
          featured_image?: string | null
          id?: string
          is_featured?: boolean | null
          meta_description?: string | null
          meta_title?: string | null
          published_at?: string | null
          reading_time?: number | null
          scheduled_at?: string | null
          series_id?: string | null
          series_order?: number | null
          slug?: string
          status?: string | null
          title?: string
          updated_at?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "blog_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_posts_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "blog_series"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_series: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      blog_tags: {
        Row: {
          created_at: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      certificate_templates: {
        Row: {
          accent_color: string
          background_style: string
          body_font: string | null
          border_style: string
          created_at: string
          description: string | null
          footer_text: string | null
          header_font: string | null
          id: string
          is_default: boolean
          layout_orientation: string | null
          logo_url: string | null
          name: string
          name_font: string | null
          primary_color: string
          second_signature_name: string | null
          second_signature_title: string | null
          secondary_color: string
          show_duration: boolean
          show_qr_code: boolean
          signature_name: string | null
          signature_title: string | null
          signature_url: string | null
          text_color: string
          updated_at: string
        }
        Insert: {
          accent_color?: string
          background_style?: string
          body_font?: string | null
          border_style?: string
          created_at?: string
          description?: string | null
          footer_text?: string | null
          header_font?: string | null
          id?: string
          is_default?: boolean
          layout_orientation?: string | null
          logo_url?: string | null
          name: string
          name_font?: string | null
          primary_color?: string
          second_signature_name?: string | null
          second_signature_title?: string | null
          secondary_color?: string
          show_duration?: boolean
          show_qr_code?: boolean
          signature_name?: string | null
          signature_title?: string | null
          signature_url?: string | null
          text_color?: string
          updated_at?: string
        }
        Update: {
          accent_color?: string
          background_style?: string
          body_font?: string | null
          border_style?: string
          created_at?: string
          description?: string | null
          footer_text?: string | null
          header_font?: string | null
          id?: string
          is_default?: boolean
          layout_orientation?: string | null
          logo_url?: string | null
          name?: string
          name_font?: string | null
          primary_color?: string
          second_signature_name?: string | null
          second_signature_title?: string | null
          secondary_color?: string
          show_duration?: boolean
          show_qr_code?: boolean
          signature_name?: string | null
          signature_title?: string | null
          signature_url?: string | null
          text_color?: string
          updated_at?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          certificate_number: string
          completion_date: string | null
          course_id: string
          course_title: string | null
          download_count: number
          id: string
          is_revoked: boolean | null
          issued_at: string | null
          last_downloaded_at: string | null
          pdf_url: string | null
          revoke_reason: string | null
          revoked_at: string | null
          student_name: string | null
          user_id: string
        }
        Insert: {
          certificate_number: string
          completion_date?: string | null
          course_id: string
          course_title?: string | null
          download_count?: number
          id?: string
          is_revoked?: boolean | null
          issued_at?: string | null
          last_downloaded_at?: string | null
          pdf_url?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          student_name?: string | null
          user_id: string
        }
        Update: {
          certificate_number?: string
          completion_date?: string | null
          course_id?: string
          course_title?: string | null
          download_count?: number
          id?: string
          is_revoked?: boolean | null
          issued_at?: string | null
          last_downloaded_at?: string | null
          pdf_url?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          student_name?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
          notes: string | null
          replied_at: string | null
          subject: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
          notes?: string | null
          replied_at?: string | null
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
          notes?: string | null
          replied_at?: string | null
          subject?: string
        }
        Relationships: []
      }
      coupon_expiry_notifications: {
        Row: {
          coupon_id: string
          id: string
          notification_type: string
          sent_at: string
          user_id: string
        }
        Insert: {
          coupon_id: string
          id?: string
          notification_type?: string
          sent_at?: string
          user_id: string
        }
        Update: {
          coupon_id?: string
          id?: string
          notification_type?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_expiry_notifications_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_usage: {
        Row: {
          coupon_id: string
          id: string
          order_id: string | null
          used_at: string | null
          user_id: string
        }
        Insert: {
          coupon_id: string
          id?: string
          order_id?: string | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          coupon_id?: string
          id?: string
          order_id?: string | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_usage_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          applicable_courses: string[] | null
          applicable_products: string[] | null
          code: string
          created_at: string | null
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean | null
          is_referral_coupon: boolean | null
          max_uses: number | null
          min_purchase: number | null
          product_type: string | null
          referrer_id: string | null
          updated_at: string | null
          used_count: number | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          applicable_courses?: string[] | null
          applicable_products?: string[] | null
          code: string
          created_at?: string | null
          description?: string | null
          discount_type: string
          discount_value: number
          id?: string
          is_active?: boolean | null
          is_referral_coupon?: boolean | null
          max_uses?: number | null
          min_purchase?: number | null
          product_type?: string | null
          referrer_id?: string | null
          updated_at?: string | null
          used_count?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          applicable_courses?: string[] | null
          applicable_products?: string[] | null
          code?: string
          created_at?: string | null
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean | null
          is_referral_coupon?: boolean | null
          max_uses?: number | null
          min_purchase?: number | null
          product_type?: string | null
          referrer_id?: string | null
          updated_at?: string | null
          used_count?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      courier_services: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean | null
          name: string
          supports_inside_dhaka: boolean | null
          supports_outside_dhaka: boolean | null
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name: string
          supports_inside_dhaka?: boolean | null
          supports_outside_dhaka?: boolean | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name?: string
          supports_inside_dhaka?: boolean | null
          supports_outside_dhaka?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      course_lessons: {
        Row: {
          content: string | null
          course_id: string
          created_at: string | null
          description: string | null
          duration_minutes: number | null
          id: string
          is_free: boolean | null
          lesson_type: string
          materials: Json | null
          order_index: number | null
          parent_id: string | null
          quiz_passing_score: number | null
          quiz_time_limit_minutes: number | null
          title: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          content?: string | null
          course_id: string
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_free?: boolean | null
          lesson_type?: string
          materials?: Json | null
          order_index?: number | null
          parent_id?: string | null
          quiz_passing_score?: number | null
          quiz_time_limit_minutes?: number | null
          title: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          content?: string | null
          course_id?: string
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_free?: boolean | null
          lesson_type?: string
          materials?: Json | null
          order_index?: number | null
          parent_id?: string | null
          quiz_passing_score?: number | null
          quiz_time_limit_minutes?: number | null
          title?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_lessons_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_lessons_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      course_reviews: {
        Row: {
          course_id: string
          created_at: string | null
          id: string
          is_approved: boolean | null
          rating: number
          review_text: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string | null
          id?: string
          is_approved?: boolean | null
          rating: number
          review_text?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string | null
          id?: string
          is_approved?: boolean | null
          rating?: number
          review_text?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "course_reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_teachers: {
        Row: {
          added_at: string | null
          course_id: string
          id: string
          permission_level: string
          role: string
          user_id: string
        }
        Insert: {
          added_at?: string | null
          course_id: string
          id?: string
          permission_level?: string
          role?: string
          user_id: string
        }
        Update: {
          added_at?: string | null
          course_id?: string
          id?: string
          permission_level?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_teachers_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "course_teachers_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          access_duration_months: number | null
          certificate_template_id: string | null
          created_at: string | null
          description: string | null
          duration_hours: number | null
          featured_image: string | null
          founder_signature_url: string | null
          id: string
          is_bestseller: boolean | null
          is_featured: boolean | null
          learning_objectives: string[] | null
          original_price: number | null
          prerequisites: string[] | null
          price: number
          rating: number | null
          slug: string
          students_count: number | null
          teacher_id: string | null
          teacher_signature_url: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          access_duration_months?: number | null
          certificate_template_id?: string | null
          created_at?: string | null
          description?: string | null
          duration_hours?: number | null
          featured_image?: string | null
          founder_signature_url?: string | null
          id?: string
          is_bestseller?: boolean | null
          is_featured?: boolean | null
          learning_objectives?: string[] | null
          original_price?: number | null
          prerequisites?: string[] | null
          price: number
          rating?: number | null
          slug: string
          students_count?: number | null
          teacher_id?: string | null
          teacher_signature_url?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          access_duration_months?: number | null
          certificate_template_id?: string | null
          created_at?: string | null
          description?: string | null
          duration_hours?: number | null
          featured_image?: string | null
          founder_signature_url?: string | null
          id?: string
          is_bestseller?: boolean | null
          is_featured?: boolean | null
          learning_objectives?: string[] | null
          original_price?: number | null
          prerequisites?: string[] | null
          price?: number
          rating?: number | null
          slug?: string
          students_count?: number | null
          teacher_id?: string | null
          teacher_signature_url?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courses_certificate_template_id_fkey"
            columns: ["certificate_template_id"]
            isOneToOne: false
            referencedRelation: "certificate_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_zones: {
        Row: {
          area_name: string | null
          created_at: string
          district: string | null
          division: string | null
          id: string
          is_active: boolean | null
          union_name: string | null
          upazila: string | null
          updated_at: string
          zone_type: string
        }
        Insert: {
          area_name?: string | null
          created_at?: string
          district?: string | null
          division?: string | null
          id?: string
          is_active?: boolean | null
          union_name?: string | null
          upazila?: string | null
          updated_at?: string
          zone_type: string
        }
        Update: {
          area_name?: string | null
          created_at?: string
          district?: string | null
          division?: string | null
          id?: string
          is_active?: boolean | null
          union_name?: string | null
          upazila?: string | null
          updated_at?: string
          zone_type?: string
        }
        Relationships: []
      }
      digital_resources: {
        Row: {
          category: string | null
          cost_price: number | null
          created_at: string | null
          description: string | null
          dimensions: string | null
          download_url: string | null
          featured_image: string | null
          fixed_costs: number | null
          id: string
          inside_dhaka_delivery_per_kg: number | null
          is_featured: boolean | null
          is_physical: boolean | null
          low_stock_threshold: number | null
          original_price: number | null
          outside_dhaka_delivery_per_kg: number | null
          price: number
          rating: number | null
          resource_type: string | null
          reviews_count: number | null
          sales_count: number | null
          sku: string | null
          slug: string
          stock_quantity: number | null
          tags: string[] | null
          title: string
          updated_at: string | null
          weight_kg: number | null
        }
        Insert: {
          category?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          dimensions?: string | null
          download_url?: string | null
          featured_image?: string | null
          fixed_costs?: number | null
          id?: string
          inside_dhaka_delivery_per_kg?: number | null
          is_featured?: boolean | null
          is_physical?: boolean | null
          low_stock_threshold?: number | null
          original_price?: number | null
          outside_dhaka_delivery_per_kg?: number | null
          price: number
          rating?: number | null
          resource_type?: string | null
          reviews_count?: number | null
          sales_count?: number | null
          sku?: string | null
          slug: string
          stock_quantity?: number | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
          weight_kg?: number | null
        }
        Update: {
          category?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          dimensions?: string | null
          download_url?: string | null
          featured_image?: string | null
          fixed_costs?: number | null
          id?: string
          inside_dhaka_delivery_per_kg?: number | null
          is_featured?: boolean | null
          is_physical?: boolean | null
          low_stock_threshold?: number | null
          original_price?: number | null
          outside_dhaka_delivery_per_kg?: number | null
          price?: number
          rating?: number | null
          resource_type?: string | null
          reviews_count?: number | null
          sales_count?: number | null
          sku?: string | null
          slug?: string
          stock_quantity?: number | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_html: string
          body_text: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          subject: string
          updated_at: string
          variables: Json | null
        }
        Insert: {
          body_html: string
          body_text?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          subject: string
          updated_at?: string
          variables?: Json | null
        }
        Update: {
          body_html?: string
          body_text?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          subject?: string
          updated_at?: string
          variables?: Json | null
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          access_expires_at: string | null
          amount_paid: number | null
          completed_at: string | null
          course_id: string
          enrolled_at: string | null
          id: string
          payment_status: string | null
          payment_type: string | null
          progress_percent: number | null
          status: string | null
          total_amount: number | null
          user_id: string
        }
        Insert: {
          access_expires_at?: string | null
          amount_paid?: number | null
          completed_at?: string | null
          course_id: string
          enrolled_at?: string | null
          id?: string
          payment_status?: string | null
          payment_type?: string | null
          progress_percent?: number | null
          status?: string | null
          total_amount?: number | null
          user_id: string
        }
        Update: {
          access_expires_at?: string | null
          amount_paid?: number | null
          completed_at?: string | null
          course_id?: string
          enrolled_at?: string | null
          id?: string
          payment_status?: string | null
          payment_type?: string | null
          progress_percent?: number | null
          status?: string | null
          total_amount?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_logs: {
        Row: {
          change_type: string
          created_at: string | null
          created_by: string | null
          id: string
          new_quantity: number | null
          notes: string | null
          previous_quantity: number | null
          product_id: string | null
          quantity_change: number
        }
        Insert: {
          change_type: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          new_quantity?: number | null
          notes?: string | null
          previous_quantity?: number | null
          product_id?: string | null
          quantity_change: number
        }
        Update: {
          change_type?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          new_quantity?: number | null
          notes?: string | null
          previous_quantity?: number | null
          product_id?: string | null
          quantity_change?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_logs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "digital_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_logs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_analytics"
            referencedColumns: ["id"]
          },
        ]
      }
      jarvis_change_logs: {
        Row: {
          change_summary: string
          change_type: string
          created_at: string
          entity_id: string | null
          entity_name: string | null
          entity_type: string
          id: string
          impact_score: number | null
          new_value: Json | null
          old_value: Json | null
        }
        Insert: {
          change_summary: string
          change_type: string
          created_at?: string
          entity_id?: string | null
          entity_name?: string | null
          entity_type: string
          id?: string
          impact_score?: number | null
          new_value?: Json | null
          old_value?: Json | null
        }
        Update: {
          change_summary?: string
          change_type?: string
          created_at?: string
          entity_id?: string | null
          entity_name?: string | null
          entity_type?: string
          id?: string
          impact_score?: number | null
          new_value?: Json | null
          old_value?: Json | null
        }
        Relationships: []
      }
      jarvis_snapshots: {
        Row: {
          created_at: string
          id: string
          metrics: Json
          snapshot_data: Json
        }
        Insert: {
          created_at?: string
          id?: string
          metrics?: Json
          snapshot_data: Json
        }
        Update: {
          created_at?: string
          id?: string
          metrics?: Json
          snapshot_data?: Json
        }
        Relationships: []
      }
      lesson_discussions: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_answer: boolean | null
          lesson_id: string
          parent_id: string | null
          updated_at: string | null
          upvotes: number | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_answer?: boolean | null
          lesson_id: string
          parent_id?: string | null
          updated_at?: string | null
          upvotes?: number | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_answer?: boolean | null
          lesson_id?: string
          parent_id?: string | null
          updated_at?: string | null
          upvotes?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_discussions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_discussions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_discussions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "lesson_discussions"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          created_at: string | null
          id: string
          lesson_id: string
          updated_at: string | null
          user_id: string
          watched_seconds: number | null
        }
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id: string
          updated_at?: string | null
          user_id: string
          watched_seconds?: number | null
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id?: string
          updated_at?: string | null
          user_id?: string
          watched_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      login_logs: {
        Row: {
          browser: string | null
          created_at: string
          device_type: string | null
          failure_reason: string | null
          id: string
          ip_address: string | null
          login_status: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          browser?: string | null
          created_at?: string
          device_type?: string | null
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          login_status?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          browser?: string | null
          created_at?: string
          device_type?: string | null
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          login_status?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          is_active: boolean
          source: string | null
          subscribed_at: string
          unsubscribed_at: string | null
        }
        Insert: {
          email: string
          id?: string
          is_active?: boolean
          source?: string | null
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Update: {
          email?: string
          id?: string
          is_active?: boolean
          source?: string | null
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          amount: number
          billing_address: string | null
          billing_name: string | null
          billing_phone: string | null
          coupon_id: string | null
          courier_name: string | null
          created_at: string | null
          currency: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          delivered_at: string | null
          discount_amount: number | null
          id: string
          is_physical_product: boolean | null
          is_replacement: boolean | null
          notes: string | null
          order_number: string
          payment_method: string | null
          payment_phone: string | null
          product_id: string
          product_type: string
          replaced_at: string | null
          shipment_notes: string | null
          shipment_status: string | null
          shipped_at: string | null
          shipping_address: string | null
          status: string | null
          tracking_number: string | null
          transaction_id: string | null
          updated_at: string | null
          user_id: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          amount: number
          billing_address?: string | null
          billing_name?: string | null
          billing_phone?: string | null
          coupon_id?: string | null
          courier_name?: string | null
          created_at?: string | null
          currency?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          discount_amount?: number | null
          id?: string
          is_physical_product?: boolean | null
          is_replacement?: boolean | null
          notes?: string | null
          order_number: string
          payment_method?: string | null
          payment_phone?: string | null
          product_id: string
          product_type: string
          replaced_at?: string | null
          shipment_notes?: string | null
          shipment_status?: string | null
          shipped_at?: string | null
          shipping_address?: string | null
          status?: string | null
          tracking_number?: string | null
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount?: number
          billing_address?: string | null
          billing_name?: string | null
          billing_phone?: string | null
          coupon_id?: string | null
          courier_name?: string | null
          created_at?: string | null
          currency?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          discount_amount?: number | null
          id?: string
          is_physical_product?: boolean | null
          is_replacement?: boolean | null
          notes?: string | null
          order_number?: string
          payment_method?: string | null
          payment_phone?: string | null
          product_id?: string
          product_type?: string
          replaced_at?: string | null
          shipment_notes?: string | null
          shipment_status?: string | null
          shipped_at?: string | null
          shipping_address?: string | null
          status?: string | null
          tracking_number?: string | null
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          author_id: string | null
          content: string | null
          created_at: string | null
          id: string
          meta_description: string | null
          meta_title: string | null
          slug: string
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          author_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          slug: string
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          author_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          slug?: string
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      payment_history: {
        Row: {
          amount: number
          course_id: string | null
          created_at: string
          enrollment_id: string | null
          id: string
          notes: string | null
          payment_method: string | null
          processed_by: string | null
          transaction_id: string | null
          transaction_type: string
          user_id: string
        }
        Insert: {
          amount: number
          course_id?: string | null
          created_at?: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          processed_by?: string | null
          transaction_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          course_id?: string | null
          created_at?: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          processed_by?: string | null
          transaction_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_history_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "payment_history_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_history_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_history_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "student_course_analytics"
            referencedColumns: ["enrollment_id"]
          },
        ]
      }
      pending_2fa_auth: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          ip_address: string | null
          token_hash: string
          used: boolean | null
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          token_hash: string
          used?: boolean | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          token_hash?: string
          used?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      points_history: {
        Row: {
          action_type: string
          created_at: string
          description: string | null
          id: string
          points: number
          reference_id: string | null
          user_id: string
        }
        Insert: {
          action_type: string
          created_at?: string
          description?: string | null
          id?: string
          points: number
          reference_id?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string | null
          id?: string
          points?: number
          reference_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      post_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      product_sales: {
        Row: {
          customer_email: string | null
          customer_name: string | null
          id: string
          order_id: string | null
          product_id: string | null
          quantity: number | null
          sold_at: string | null
          total_price: number
          unit_price: number
        }
        Insert: {
          customer_email?: string | null
          customer_name?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          quantity?: number | null
          sold_at?: string | null
          total_price: number
          unit_price: number
        }
        Update: {
          customer_email?: string | null
          customer_name?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          quantity?: number | null
          sold_at?: string | null
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_sales_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "digital_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_analytics"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_awards: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          order_index: number | null
          organization: string
          title: string
          updated_at: string | null
          year: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number | null
          organization: string
          title: string
          updated_at?: string | null
          year?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number | null
          organization?: string
          title?: string
          updated_at?: string | null
          year?: string | null
        }
        Relationships: []
      }
      profile_certifications: {
        Row: {
          created_at: string | null
          id: string
          order_index: number | null
          organization: string
          title: string
          year: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          order_index?: number | null
          organization: string
          title: string
          year?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          order_index?: number | null
          organization?: string
          title?: string
          year?: string | null
        }
        Relationships: []
      }
      profile_education: {
        Row: {
          cgpa: string | null
          created_at: string | null
          degree: string
          description: string | null
          id: string
          institution: string
          is_current: boolean | null
          order_index: number | null
          period: string
          updated_at: string | null
        }
        Insert: {
          cgpa?: string | null
          created_at?: string | null
          degree: string
          description?: string | null
          id?: string
          institution: string
          is_current?: boolean | null
          order_index?: number | null
          period: string
          updated_at?: string | null
        }
        Update: {
          cgpa?: string | null
          created_at?: string | null
          degree?: string
          description?: string | null
          id?: string
          institution?: string
          is_current?: boolean | null
          order_index?: number | null
          period?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profile_experiences: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_current: boolean | null
          order_index: number | null
          organization: string
          period: string
          responsibilities: string[] | null
          show_on_about: boolean | null
          show_on_cv: boolean | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_current?: boolean | null
          order_index?: number | null
          organization: string
          period: string
          responsibilities?: string[] | null
          show_on_about?: boolean | null
          show_on_cv?: boolean | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_current?: boolean | null
          order_index?: number | null
          organization?: string
          period?: string
          responsibilities?: string[] | null
          show_on_about?: boolean | null
          show_on_cv?: boolean | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profile_research_areas: {
        Row: {
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          order_index: number | null
          title: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          order_index?: number | null
          title: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          order_index?: number | null
          title?: string
        }
        Relationships: []
      }
      profile_research_interests: {
        Row: {
          created_at: string | null
          id: string
          name: string
          order_index: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          order_index?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          order_index?: number | null
        }
        Relationships: []
      }
      profile_skills: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          name: string
          order_index: number | null
          proficiency_level: number | null
          show_on_about: boolean | null
          show_on_cv: boolean | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          name: string
          order_index?: number | null
          proficiency_level?: number | null
          show_on_about?: boolean | null
          show_on_cv?: boolean | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          name?: string
          order_index?: number | null
          proficiency_level?: number | null
          show_on_about?: boolean | null
          show_on_cv?: boolean | null
        }
        Relationships: []
      }
      profile_teaching: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_current: boolean | null
          order_index: number | null
          program: string
          title: string
          tool: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_current?: boolean | null
          order_index?: number | null
          program: string
          title: string
          tool?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_current?: boolean | null
          order_index?: number | null
          program?: string
          title?: string
          tool?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      project_comments: {
        Row: {
          author_email: string | null
          author_name: string
          content: string
          created_at: string
          id: string
          parent_id: string | null
          project_id: string
          status: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          author_email?: string | null
          author_name: string
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          project_id: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          author_email?: string | null
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          project_id?: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "project_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_reactions: {
        Row: {
          created_at: string
          id: string
          project_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          reaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_reactions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          category: string | null
          content: string | null
          created_at: string | null
          description: string | null
          end_date: string | null
          external_link: string | null
          featured_image: string | null
          github_link: string | null
          id: string
          is_featured: boolean | null
          slug: string
          start_date: string | null
          status: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          content?: string | null
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          external_link?: string | null
          featured_image?: string | null
          github_link?: string | null
          id?: string
          is_featured?: boolean | null
          slug: string
          start_date?: string | null
          status?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          content?: string | null
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          external_link?: string | null
          featured_image?: string | null
          github_link?: string | null
          id?: string
          is_featured?: boolean | null
          slug?: string
          start_date?: string | null
          status?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      publication_comments: {
        Row: {
          author_email: string | null
          author_name: string
          content: string
          created_at: string
          id: string
          parent_id: string | null
          publication_id: string
          status: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          author_email?: string | null
          author_name: string
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          publication_id: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          author_email?: string | null
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          publication_id?: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publication_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "publication_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_comments_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
        ]
      }
      publication_reactions: {
        Row: {
          created_at: string
          id: string
          publication_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          publication_id: string
          reaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          publication_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "publication_reactions_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
        ]
      }
      publications: {
        Row: {
          abstract: string | null
          authors: string[]
          citation_count: number | null
          conference_name: string | null
          created_at: string | null
          doi: string | null
          external_url: string | null
          id: string
          is_featured: boolean | null
          issue: string | null
          journal_name: string | null
          keywords: string[] | null
          month: number | null
          pages: string | null
          pdf_url: string | null
          publication_type: string | null
          slug: string
          title: string
          updated_at: string | null
          volume: string | null
          year: number
        }
        Insert: {
          abstract?: string | null
          authors: string[]
          citation_count?: number | null
          conference_name?: string | null
          created_at?: string | null
          doi?: string | null
          external_url?: string | null
          id?: string
          is_featured?: boolean | null
          issue?: string | null
          journal_name?: string | null
          keywords?: string[] | null
          month?: number | null
          pages?: string | null
          pdf_url?: string | null
          publication_type?: string | null
          slug: string
          title: string
          updated_at?: string | null
          volume?: string | null
          year: number
        }
        Update: {
          abstract?: string | null
          authors?: string[]
          citation_count?: number | null
          conference_name?: string | null
          created_at?: string | null
          doi?: string | null
          external_url?: string | null
          id?: string
          is_featured?: boolean | null
          issue?: string | null
          journal_name?: string | null
          keywords?: string[] | null
          month?: number | null
          pages?: string | null
          pdf_url?: string | null
          publication_type?: string | null
          slug?: string
          title?: string
          updated_at?: string | null
          volume?: string | null
          year?: number
        }
        Relationships: []
      }
      quiz_attempts: {
        Row: {
          answers: Json | null
          completed_at: string | null
          created_at: string | null
          id: string
          lesson_id: string
          passed: boolean
          score: number
          total_questions: number
          user_id: string
        }
        Insert: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id: string
          passed?: boolean
          score?: number
          total_questions?: number
          user_id: string
        }
        Update: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id?: string
          passed?: boolean
          score?: number
          total_questions?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          case_sensitive: boolean | null
          correct_answer: number
          correct_answers: number[] | null
          created_at: string | null
          explanation: string | null
          fill_blank_answer: string | null
          id: string
          lesson_id: string
          options: Json
          order_index: number | null
          question: string
          question_type: string
          updated_at: string | null
        }
        Insert: {
          case_sensitive?: boolean | null
          correct_answer: number
          correct_answers?: number[] | null
          created_at?: string | null
          explanation?: string | null
          fill_blank_answer?: string | null
          id?: string
          lesson_id: string
          options?: Json
          order_index?: number | null
          question: string
          question_type?: string
          updated_at?: string | null
        }
        Update: {
          case_sensitive?: boolean | null
          correct_answer?: number
          correct_answers?: number[] | null
          created_at?: string | null
          explanation?: string | null
          fill_blank_answer?: string | null
          id?: string
          lesson_id?: string
          options?: Json
          order_index?: number | null
          question?: string
          question_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          completed_at: string | null
          created_at: string
          expires_at: string | null
          id: string
          referral_code: string
          referred_id: string | null
          referred_order_id: string | null
          referrer_id: string
          reward_claimed: boolean
          reward_points: number
          status: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          referral_code: string
          referred_id?: string | null
          referred_order_id?: string | null
          referrer_id: string
          reward_claimed?: boolean
          reward_points?: number
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          referral_code?: string
          referred_id?: string | null
          referred_order_id?: string | null
          referrer_id?: string
          reward_claimed?: boolean
          reward_points?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referred_order_id_fkey"
            columns: ["referred_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_coupons: {
        Row: {
          coupon_id: string
          id: string
          saved_at: string
          user_id: string
        }
        Insert: {
          coupon_id: string
          id?: string
          saved_at?: string
          user_id: string
        }
        Update: {
          coupon_id?: string
          id?: string
          saved_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_coupons_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_tracking: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          location: string | null
          notes: string | null
          order_id: string | null
          status: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          order_id?: string | null
          status: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          order_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipment_tracking_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_rates: {
        Row: {
          base_rate: number
          courier_id: string | null
          created_at: string
          id: string
          max_weight_kg: number | null
          min_weight_kg: number | null
          per_kg_rate: number | null
          updated_at: string
          zone_type: string
        }
        Insert: {
          base_rate: number
          courier_id?: string | null
          created_at?: string
          id?: string
          max_weight_kg?: number | null
          min_weight_kg?: number | null
          per_kg_rate?: number | null
          updated_at?: string
          zone_type: string
        }
        Update: {
          base_rate?: number
          courier_id?: string | null
          created_at?: string
          id?: string
          max_weight_kg?: number | null
          min_weight_kg?: number | null
          per_kg_rate?: number | null
          updated_at?: string
          zone_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_rates_courier_id_fkey"
            columns: ["courier_id"]
            isOneToOne: false
            referencedRelation: "courier_services"
            referencedColumns: ["id"]
          },
        ]
      }
      student_sessions: {
        Row: {
          created_at: string
          device_info: string | null
          id: string
          ip_address: string | null
          is_active: boolean
          last_active_at: string
          location: string | null
          session_token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          device_info?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_active_at?: string
          location?: string | null
          session_token: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_info?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_active_at?: string
          location?: string | null
          session_token?: string
          user_id?: string
        }
        Relationships: []
      }
      user_2fa: {
        Row: {
          backup_codes: string[] | null
          created_at: string | null
          id: string
          is_enabled: boolean | null
          totp_secret: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          backup_codes?: string[] | null
          created_at?: string | null
          id?: string
          is_enabled?: boolean | null
          totp_secret?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          backup_codes?: string[] | null
          created_at?: string | null
          id?: string
          is_enabled?: boolean | null
          totp_secret?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_addresses: {
        Row: {
          address_line1: string
          address_line2: string | null
          address_type: string | null
          city: string
          country: string | null
          created_at: string | null
          full_name: string
          id: string
          is_default: boolean | null
          label: string
          phone: string
          postal_code: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          address_line1: string
          address_line2?: string | null
          address_type?: string | null
          city: string
          country?: string | null
          created_at?: string | null
          full_name: string
          id?: string
          is_default?: boolean | null
          label?: string
          phone: string
          postal_code?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          address_line1?: string
          address_line2?: string | null
          address_type?: string | null
          city?: string
          country?: string | null
          created_at?: string | null
          full_name?: string
          id?: string
          is_default?: boolean | null
          label?: string
          phone?: string
          postal_code?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_points: {
        Row: {
          created_at: string
          current_level: number
          id: string
          last_activity_at: string | null
          streak_days: number
          total_points: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_level?: number
          id?: string
          last_activity_at?: string | null
          streak_days?: number
          total_points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_level?: number
          id?: string
          last_activity_at?: string | null
          streak_days?: number
          total_points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_rate_limits: {
        Row: {
          action_type: string | null
          attempts: number | null
          created_at: string | null
          id: string
          ip_address: string
          user_id: string | null
          window_start: string | null
        }
        Insert: {
          action_type?: string | null
          attempts?: number | null
          created_at?: string | null
          id?: string
          ip_address: string
          user_id?: string | null
          window_start?: string | null
        }
        Update: {
          action_type?: string | null
          attempts?: number | null
          created_at?: string | null
          id?: string
          ip_address?: string
          user_id?: string | null
          window_start?: string | null
        }
        Relationships: []
      }
      wishlist: {
        Row: {
          course_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "wishlist_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      certificate_analytics: {
        Row: {
          certificates_last_30_days: number | null
          certificates_last_7_days: number | null
          course_id: string | null
          course_title: string | null
          last_issued_at: string | null
          total_certificates: number | null
          total_downloads: number | null
        }
        Relationships: []
      }
      course_curriculum: {
        Row: {
          course_id: string | null
          description: string | null
          duration_minutes: number | null
          id: string | null
          is_free: boolean | null
          lesson_type: string | null
          order_index: number | null
          parent_id: string | null
          quiz_passing_score: number | null
          title: string | null
        }
        Insert: {
          course_id?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string | null
          is_free?: boolean | null
          lesson_type?: string | null
          order_index?: number | null
          parent_id?: string | null
          quiz_passing_score?: number | null
          title?: string | null
        }
        Update: {
          course_id?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string | null
          is_free?: boolean | null
          lesson_type?: string | null
          order_index?: number | null
          parent_id?: string | null
          quiz_passing_score?: number | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_lessons_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_lessons_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard: {
        Row: {
          avatar_url: string | null
          badge_count: number | null
          current_level: number | null
          full_name: string | null
          rank: number | null
          streak_days: number | null
          total_points: number | null
          user_id: string | null
        }
        Relationships: []
      }
      product_analytics: {
        Row: {
          category: string | null
          cost_price: number | null
          id: string | null
          is_low_stock: boolean | null
          is_physical: boolean | null
          last_sale_at: string | null
          low_stock_threshold: number | null
          order_count: number | null
          original_price: number | null
          price: number | null
          profit_margin_percent: number | null
          profit_per_unit: number | null
          sales_count: number | null
          sku: string | null
          stock_quantity: number | null
          title: string | null
          total_cost: number | null
          total_profit: number | null
          total_revenue: number | null
          units_sold: number | null
        }
        Insert: {
          category?: string | null
          cost_price?: number | null
          id?: string | null
          is_low_stock?: never
          is_physical?: boolean | null
          last_sale_at?: never
          low_stock_threshold?: number | null
          order_count?: never
          original_price?: number | null
          price?: number | null
          profit_margin_percent?: never
          profit_per_unit?: never
          sales_count?: number | null
          sku?: string | null
          stock_quantity?: number | null
          title?: string | null
          total_cost?: never
          total_profit?: never
          total_revenue?: never
          units_sold?: never
        }
        Update: {
          category?: string | null
          cost_price?: number | null
          id?: string | null
          is_low_stock?: never
          is_physical?: boolean | null
          last_sale_at?: never
          low_stock_threshold?: number | null
          order_count?: never
          original_price?: number | null
          price?: number | null
          profit_margin_percent?: never
          profit_per_unit?: never
          sales_count?: number | null
          sku?: string | null
          stock_quantity?: number | null
          title?: string | null
          total_cost?: never
          total_profit?: never
          total_revenue?: never
          units_sold?: never
        }
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
        }
        Relationships: []
      }
      question_analytics: {
        Row: {
          correct_answer: number | null
          correct_rate: number | null
          lesson_id: string | null
          question: string | null
          question_id: string | null
          question_type: string | null
          total_responses: number | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_analytics: {
        Row: {
          avg_score: number | null
          course_id: string | null
          course_title: string | null
          last_attempt_at: string | null
          lesson_id: string | null
          lesson_title: string | null
          pass_rate: number | null
          total_attempts: number | null
          total_students: number | null
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_curriculum"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      student_course_analytics: {
        Row: {
          access_duration_months: number | null
          access_expires_at: string | null
          amount_paid: number | null
          avg_quiz_score: number | null
          certificate_issued_at: string | null
          certificate_number: string | null
          completed_at: string | null
          course_id: string | null
          course_price: number | null
          course_title: string | null
          enrolled_at: string | null
          enrollment_id: string | null
          enrollment_status: string | null
          lessons_completed: number | null
          payment_status: string | null
          payment_type: string | null
          progress_percent: number | null
          quiz_attempts: number | null
          quizzes_passed: number | null
          student_email: string | null
          student_name: string | null
          total_amount: number | null
          total_lessons: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "certificate_analytics"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      cleanup_expired_2fa_sessions: { Args: never; Returns: undefined }
      cleanup_expired_2fa_tokens: { Args: never; Returns: undefined }
      cleanup_old_login_logs: { Args: never; Returns: undefined }
      cleanup_old_rate_limits: { Args: never; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_course_co_instructor: {
        Args: {
          _course_id: string
          _permission_levels?: string[]
          _user_id: string
        }
        Returns: boolean
      }
      is_course_primary_teacher: {
        Args: { _course_id: string; _user_id: string }
        Returns: boolean
      }
      record_product_sale: {
        Args: {
          p_customer_email?: string
          p_customer_name?: string
          p_order_id: string
          p_product_id: string
          p_quantity: number
          p_unit_price: number
        }
        Returns: undefined
      }
      update_inventory: {
        Args: {
          p_change_type: string
          p_notes?: string
          p_product_id: string
          p_quantity_change: number
          p_user_id?: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "moderator"
        | "user"
        | "student"
        | "teacher"
        | "researcher"
        | "engineer"
        | "blogger"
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
      app_role: [
        "admin",
        "moderator",
        "user",
        "student",
        "teacher",
        "researcher",
        "engineer",
        "blogger",
      ],
    },
  },
} as const
