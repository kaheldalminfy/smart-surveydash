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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      academic_calendar: {
        Row: {
          academic_year: string
          created_at: string | null
          end_date: string
          id: string
          is_current: boolean | null
          semester: string
          start_date: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string | null
          end_date: string
          id?: string
          is_current?: boolean | null
          semester: string
          start_date: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: string
          created_at?: string | null
          end_date?: string
          id?: string
          is_current?: boolean | null
          semester?: string
          start_date?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      accreditation_frameworks: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          name_en: string | null
          program_id: string | null
          scope: Database["public"]["Enums"]["accreditation_scope"]
          source_file_url: string | null
          type: Database["public"]["Enums"]["accreditation_type"]
          updated_at: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          name_en?: string | null
          program_id?: string | null
          scope?: Database["public"]["Enums"]["accreditation_scope"]
          source_file_url?: string | null
          type?: Database["public"]["Enums"]["accreditation_type"]
          updated_at?: string | null
          version?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          name_en?: string | null
          program_id?: string | null
          scope?: Database["public"]["Enums"]["accreditation_scope"]
          source_file_url?: string | null
          type?: Database["public"]["Enums"]["accreditation_type"]
          updated_at?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accreditation_frameworks_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      accreditation_indicators: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
          importance_level:
            | Database["public"]["Enums"]["accreditation_importance"]
            | null
          name: string
          objective: string | null
          order_index: number | null
          required_evidence: Json | null
          response_guidelines: string | null
          response_template: string | null
          responsible_party: string | null
          standard_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          importance_level?:
            | Database["public"]["Enums"]["accreditation_importance"]
            | null
          name: string
          objective?: string | null
          order_index?: number | null
          required_evidence?: Json | null
          response_guidelines?: string | null
          response_template?: string | null
          responsible_party?: string | null
          standard_id: string
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          importance_level?:
            | Database["public"]["Enums"]["accreditation_importance"]
            | null
          name?: string
          objective?: string | null
          order_index?: number | null
          required_evidence?: Json | null
          response_guidelines?: string | null
          response_template?: string | null
          responsible_party?: string | null
          standard_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "accreditation_indicators_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "accreditation_standards"
            referencedColumns: ["id"]
          },
        ]
      }
      accreditation_standards: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          framework_id: string
          id: string
          name: string
          order_index: number | null
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          framework_id: string
          id?: string
          name: string
          order_index?: number | null
          weight?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          framework_id?: string
          id?: string
          name?: string
          order_index?: number | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "accreditation_standards_framework_id_fkey"
            columns: ["framework_id"]
            isOneToOne: false
            referencedRelation: "accreditation_frameworks"
            referencedColumns: ["id"]
          },
        ]
      }
      answers: {
        Row: {
          created_at: string | null
          id: string
          numeric_value: number | null
          question_id: string
          response_id: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          numeric_value?: number | null
          question_id: string
          response_id: string
          value?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          numeric_value?: number | null
          question_id?: string
          response_id?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "responses"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_audit_log: {
        Row: {
          action: string
          archive_id: string
          id: string
          metadata: Json | null
          performed_at: string
          performed_by: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          archive_id: string
          id?: string
          metadata?: Json | null
          performed_at?: string
          performed_by?: string | null
          reason?: string | null
        }
        Update: {
          action?: string
          archive_id?: string
          id?: string
          metadata?: Json | null
          performed_at?: string
          performed_by?: string | null
          reason?: string | null
        }
        Relationships: []
      }
      archives: {
        Row: {
          academic_year: string
          archived_at: string | null
          archived_by: string | null
          closing_notes: string | null
          data: NonNullable<Json>
          data_type: string
          export_count: number
          frozen_at: string | null
          frozen_by: string | null
          id: string
          is_frozen: boolean | null
          kpis_snapshot: Json | null
          period_end_date: string | null
          period_start_date: string | null
          program_id: string | null
          semester: string
          status: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          archived_at?: string | null
          archived_by?: string | null
          closing_notes?: string | null
          data: NonNullable<Json>
          data_type: string
          export_count?: number
          frozen_at?: string | null
          frozen_by?: string | null
          id?: string
          is_frozen?: boolean | null
          kpis_snapshot?: Json | null
          period_end_date?: string | null
          period_start_date?: string | null
          program_id?: string | null
          semester: string
          status?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          academic_year?: string
          archived_at?: string | null
          archived_by?: string | null
          closing_notes?: string | null
          data?: NonNullable<Json>
          data_type?: string
          export_count?: number
          frozen_at?: string | null
          frozen_by?: string | null
          id?: string
          is_frozen?: boolean | null
          kpis_snapshot?: Json | null
          period_end_date?: string | null
          period_start_date?: string | null
          program_id?: string | null
          semester?: string
          status?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "archives_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          academic_year: string | null
          attachments: Json | null
          complainant_academic_id: string | null
          complainant_id: string | null
          complainant_job_id: string | null
          complainant_type: string | null
          complaint_category: string | null
          created_at: string | null
          description: string
          id: string
          program_id: string | null
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          semester: string | null
          status: Database["public"]["Enums"]["complaint_status"] | null
          student_email: string | null
          student_id: string | null
          student_name: string | null
          subject: string
          submission_token: string | null
          type: Database["public"]["Enums"]["complaint_type"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          attachments?: Json | null
          complainant_academic_id?: string | null
          complainant_id?: string | null
          complainant_job_id?: string | null
          complainant_type?: string | null
          complaint_category?: string | null
          created_at?: string | null
          description: string
          id?: string
          program_id?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          semester?: string | null
          status?: Database["public"]["Enums"]["complaint_status"] | null
          student_email?: string | null
          student_id?: string | null
          student_name?: string | null
          subject: string
          submission_token?: string | null
          type: Database["public"]["Enums"]["complaint_type"]
          updated_at?: string | null
        }
        Update: {
          academic_year?: string | null
          attachments?: Json | null
          complainant_academic_id?: string | null
          complainant_id?: string | null
          complainant_job_id?: string | null
          complainant_type?: string | null
          complaint_category?: string | null
          created_at?: string | null
          description?: string
          id?: string
          program_id?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          semester?: string | null
          status?: Database["public"]["Enums"]["complaint_status"] | null
          student_email?: string | null
          student_id?: string | null
          student_name?: string | null
          subject?: string
          submission_token?: string | null
          type?: Database["public"]["Enums"]["complaint_type"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          academic_year: string | null
          code: string
          created_at: string | null
          description: string | null
          id: string
          name: string
          name_en: string | null
          program_id: string | null
          semester: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          name_en?: string | null
          program_id?: string | null
          semester?: string | null
          updated_at?: string | null
        }
        Update: {
          academic_year?: string | null
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          name_en?: string | null
          program_id?: string | null
          semester?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courses_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      faculty_complaint_attachments: {
        Row: {
          complaint_id: string
          created_at: string
          id: string
          mime_type: string
          name: string
          path: string
          size: number
          uploaded: boolean
        }
        ComputedFields: never
        Insert: {
          complaint_id: string
          created_at?: string
          id?: string
          mime_type: string
          name: string
          path: string
          size: number
          uploaded?: boolean
        }
        Update: {
          complaint_id?: string
          created_at?: string
          id?: string
          mime_type?: string
          name?: string
          path?: string
          size?: number
          uploaded?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "faculty_complaint_attachments_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "faculty_complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_complaint_events: {
        Row: {
          action: string
          actor_id: string | null
          complaint_id: string
          created_at: string
          id: string
          is_public: boolean
          notes: string
          notification_result: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          complaint_id: string
          created_at?: string
          id?: string
          is_public?: boolean
          notes?: string
          notification_result?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          complaint_id?: string
          created_at?: string
          id?: string
          is_public?: boolean
          notes?: string
          notification_result?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "faculty_complaint_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faculty_complaint_events_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "faculty_complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_complaint_notification_attempts: {
        Row: {
          created_at: string
          event_id: string
          failed: number
          id: string
          queued: number
          requested: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          failed: number
          id?: string
          queued: number
          requested: number
        }
        Update: {
          created_at?: string
          event_id?: string
          failed?: number
          id?: string
          queued?: number
          requested?: number
        }
        Relationships: [
          {
            foreignKeyName: "faculty_complaint_notification_attempts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "faculty_complaint_events"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_complaint_permissions: {
        Row: {
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faculty_complaint_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_complaint_secrets: {
        Row: {
          complaint_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          complaint_id: string
          token_hash: string
        }
        Update: {
          complaint_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "faculty_complaint_secrets_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: true
            referencedRelation: "faculty_complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_complaints: {
        Row: {
          acknowledged_at: string | null
          acknowledgment_due_at: string
          archived_at: string | null
          category: string
          closed_at: string | null
          complainant_email: string
          complainant_name: string
          course: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision: string | null
          description: string
          excluded_user_ids: string[]
          extended_due_at: string | null
          extension_reason: string | null
          id: string
          phone: string
          program_id: string
          reconsideration_pending: boolean
          reference: string
          referred_at: string | null
          resolution_due_at: string
          respondent_name: string
          respondent_types: string[]
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledgment_due_at?: string
          archived_at?: string | null
          category: string
          closed_at?: string | null
          complainant_email: string
          complainant_name: string
          course: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          description: string
          excluded_user_ids?: string[]
          extended_due_at?: string | null
          extension_reason?: string | null
          id?: string
          phone: string
          program_id: string
          reconsideration_pending?: boolean
          reference: string
          referred_at?: string | null
          resolution_due_at?: string
          respondent_name: string
          respondent_types: string[]
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledgment_due_at?: string
          archived_at?: string | null
          category?: string
          closed_at?: string | null
          complainant_email?: string
          complainant_name?: string
          course?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          description?: string
          excluded_user_ids?: string[]
          extended_due_at?: string | null
          extension_reason?: string | null
          id?: string
          phone?: string
          program_id?: string
          reconsideration_pending?: boolean
          reference?: string
          referred_at?: string | null
          resolution_due_at?: string
          respondent_name?: string
          respondent_types?: string[]
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "faculty_complaints_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faculty_complaints_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      indicator_evidence: {
        Row: {
          created_at: string | null
          description: string | null
          evidence_type: string | null
          file_size: number | null
          file_type: string | null
          file_url: string | null
          id: string
          response_id: string
          title: string
          uploaded_by: string | null
          uploaded_by_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          evidence_type?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          response_id: string
          title: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          evidence_type?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          response_id?: string
          title?: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "indicator_evidence_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "indicator_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      indicator_responses: {
        Row: {
          academic_year: string | null
          ai_feedback: string | null
          ai_score: number | null
          compliance_level:
            | Database["public"]["Enums"]["accreditation_compliance"]
            | null
          compliance_percentage: number | null
          created_at: string | null
          due_date: string | null
          follow_up_notes: string | null
          gaps: Json | null
          id: string
          improvement_notes: string | null
          indicator_id: string
          program_id: string | null
          response_text: string | null
          responsible_person: string | null
          reviewed_by: string | null
          semester: string | null
          status:
            | Database["public"]["Enums"]["accreditation_response_status"]
            | null
          strengths: Json | null
          submitted_by: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          ai_feedback?: string | null
          ai_score?: number | null
          compliance_level?:
            | Database["public"]["Enums"]["accreditation_compliance"]
            | null
          compliance_percentage?: number | null
          created_at?: string | null
          due_date?: string | null
          follow_up_notes?: string | null
          gaps?: Json | null
          id?: string
          improvement_notes?: string | null
          indicator_id: string
          program_id?: string | null
          response_text?: string | null
          responsible_person?: string | null
          reviewed_by?: string | null
          semester?: string | null
          status?:
            | Database["public"]["Enums"]["accreditation_response_status"]
            | null
          strengths?: Json | null
          submitted_by?: string | null
          updated_at?: string | null
        }
        Update: {
          academic_year?: string | null
          ai_feedback?: string | null
          ai_score?: number | null
          compliance_level?:
            | Database["public"]["Enums"]["accreditation_compliance"]
            | null
          compliance_percentage?: number | null
          created_at?: string | null
          due_date?: string | null
          follow_up_notes?: string | null
          gaps?: Json | null
          id?: string
          improvement_notes?: string | null
          indicator_id?: string
          program_id?: string | null
          response_text?: string | null
          responsible_person?: string | null
          reviewed_by?: string | null
          semester?: string | null
          status?:
            | Database["public"]["Enums"]["accreditation_response_status"]
            | null
          strengths?: Json | null
          submitted_by?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "indicator_responses_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "accreditation_indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indicator_responses_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          force_password_change: boolean | null
          full_name: string | null
          id: string
          program_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          force_password_change?: boolean | null
          full_name?: string | null
          id: string
          program_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          force_password_change?: boolean | null
          full_name?: string | null
          id?: string
          program_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          name_en: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          name_en?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          name_en?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      questions: {
        Row: {
          created_at: string | null
          id: string
          is_archived: boolean
          is_required: boolean | null
          options: Json | null
          order_index: number
          survey_id: string
          text: string
          type: Database["public"]["Enums"]["question_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_archived?: boolean
          is_required?: boolean | null
          options?: Json | null
          order_index: number
          survey_id: string
          text: string
          type: Database["public"]["Enums"]["question_type"]
        }
        Update: {
          created_at?: string | null
          id?: string
          is_archived?: boolean
          is_required?: boolean | null
          options?: Json | null
          order_index?: number
          survey_id?: string
          text?: string
          type?: Database["public"]["Enums"]["question_type"]
        }
        Relationships: [
          {
            foreignKeyName: "questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendations: {
        Row: {
          academic_year: string | null
          accreditation_indicator_id: string | null
          assigned_to: string | null
          completed_at: string | null
          completion_notes: string | null
          course_name: string | null
          created_at: string | null
          description: string
          due_date: string | null
          evidence_notes: string | null
          id: string
          priority: string | null
          program_id: string | null
          responsible_person: string | null
          semester: string | null
          source_id: string | null
          source_type: string
          status: Database["public"]["Enums"]["recommendation_status"] | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          accreditation_indicator_id?: string | null
          assigned_to?: string | null
          completed_at?: string | null
          completion_notes?: string | null
          course_name?: string | null
          created_at?: string | null
          description: string
          due_date?: string | null
          evidence_notes?: string | null
          id?: string
          priority?: string | null
          program_id?: string | null
          responsible_person?: string | null
          semester?: string | null
          source_id?: string | null
          source_type: string
          status?: Database["public"]["Enums"]["recommendation_status"] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: string | null
          accreditation_indicator_id?: string | null
          assigned_to?: string | null
          completed_at?: string | null
          completion_notes?: string | null
          course_name?: string | null
          created_at?: string | null
          description?: string
          due_date?: string | null
          evidence_notes?: string | null
          id?: string
          priority?: string | null
          program_id?: string | null
          responsible_person?: string | null
          semester?: string | null
          source_id?: string | null
          source_type?: string
          status?: Database["public"]["Enums"]["recommendation_status"] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recommendations_accreditation_indicator_id_fkey"
            columns: ["accreditation_indicator_id"]
            isOneToOne: false
            referencedRelation: "accreditation_indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          academic_year: string | null
          excel_url: string | null
          generated_at: string | null
          generated_by: string | null
          generated_by_ai: boolean | null
          id: string
          logo_url: string | null
          pdf_url: string | null
          recommendations_text: string | null
          report_type: Database["public"]["Enums"]["report_type"] | null
          semester: string | null
          statistics: Json | null
          status: Database["public"]["Enums"]["report_status"] | null
          summary: string | null
          survey_id: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          excel_url?: string | null
          generated_at?: string | null
          generated_by?: string | null
          generated_by_ai?: boolean | null
          id?: string
          logo_url?: string | null
          pdf_url?: string | null
          recommendations_text?: string | null
          report_type?: Database["public"]["Enums"]["report_type"] | null
          semester?: string | null
          statistics?: Json | null
          status?: Database["public"]["Enums"]["report_status"] | null
          summary?: string | null
          survey_id?: string | null
        }
        Update: {
          academic_year?: string | null
          excel_url?: string | null
          generated_at?: string | null
          generated_by?: string | null
          generated_by_ai?: boolean | null
          id?: string
          logo_url?: string | null
          pdf_url?: string | null
          recommendations_text?: string | null
          report_type?: Database["public"]["Enums"]["report_type"] | null
          semester?: string | null
          statistics?: Json | null
          status?: Database["public"]["Enums"]["report_status"] | null
          summary?: string | null
          survey_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      response_purge_log: {
        Row: {
          actual_students: number
          course_name: string
          deleted_count: number
          deleted_response_ids: NonNullable<Json>
          id: string
          performed_at: string
          performed_by: string | null
          performed_by_email: string | null
          performed_by_name: string | null
          program_id: string | null
          question_id: string | null
          responses_after: number
          responses_before: number
          survey_id: string | null
        }
        ComputedFields: never
        Insert: {
          actual_students: number
          course_name: string
          deleted_count: number
          deleted_response_ids?: NonNullable<Json>
          id?: string
          performed_at?: string
          performed_by?: string | null
          performed_by_email?: string | null
          performed_by_name?: string | null
          program_id?: string | null
          question_id?: string | null
          responses_after: number
          responses_before: number
          survey_id?: string | null
        }
        Update: {
          actual_students?: number
          course_name?: string
          deleted_count?: number
          deleted_response_ids?: NonNullable<Json>
          id?: string
          performed_at?: string
          performed_by?: string | null
          performed_by_email?: string | null
          performed_by_name?: string | null
          program_id?: string | null
          question_id?: string | null
          responses_after?: number
          responses_before?: number
          survey_id?: string | null
        }
        Relationships: []
      }
      responses: {
        Row: {
          id: string
          is_complete: boolean
          respondent_id: string | null
          submission_token: string | null
          submitted_at: string | null
          survey_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_complete?: boolean
          respondent_id?: string | null
          submission_token?: string | null
          submitted_at?: string | null
          survey_id: string
        }
        Update: {
          id?: string
          is_complete?: boolean
          respondent_id?: string | null
          submission_token?: string | null
          submitted_at?: string | null
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      survey_courses: {
        Row: {
          course_id: string | null
          created_at: string | null
          id: string
          survey_id: string | null
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string | null
          id?: string
          survey_id?: string | null
        }
        Update: {
          course_id?: string | null
          created_at?: string | null
          id?: string
          survey_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_courses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_public: boolean | null
          name: string
          template_data: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name: string
          template_data: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name?: string
          template_data?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      surveys: {
        Row: {
          academic_year: string | null
          created_at: string | null
          created_by: string
          description: string | null
          end_date: string | null
          id: string
          is_anonymous: boolean | null
          program_id: string | null
          qr_code: string | null
          semester: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["survey_status"] | null
          survey_link: string | null
          target_enrollment: number | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_anonymous?: boolean | null
          program_id?: string | null
          qr_code?: string | null
          semester?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["survey_status"] | null
          survey_link?: string | null
          target_enrollment?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_anonymous?: boolean | null
          program_id?: string | null
          qr_code?: string | null
          semester?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["survey_status"] | null
          survey_link?: string | null
          target_enrollment?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "surveys_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          key: string
          updated_at: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          program_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          program_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          program_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_accreditation_file: {
        Args: { p_manage: boolean; p_name: string }
        Returns: boolean
      }
      can_edit_accreditation_scope: {
        Args: { _program_id: string }
        Returns: boolean
      }
      can_manage_complaint_attachment: {
        Args: { p_object_name: string }
        Returns: boolean
      }
      can_upload_complaint_attachment: {
        Args: { p_object_name: string }
        Returns: boolean
      }
      can_view_accreditation_scope: {
        Args: { _program_id: string }
        Returns: boolean
      }
      create_accreditation_improvement_plan: {
        Args: {
          p_framework_id: string
          p_language?: string
          p_program_id: string
          p_year: string
        }
        Returns: number
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      faculty_complaint_api: {
        Args: { p_action: string; p_payload?: Json; p_token?: string }
        Returns: Json
      }
      faculty_complaint_notification_targets: {
        Args: { p_event: string }
        Returns: Json
      }
      faculty_complaint_role: {
        Args: { p_complaint: string; p_user: string }
        Returns: string
      }
      finalize_public_complaint_attachments: {
        Args: {
          p_complaint_id: string
          p_submission_token: string
          p_successful_paths: Json
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role_in_program: {
        Args: {
          _program_id: string
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      purge_excess_responses: {
        Args: {
          p_actual_students: number
          p_course_name: string
          p_filter_values: string[]
          p_question_id: string
          p_survey_id: string
        }
        Returns: Json
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      record_archive_export: {
        Args: { p_archive_id: string; p_format?: string }
        Returns: number
      }
      save_report_metadata: {
        Args: {
          p_academic_year: string
          p_report_id: string
          p_semester: string
          p_status: Database["public"]["Enums"]["report_status"]
          p_target_enrollment: number
        }
        Returns: undefined
      }
      set_user_roles: {
        Args: { p_roles: Json; p_user_id: string }
        Returns: undefined
      }
      submit_public_complaint: {
        Args: {
          p_attachments?: Json
          p_complainant_academic_id: string
          p_complainant_type: string
          p_complaint_category: string
          p_complaint_id: string
          p_description: string
          p_program_id: string
          p_student_email: string
          p_student_name: string
          p_subject: string
          p_submission_token: string
        }
        Returns: string
      }
      submit_survey_response: {
        Args: {
          p_answers: Json
          p_submission_token?: string
          p_survey_id: string
        }
        Returns: string
      }
      sync_survey_questions: {
        Args: { p_questions: Json; p_survey_id: string }
        Returns: Json
      }
    }
    Enums: {
      accreditation_compliance: "compliant" | "partial" | "non_compliant"
      accreditation_importance: "critical" | "high" | "medium" | "low"
      accreditation_response_status:
        | "draft"
        | "submitted"
        | "reviewed"
        | "approved"
      accreditation_scope: "national" | "international"
      accreditation_type: "institutional" | "programmatic"
      app_role: "admin" | "coordinator" | "faculty" | "dean" | "program_manager"
      complaint_status: "pending" | "in_progress" | "resolved" | "closed"
      complaint_type: "academic" | "administrative" | "technical" | "other"
      question_type: "likert" | "mcq" | "text" | "rating" | "section"
      recommendation_status:
        | "pending"
        | "in_progress"
        | "completed"
        | "postponed"
      report_status: "responding" | "completed" | "no_response" | "cancelled"
      report_type: "survey" | "program"
      survey_status: "draft" | "active" | "closed"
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
    Enums: {
      accreditation_compliance: ["compliant", "partial", "non_compliant"],
      accreditation_importance: ["critical", "high", "medium", "low"],
      accreditation_response_status: [
        "draft",
        "submitted",
        "reviewed",
        "approved",
      ],
      accreditation_scope: ["national", "international"],
      accreditation_type: ["institutional", "programmatic"],
      app_role: ["admin", "coordinator", "faculty", "dean", "program_manager"],
      complaint_status: ["pending", "in_progress", "resolved", "closed"],
      complaint_type: ["academic", "administrative", "technical", "other"],
      question_type: ["likert", "mcq", "text", "rating", "section"],
      recommendation_status: [
        "pending",
        "in_progress",
        "completed",
        "postponed",
      ],
      report_status: ["responding", "completed", "no_response", "cancelled"],
      report_type: ["survey", "program"],
      survey_status: ["draft", "active", "closed"],
    },
  },
} as const
