import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'teacher' | 'parent';
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  teacher_id: string;
  join_code: string;
  created_at: string;
}

export interface Child {
  id: string;
  first_name: string;
  last_name: string;
  group_id: string;
  parent_id: string;
  created_at: string;
}

export interface Feedback {
  id: string;
  child_id: string;
  teacher_id: string;
  content: string;
  feedback_type: 'daily' | 'homework' | 'progress';
  created_at: string;
}

export interface Assignment {
  id: string;
  teacher_id: string;
  group_id: string;
  title: string;
  description: string;
  assignment_type: 'text' | 'video' | 'activity';
  content_url?: string;
  due_date?: string;
  created_at: string;
}

export interface AssignmentRecipient {
  id: string;
  assignment_id: string;
  child_id: string;
  assigned_at: string;
}

export interface AssignmentFeedback {
  id: string;
  assignment_id: string;
  child_id: string;
  teacher_id: string;
  feedback_text: string;
  rating?: number;
  created_at: string;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  child_id: string;
  submission_type: 'text' | 'photo' | 'video' | 'file';
  submission_text?: string;
  submission_url?: string;
  submitted_at: string;
}
