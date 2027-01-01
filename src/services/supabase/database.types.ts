export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      cards: {
        Row: {
          body: string
          id: string
          kind: Database['public']['Enums']['card_kind']
          owner_id: string
          photo_id: string | null
          project_id: string
          section: Database['public']['Enums']['card_section']
          sort_key: string
          updated_at: string
          wif_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          id?: string
          kind: Database['public']['Enums']['card_kind']
          owner_id?: string
          photo_id?: string | null
          project_id: string
          section: Database['public']['Enums']['card_section']
          sort_key: string
          updated_at?: string
          wif_id?: string | null
        }
        Update: {
          body?: string
          id?: string
          kind?: Database['public']['Enums']['card_kind']
          owner_id?: string
          photo_id?: string | null
          project_id?: string
          section?: Database['public']['Enums']['card_section']
          sort_key?: string
          updated_at?: string
          wif_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cards_photo_id_fkey'
            columns: ['photo_id']
            isOneToOne: false
            referencedRelation: 'photos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cards_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cards_wif_id_fkey'
            columns: ['wif_id']
            isOneToOne: false
            referencedRelation: 'wifs'
            referencedColumns: ['id']
          },
        ]
      }
      dyeing_details: {
        Row: {
          dry_weight_g: number | null
          dye_type: Database['public']['Enums']['dye_type'] | null
          fiber_class: Database['public']['Enums']['fiber_class'] | null
          material_format: Database['public']['Enums']['material_format'] | null
          method: string
          owner_id: string
          project_id: string
          updated_at: string
          wet_finishing: string
        }
        ComputedFields: never
        Insert: {
          dry_weight_g?: number | null
          dye_type?: Database['public']['Enums']['dye_type'] | null
          fiber_class?: Database['public']['Enums']['fiber_class'] | null
          material_format?: Database['public']['Enums']['material_format'] | null
          method?: string
          owner_id?: string
          project_id: string
          updated_at?: string
          wet_finishing?: string
        }
        Update: {
          dry_weight_g?: number | null
          dye_type?: Database['public']['Enums']['dye_type'] | null
          fiber_class?: Database['public']['Enums']['fiber_class'] | null
          material_format?: Database['public']['Enums']['material_format'] | null
          method?: string
          owner_id?: string
          project_id?: string
          updated_at?: string
          wet_finishing?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dyeing_details_project_id_fkey'
            columns: ['project_id']
            isOneToOne: true
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      dyeing_steps: {
        Row: {
          description: string
          duration: string
          id: string
          is_done: boolean
          name: string
          outcome: string
          owner_id: string
          project_id: string
          sort_key: string
          temperature: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          duration?: string
          id?: string
          is_done?: boolean
          name?: string
          outcome?: string
          owner_id?: string
          project_id: string
          sort_key: string
          temperature?: string
          updated_at?: string
        }
        Update: {
          description?: string
          duration?: string
          id?: string
          is_done?: boolean
          name?: string
          outcome?: string
          owner_id?: string
          project_id?: string
          sort_key?: string
          temperature?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dyeing_steps_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      dyes: {
        Row: {
          amount_g: number | null
          brand: string
          form: Database['public']['Enums']['dye_form']
          hex: string | null
          id: string
          liquid_ml: number | null
          mixed_with: string
          name: string
          owner_id: string
          project_id: string
          sort_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_g?: number | null
          brand?: string
          form?: Database['public']['Enums']['dye_form']
          hex?: string | null
          id?: string
          liquid_ml?: number | null
          mixed_with?: string
          name?: string
          owner_id?: string
          project_id: string
          sort_key: string
          updated_at?: string
        }
        Update: {
          amount_g?: number | null
          brand?: string
          form?: Database['public']['Enums']['dye_form']
          hex?: string | null
          id?: string
          liquid_ml?: number | null
          mixed_with?: string
          name?: string
          owner_id?: string
          project_id?: string
          sort_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dyes_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      final_design_yarns: {
        Row: {
          ends: number | null
          owner_id: string
          picks: number | null
          project_yarn_id: string
          sort_key: string
          yardage_role: Database['public']['Enums']['yardage_role']
        }
        ComputedFields: never
        Insert: {
          ends?: number | null
          owner_id?: string
          picks?: number | null
          project_yarn_id: string
          sort_key: string
          yardage_role?: Database['public']['Enums']['yardage_role']
        }
        Update: {
          ends?: number | null
          owner_id?: string
          picks?: number | null
          project_yarn_id?: string
          sort_key?: string
          yardage_role?: Database['public']['Enums']['yardage_role']
        }
        Relationships: [
          {
            foreignKeyName: 'final_design_yarns_project_yarn_id_fkey'
            columns: ['project_yarn_id']
            isOneToOne: true
            referencedRelation: 'project_yarns'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'final_design_yarns_project_yarn_id_fkey1'
            columns: ['project_yarn_id']
            isOneToOne: true
            referencedRelation: 'yarn_options'
            referencedColumns: ['project_yarn_id']
          },
        ]
      }
      library_yarns: {
        Row: {
          brand: string
          color_name: string
          color_number: string
          fiber: Database['public']['Enums']['fiber'] | null
          hex: string
          hidden_at: string | null
          id: string
          line: string
          notes: string | null
          origin: Database['public']['Enums']['yarn_origin']
          owner_id: string
          size: string
          source_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string
          color_name?: string
          color_number?: string
          fiber?: Database['public']['Enums']['fiber'] | null
          hex: string
          hidden_at?: string | null
          id?: string
          line?: string
          notes?: string | null
          origin: Database['public']['Enums']['yarn_origin']
          owner_id?: string
          size?: string
          source_url?: string | null
          updated_at?: string
        }
        Update: {
          brand?: string
          color_name?: string
          color_number?: string
          fiber?: Database['public']['Enums']['fiber'] | null
          hex?: string
          hidden_at?: string | null
          id?: string
          line?: string
          notes?: string | null
          origin?: Database['public']['Enums']['yarn_origin']
          owner_id?: string
          size?: string
          source_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      palette_swatches: {
        Row: {
          owner_id: string
          palette_id: string
          project_yarn_id: string
          sort_key: string
        }
        ComputedFields: never
        Insert: {
          owner_id?: string
          palette_id: string
          project_yarn_id: string
          sort_key: string
        }
        Update: {
          owner_id?: string
          palette_id?: string
          project_yarn_id?: string
          sort_key?: string
        }
        Relationships: [
          {
            foreignKeyName: 'palette_swatches_palette_id_fkey'
            columns: ['palette_id']
            isOneToOne: false
            referencedRelation: 'palettes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'palette_swatches_project_yarn_id_fkey'
            columns: ['project_yarn_id']
            isOneToOne: false
            referencedRelation: 'project_yarns'
            referencedColumns: ['id']
          },
        ]
      }
      palettes: {
        Row: {
          id: string
          name: string
          owner_id: string
          project_id: string
          sort_key: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name?: string
          owner_id?: string
          project_id: string
          sort_key: string
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          project_id?: string
          sort_key?: string
        }
        Relationships: [
          {
            foreignKeyName: 'palettes_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      photos: {
        Row: {
          height: number | null
          id: string
          owner_id: string
          project_id: string
          storage_path: string
          thumbnail_path: string
          updated_at: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          height?: number | null
          id?: string
          owner_id?: string
          project_id: string
          storage_path: string
          thumbnail_path: string
          updated_at?: string
          width?: number | null
        }
        Update: {
          height?: number | null
          id?: string
          owner_id?: string
          project_id?: string
          storage_path?: string
          thumbnail_path?: string
          updated_at?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'photos_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      project_yarns: {
        Row: {
          brand: string
          color_name: string
          color_number: string
          fiber: Database['public']['Enums']['fiber'] | null
          hex: string
          id: string
          in_stash: boolean
          library_yarn_id: string | null
          line: string
          owner_id: string
          project_id: string
          size: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string
          color_name?: string
          color_number?: string
          fiber?: Database['public']['Enums']['fiber'] | null
          hex: string
          id?: string
          in_stash?: boolean
          library_yarn_id?: string | null
          line?: string
          owner_id?: string
          project_id: string
          size?: string
          updated_at?: string
        }
        Update: {
          brand?: string
          color_name?: string
          color_number?: string
          fiber?: Database['public']['Enums']['fiber'] | null
          hex?: string
          id?: string
          in_stash?: boolean
          library_yarn_id?: string | null
          line?: string
          owner_id?: string
          project_id?: string
          size?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'project_yarns_library_yarn_id_fkey'
            columns: ['library_yarn_id']
            isOneToOne: false
            referencedRelation: 'library_yarns'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'project_yarns_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      projects: {
        Row: {
          cover_photo_id: string | null
          cover_wif_id: string | null
          description: string
          favorite: boolean
          fiber: Database['public']['Enums']['fiber'] | null
          fiber_details: string
          fiber_size: string
          id: string
          owner_id: string
          pdf_export_layouts: NonNullable<Json>
          project_date: string | null
          sort_key: string
          status: Database['public']['Enums']['project_status']
          summary: string
          title: string
          type: Database['public']['Enums']['project_type']
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_photo_id?: string | null
          cover_wif_id?: string | null
          description?: string
          favorite?: boolean
          fiber?: Database['public']['Enums']['fiber'] | null
          fiber_details?: string
          fiber_size?: string
          id?: string
          owner_id?: string
          pdf_export_layouts?: NonNullable<Json>
          project_date?: string | null
          sort_key: string
          status?: Database['public']['Enums']['project_status']
          summary?: string
          title?: string
          type: Database['public']['Enums']['project_type']
          updated_at?: string
        }
        Update: {
          cover_photo_id?: string | null
          cover_wif_id?: string | null
          description?: string
          favorite?: boolean
          fiber?: Database['public']['Enums']['fiber'] | null
          fiber_details?: string
          fiber_size?: string
          id?: string
          owner_id?: string
          pdf_export_layouts?: NonNullable<Json>
          project_date?: string | null
          sort_key?: string
          status?: Database['public']['Enums']['project_status']
          summary?: string
          title?: string
          type?: Database['public']['Enums']['project_type']
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'projects_cover_photo_id_fkey'
            columns: ['cover_photo_id']
            isOneToOne: false
            referencedRelation: 'photos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'projects_cover_wif_id_fkey'
            columns: ['cover_wif_id']
            isOneToOne: false
            referencedRelation: 'wifs'
            referencedColumns: ['id']
          },
        ]
      }
      spinning_details: {
        Row: {
          color: string
          owner_id: string
          ply: string
          project_id: string
          singles_thickness: string
          spinning_type: string
          updated_at: string
          wet_finishing: string
          yardage_yd: number | null
          yarn_thickness: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          owner_id?: string
          ply?: string
          project_id: string
          singles_thickness?: string
          spinning_type?: string
          updated_at?: string
          wet_finishing?: string
          yardage_yd?: number | null
          yarn_thickness?: string
        }
        Update: {
          color?: string
          owner_id?: string
          ply?: string
          project_id?: string
          singles_thickness?: string
          spinning_type?: string
          updated_at?: string
          wet_finishing?: string
          yardage_yd?: number | null
          yarn_thickness?: string
        }
        Relationships: [
          {
            foreignKeyName: 'spinning_details_project_id_fkey'
            columns: ['project_id']
            isOneToOne: true
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      spinning_fibers: {
        Row: {
          id: string
          name: string
          owner_id: string
          project_id: string
          sort_key: string
          updated_at: string
          weight_oz: number | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          name?: string
          owner_id?: string
          project_id: string
          sort_key: string
          updated_at?: string
          weight_oz?: number | null
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          project_id?: string
          sort_key?: string
          updated_at?: string
          weight_oz?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'spinning_fibers_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      unused_files: {
        Row: {
          owner_id: string
          path: string
          remove_after: string
        }
        ComputedFields: never
        Insert: {
          owner_id?: string
          path: string
          remove_after?: string
        }
        Update: {
          owner_id?: string
          path?: string
          remove_after?: string
        }
        Relationships: []
      }
      weaving_details: {
        Row: {
          fringe_per_project_in: number | null
          holes_per_tablet: number | null
          kind: Database['public']['Enums']['weaving_kind']
          length_on_loom_in: number | null
          length_shrinkage_pct: number | null
          length_take_up_pct: number | null
          loom_waste_in: number | null
          owner_id: string
          picks_per_project: number | null
          post_length_in: number | null
          post_width_in: number | null
          ppi: number | null
          pre_length_in: number | null
          pre_width_in: number | null
          project_count: number | null
          project_id: string
          sampling_in: number | null
          sett_epi: number | null
          shafts: number | null
          structure: string
          tablet_count: number | null
          total_ends: number | null
          updated_at: string
          wet_finishing: string
          width_on_loom_in: number | null
          width_shrinkage_pct: number | null
          width_take_up_pct: number | null
        }
        ComputedFields: never
        Insert: {
          fringe_per_project_in?: number | null
          holes_per_tablet?: number | null
          kind?: Database['public']['Enums']['weaving_kind']
          length_on_loom_in?: number | null
          length_shrinkage_pct?: number | null
          length_take_up_pct?: number | null
          loom_waste_in?: number | null
          owner_id?: string
          picks_per_project?: number | null
          post_length_in?: number | null
          post_width_in?: number | null
          ppi?: number | null
          pre_length_in?: number | null
          pre_width_in?: number | null
          project_count?: number | null
          project_id: string
          sampling_in?: number | null
          sett_epi?: number | null
          shafts?: number | null
          structure?: string
          tablet_count?: number | null
          total_ends?: number | null
          updated_at?: string
          wet_finishing?: string
          width_on_loom_in?: number | null
          width_shrinkage_pct?: number | null
          width_take_up_pct?: number | null
        }
        Update: {
          fringe_per_project_in?: number | null
          holes_per_tablet?: number | null
          kind?: Database['public']['Enums']['weaving_kind']
          length_on_loom_in?: number | null
          length_shrinkage_pct?: number | null
          length_take_up_pct?: number | null
          loom_waste_in?: number | null
          owner_id?: string
          picks_per_project?: number | null
          post_length_in?: number | null
          post_width_in?: number | null
          ppi?: number | null
          pre_length_in?: number | null
          pre_width_in?: number | null
          project_count?: number | null
          project_id?: string
          sampling_in?: number | null
          sett_epi?: number | null
          shafts?: number | null
          structure?: string
          tablet_count?: number | null
          total_ends?: number | null
          updated_at?: string
          wet_finishing?: string
          width_on_loom_in?: number | null
          width_shrinkage_pct?: number | null
          width_take_up_pct?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'weaving_details_project_id_fkey'
            columns: ['project_id']
            isOneToOne: true
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      wifs: {
        Row: {
          drive: Database['public']['Enums']['wif_drive'] | null
          ends: number | null
          filename: string
          id: string
          owner_id: string
          picks: number | null
          project_id: string
          shafts: number | null
          shed: Database['public']['Enums']['wif_shed'] | null
          treadles: number | null
          updated_at: string
          wif_text: string
        }
        ComputedFields: never
        Insert: {
          drive?: Database['public']['Enums']['wif_drive'] | null
          ends?: number | null
          filename: string
          id?: string
          owner_id?: string
          picks?: number | null
          project_id: string
          shafts?: number | null
          shed?: Database['public']['Enums']['wif_shed'] | null
          treadles?: number | null
          updated_at?: string
          wif_text: string
        }
        Update: {
          drive?: Database['public']['Enums']['wif_drive'] | null
          ends?: number | null
          filename?: string
          id?: string
          owner_id?: string
          picks?: number | null
          project_id?: string
          shafts?: number | null
          shed?: Database['public']['Enums']['wif_shed'] | null
          treadles?: number | null
          updated_at?: string
          wif_text?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wifs_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      yarn_options: {
        Row: {
          owner_id: string
          project_yarn_id: string
          sort_key: string
        }
        ComputedFields: never
        Insert: {
          owner_id?: string
          project_yarn_id: string
          sort_key: string
        }
        Update: {
          owner_id?: string
          project_yarn_id?: string
          sort_key?: string
        }
        Relationships: [
          {
            foreignKeyName: 'yarn_options_project_yarn_id_fkey'
            columns: ['project_yarn_id']
            isOneToOne: true
            referencedRelation: 'project_yarns'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_final_design_yarn: {
        Args: {
          custom_fields?: Json
          final_sort_key: string
          from_library_yarn_id?: string
          new_id: string
          option_sort_key: string
          to_project_id: string
        }
        Returns: string
      }
      add_image_card: {
        Args: {
          card_id: string
          height: number
          photo_id: string
          project_id: string
          section: Database['public']['Enums']['card_section']
          sort_key: string
          storage_path: string
          thumbnail_path: string
          width: number
        }
        Returns: undefined
      }
      add_palette_swatch: {
        Args: {
          custom_fields?: Json
          from_library_yarn_id?: string
          new_id: string
          swatch_sort_key: string
          to_palette_id: string
        }
        Returns: string
      }
      add_project_yarn_to_library: {
        Args: { fields: Json; from_project_yarn_id: string; new_id: string }
        Returns: undefined
      }
      add_wif_card: {
        Args: {
          card_id: string
          drive?: Database['public']['Enums']['wif_drive']
          ends: number
          filename: string
          picks: number
          project_id: string
          section: Database['public']['Enums']['card_section']
          shafts: number
          shed?: Database['public']['Enums']['wif_shed']
          sort_key: string
          treadles: number
          wif_id: string
          wif_text: string
        }
        Returns: undefined
      }
      add_yarn_option: {
        Args: {
          custom_fields?: Json
          from_library_yarn_id?: string
          new_id: string
          option_sort_key: string
          to_project_id: string
        }
        Returns: string
      }
      backup_tables: { Args: Record<PropertyKey, never>; Returns: string[] }
      backup_version: { Args: Record<PropertyKey, never>; Returns: number }
      choose_project_yarn: {
        Args: {
          custom_fields: Json
          from_library_yarn_id: string
          new_id: string
          to_project_id: string
        }
        Returns: string
      }
      demo_draft: { Args: Record<PropertyKey, never>; Returns: string }
      demo_wif_id: { Args: Record<PropertyKey, never>; Returns: string }
      import_library_yarns: {
        Args: { added: Json; removed: string[]; updated: Json }
        Returns: undefined
      }
      is_demo: { Args: { account_id: string }; Returns: boolean }
      is_demo_sample: { Args: { path: string }; Returns: boolean }
      make_backup: { Args: Record<PropertyKey, never>; Returns: Json }
      reset_demo: { Args: Record<PropertyKey, never>; Returns: undefined }
      restore_backup: { Args: { backup: Json }; Returns: undefined }
      save_library_yarn: {
        Args: {
          fields: Json
          new_id: string
          propagate: boolean
          save_as_new: boolean
          yarn_id: string
        }
        Returns: string
      }
      sync_project_yarns: { Args: { from_id: string; to_id: string }; Returns: undefined }
    }
    Enums: {
      card_kind: 'note' | 'image' | 'wif'
      card_section:
        'brainstorming' | 'finalNotes' | 'finalWifs' | 'planning' | 'progress' | 'completed'
      dye_form: 'dry' | 'mixed'
      dye_type: 'natural' | 'acid' | 'reactive' | 'other'
      fiber: 'cotton' | 'tencelBamboo' | 'wool' | 'silk' | 'linen' | 'mixed' | 'other'
      fiber_class: 'cellulose' | 'animal' | 'blend' | 'other'
      material_format: 'fiber' | 'yarn' | 'fabric'
      project_status: 'planning' | 'inProgress' | 'completed'
      project_type: 'weaving' | 'spinning' | 'dyeing'
      weaving_kind: 'multiShaft' | 'inkle' | 'tablet' | 'tapestry'
      wif_drive: 'treadled' | 'liftplan'
      wif_shed: 'rising' | 'sinking'
      yardage_role: 'warp' | 'weft' | 'both'
      yarn_origin: 'default' | 'custom'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      card_kind: ['note', 'image', 'wif'],
      card_section: [
        'brainstorming',
        'finalNotes',
        'finalWifs',
        'planning',
        'progress',
        'completed',
      ],
      dye_form: ['dry', 'mixed'],
      dye_type: ['natural', 'acid', 'reactive', 'other'],
      fiber: ['cotton', 'tencelBamboo', 'wool', 'silk', 'linen', 'mixed', 'other'],
      fiber_class: ['cellulose', 'animal', 'blend', 'other'],
      material_format: ['fiber', 'yarn', 'fabric'],
      project_status: ['planning', 'inProgress', 'completed'],
      project_type: ['weaving', 'spinning', 'dyeing'],
      weaving_kind: ['multiShaft', 'inkle', 'tablet', 'tapestry'],
      wif_drive: ['treadled', 'liftplan'],
      wif_shed: ['rising', 'sinking'],
      yardage_role: ['warp', 'weft', 'both'],
      yarn_origin: ['default', 'custom'],
    },
  },
} as const
