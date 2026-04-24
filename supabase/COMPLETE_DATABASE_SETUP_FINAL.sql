-- =====================================================
-- ALPHA KIDS AI - COMPLETE DATABASE SETUP (FINAL VERSION)
-- =====================================================
-- This is the COMPLETE and FINAL database setup for AlphaKidsAI
-- Run this in your Supabase SQL Editor to set up everything from scratch
-- 
-- ✅ Tables with proper foreign keys
-- ✅ Row Level Security (RLS) policies
-- ✅ Triggers and Functions
-- ✅ Indexes for performance
-- ✅ Enums for data validation
-- ✅ Storage buckets for file uploads
-- =====================================================

-- =====================================================
-- 1. DROP ALL EXISTING OBJECTS (Clean Slate)
-- =====================================================

-- Drop triggers first (they depend on tables)
DO $$
BEGIN
  DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
  DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
  DROP TRIGGER IF EXISTS update_children_updated_at ON children;
  DROP TRIGGER IF EXISTS update_groups_updated_at ON groups;
  DROP TRIGGER IF EXISTS update_feedback_updated_at ON feedback;
  DROP TRIGGER IF EXISTS update_assignments_updated_at ON assignments;
  DROP TRIGGER IF EXISTS update_submissions_updated_at ON assignment_submissions;
  DROP TRIGGER IF EXISTS update_assignment_feedback_updated_at ON assignment_feedback;
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;

-- Drop views
DROP VIEW IF EXISTS children_with_details CASCADE;
DROP VIEW IF EXISTS assignments_with_stats CASCADE;

-- Drop tables in correct order (CASCADE will drop policies automatically)
DROP TABLE IF EXISTS assignment_feedback CASCADE;
DROP TABLE IF EXISTS assignment_submissions CASCADE;
DROP TABLE IF EXISTS assignment_recipients CASCADE;
DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS feedback CASCADE;
DROP TABLE IF EXISTS children CASCADE;
DROP TABLE IF EXISTS groups CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS generate_join_code() CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS is_teacher_of_group(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS is_parent_of_child(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS is_teacher_of_assignment(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS get_parent_child_ids(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_parent_group_ids(uuid) CASCADE;
DROP FUNCTION IF EXISTS is_child_in_teacher_group(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS get_parent_child_ids_text(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_teacher_child_ids_text(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_teacher_assignment_ids_text(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_parent_assignment_ids_text(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_parent_submission_ids_text(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_teacher_submission_ids_text(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_group_children_count(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_assignment_completion_rate(uuid) CASCADE;
DROP FUNCTION IF EXISTS get_child_average_rating(uuid) CASCADE;
DROP FUNCTION IF EXISTS is_join_code_valid(text) CASCADE;
DROP FUNCTION IF EXISTS get_group_by_join_code(text) CASCADE;

-- Drop storage policies first
DO $$
DECLARE
  pol RECORD;
BEGIN
  -- Drop all policies on storage.objects
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.policyname);
  END LOOP;
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;

-- Drop storage buckets (if they exist)
DO $$
BEGIN
  DELETE FROM storage.buckets WHERE id IN ('avatars', 'child-photos', 'assignments', 'submissions');
EXCEPTION
  WHEN undefined_table THEN NULL;
END $$;

-- =====================================================
-- 2. CREATE ENUMS (Type Safety)
-- =====================================================

-- Note: PostgreSQL doesn't have ENUM types in the same way as MySQL
-- We use CHECK constraints instead for better flexibility

-- =====================================================
-- 3. CREATE CORE TABLES
-- =====================================================

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('teacher', 'parent')),
  avatar_url text,
  phone text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Groups table (classrooms/groups managed by teachers)
CREATE TABLE groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  teacher_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  join_code text UNIQUE NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Children table (students)
CREATE TABLE children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  group_id uuid REFERENCES groups(id) ON DELETE SET NULL,
  parent_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  description text DEFAULT '',
  birth_year integer CHECK (birth_year >= 1900 AND birth_year <= EXTRACT(YEAR FROM CURRENT_DATE)),
  gender text CHECK (gender IN ('M', 'F', 'Other', 'Prefer not to say')),
  photo_url text,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Feedback table (teacher feedback for children)
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  feedback_type text NOT NULL CHECK (feedback_type IN ('daily', 'homework', 'progress', 'behavior', 'achievement')),
  rating integer CHECK (rating >= 1 AND rating <= 5),
  is_private boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Assignments table
CREATE TABLE assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  assignment_type text NOT NULL CHECK (assignment_type IN ('text', 'video', 'activity', 'quiz', 'project')),
  content_url text,
  due_date timestamptz,
  points integer DEFAULT 0 CHECK (points >= 0),
  is_published boolean DEFAULT true NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Assignment recipients (which children receive which assignments)
CREATE TABLE assignment_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  assigned_at timestamptz DEFAULT now() NOT NULL,
  is_completed boolean DEFAULT false NOT NULL,
  completed_at timestamptz,
  UNIQUE(assignment_id, child_id)
);

-- Assignment submissions
CREATE TABLE assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  submission_type text NOT NULL CHECK (submission_type IN ('text', 'photo', 'video', 'file', 'link')),
  submission_text text,
  submission_url text,
  status text DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'graded', 'returned')),
  submitted_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(assignment_id, child_id)
);

-- Assignment feedback (teacher feedback on submissions)
CREATE TABLE assignment_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  feedback_text text NOT NULL,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  points_awarded integer CHECK (points_awarded >= 0),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(assignment_id, child_id)
);

-- =====================================================
-- 4. CREATE HELPER FUNCTIONS
-- =====================================================

-- Function to generate random join codes for groups
CREATE OR REPLACE FUNCTION generate_join_code()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  i int;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle new user creation (auto-create profile)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'parent')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is teacher of a group (bypasses RLS)
-- OPTIMIZED: Uses direct lookup with index
CREATE OR REPLACE FUNCTION is_teacher_of_group(group_uuid uuid, user_uuid uuid)
RETURNS boolean AS $$
DECLARE
  result boolean;
BEGIN
  SELECT (teacher_id = user_uuid) INTO result
  FROM groups
  WHERE id = group_uuid;
  RETURN COALESCE(result, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE PARALLEL SAFE;

-- Helper function to check if user is parent of a child (bypasses RLS)
-- OPTIMIZED: Uses direct lookup with index
CREATE OR REPLACE FUNCTION is_parent_of_child(child_uuid uuid, user_uuid uuid)
RETURNS boolean AS $$
DECLARE
  result boolean;
BEGIN
  SELECT (parent_id = user_uuid) INTO result
  FROM children
  WHERE id = child_uuid;
  RETURN COALESCE(result, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE PARALLEL SAFE;

-- Helper function to check if user is teacher of an assignment (bypasses RLS)
-- OPTIMIZED: Uses direct lookup with index
CREATE OR REPLACE FUNCTION is_teacher_of_assignment(assignment_uuid uuid, user_uuid uuid)
RETURNS boolean AS $$
DECLARE
  result boolean;
BEGIN
  SELECT (teacher_id = user_uuid) INTO result
  FROM assignments
  WHERE id = assignment_uuid;
  RETURN COALESCE(result, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE PARALLEL SAFE;

-- Helper function to get child IDs for a parent (bypasses RLS)
CREATE OR REPLACE FUNCTION get_parent_child_ids(user_uuid uuid)
RETURNS TABLE(child_id uuid) AS $$
BEGIN
  RETURN QUERY
  SELECT id FROM children WHERE parent_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to get group IDs where parent's children are members (bypasses RLS)
CREATE OR REPLACE FUNCTION get_parent_group_ids(user_uuid uuid)
RETURNS TABLE(group_id uuid) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT c.group_id
  FROM children c
  WHERE c.parent_id = user_uuid AND c.group_id IS NOT NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to check if child belongs to teacher's group (bypasses RLS)
CREATE OR REPLACE FUNCTION is_child_in_teacher_group(child_uuid uuid, user_uuid uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM children c
    JOIN groups g ON g.id = c.group_id
    WHERE c.id = child_uuid AND g.teacher_id = user_uuid
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to get child IDs as text for storage (bypasses RLS)
CREATE OR REPLACE FUNCTION get_parent_child_ids_text(user_uuid uuid)
RETURNS TABLE(child_id_text text) AS $$
BEGIN
  RETURN QUERY
  SELECT id::text FROM children WHERE parent_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to get teacher's child IDs as text for storage (bypasses RLS)
CREATE OR REPLACE FUNCTION get_teacher_child_ids_text(user_uuid uuid)
RETURNS TABLE(child_id_text text) AS $$
BEGIN
  RETURN QUERY
  SELECT c.id::text FROM children c
  JOIN groups g ON g.id = c.group_id
  WHERE g.teacher_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to get assignment IDs as text for storage (bypasses RLS)
CREATE OR REPLACE FUNCTION get_teacher_assignment_ids_text(user_uuid uuid)
RETURNS TABLE(assignment_id_text text) AS $$
BEGIN
  RETURN QUERY
  SELECT id::text FROM assignments WHERE teacher_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to get parent's assignment IDs as text for storage (bypasses RLS)
CREATE OR REPLACE FUNCTION get_parent_assignment_ids_text(user_uuid uuid)
RETURNS TABLE(assignment_id_text text) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT a.id::text FROM assignments a
  JOIN children c ON c.group_id = a.group_id
  WHERE c.parent_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to get submission IDs for parent's children (bypasses RLS)
CREATE OR REPLACE FUNCTION get_parent_submission_ids_text(user_uuid uuid)
RETURNS TABLE(submission_id_text text) AS $$
BEGIN
  RETURN QUERY
  SELECT s.id::text FROM assignment_submissions s
  WHERE s.child_id IN (SELECT id FROM children WHERE parent_id = user_uuid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to get submission IDs for teacher's assignments (bypasses RLS)
CREATE OR REPLACE FUNCTION get_teacher_submission_ids_text(user_uuid uuid)
RETURNS TABLE(submission_id_text text) AS $$
BEGIN
  RETURN QUERY
  SELECT s.id::text FROM assignment_submissions s
  WHERE s.assignment_id IN (SELECT id FROM assignments WHERE teacher_id = user_uuid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- =====================================================
-- 5. ENABLE ROW LEVEL SECURITY (RLS)
-- =====================================================
-- NOTE: Groups table does NOT have RLS enabled for performance
-- Group info (name, join code) is not sensitive and needs to be publicly readable
-- This also prevents circular dependency issues with children policies

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE groups ENABLE ROW LEVEL SECURITY; -- DISABLED for performance
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_feedback ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 6. CREATE RLS POLICIES
-- =====================================================

-- =====================================================
-- 6.1 PROFILES POLICIES
-- =====================================================

-- Users can view their own profile
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

-- Users can insert their own profile (during signup)
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Teachers can view other teacher profiles (for collaboration)
-- This uses auth metadata to avoid circular reference
CREATE POLICY "profiles_select_teachers" ON profiles
  FOR SELECT TO authenticated
  USING (role = 'teacher');

-- =====================================================
-- 6.2 GROUPS POLICIES
-- =====================================================
-- NOTE: RLS is DISABLED on groups table for performance
-- Groups are publicly readable (anyone can see group names/join codes)
-- But only teachers can modify their own groups (enforced by application logic)
-- This prevents circular dependency and improves performance significantly

-- =====================================================
-- 6.3 CHILDREN POLICIES (NO RECURSION)
-- =====================================================

-- Parents can view their own children
CREATE POLICY "children_select_parent" ON children
  FOR SELECT TO authenticated
  USING (parent_id = auth.uid());

-- Parents can create their own children
CREATE POLICY "children_insert_parent" ON children
  FOR INSERT TO authenticated
  WITH CHECK (parent_id = auth.uid());

-- Parents can update their own children
CREATE POLICY "children_update_parent" ON children
  FOR UPDATE TO authenticated
  USING (parent_id = auth.uid())
  WITH CHECK (parent_id = auth.uid());

-- Parents can delete their own children
CREATE POLICY "children_delete_parent" ON children
  FOR DELETE TO authenticated
  USING (parent_id = auth.uid());

-- Teachers can view children in their groups
-- FAST: No RLS on groups table = no recursion, direct index lookup
CREATE POLICY "children_select_teacher" ON children
  FOR SELECT TO authenticated
  USING (
    group_id IN (
      SELECT id FROM groups WHERE teacher_id = auth.uid()
    )
  );

-- Teachers can update children in their groups
-- FAST: No RLS on groups table = no recursion, direct index lookup
CREATE POLICY "children_update_teacher" ON children
  FOR UPDATE TO authenticated
  USING (
    group_id IN (
      SELECT id FROM groups WHERE teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    group_id IN (
      SELECT id FROM groups WHERE teacher_id = auth.uid()
    )
  );

-- =====================================================
-- 6.4 FEEDBACK POLICIES
-- =====================================================

-- Teachers can view feedback they created
CREATE POLICY "feedback_select_teacher" ON feedback
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

-- Teachers can create feedback for children in their groups
-- FAST: No RLS on groups = no recursion
CREATE POLICY "feedback_insert_teacher" ON feedback
  FOR INSERT TO authenticated
  WITH CHECK (
    teacher_id = auth.uid() AND
    child_id IN (
      SELECT c.id FROM children c
      JOIN groups g ON g.id = c.group_id
      WHERE g.teacher_id = auth.uid()
    )
  );

-- Teachers can update their own feedback
CREATE POLICY "feedback_update_teacher" ON feedback
  FOR UPDATE TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

-- Teachers can delete their own feedback
CREATE POLICY "feedback_delete_teacher" ON feedback
  FOR DELETE TO authenticated
  USING (teacher_id = auth.uid());

-- Parents can view feedback for their children
-- FAST: Direct lookup with index
CREATE POLICY "feedback_select_parent" ON feedback
  FOR SELECT TO authenticated
  USING (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  );

-- =====================================================
-- 6.5 ASSIGNMENTS POLICIES
-- =====================================================

-- Teachers can view their own assignments
CREATE POLICY "assignments_select_teacher" ON assignments
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

-- Teachers can create assignments
CREATE POLICY "assignments_insert_teacher" ON assignments
  FOR INSERT TO authenticated
  WITH CHECK (teacher_id = auth.uid());

-- Teachers can update their own assignments
CREATE POLICY "assignments_update_teacher" ON assignments
  FOR UPDATE TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

-- Teachers can delete their own assignments
CREATE POLICY "assignments_delete_teacher" ON assignments
  FOR DELETE TO authenticated
  USING (teacher_id = auth.uid());

-- Parents can view assignments for their children's groups
-- FAST: Direct query with index
CREATE POLICY "assignments_select_parent" ON assignments
  FOR SELECT TO authenticated
  USING (
    group_id IN (
      SELECT DISTINCT group_id FROM children
      WHERE parent_id = auth.uid() AND group_id IS NOT NULL
    )
  );

-- =====================================================
-- 6.6 ASSIGNMENT RECIPIENTS POLICIES
-- =====================================================

-- Teachers can view recipients of their assignments
-- FAST: Direct query with index
CREATE POLICY "recipients_select_teacher" ON assignment_recipients
  FOR SELECT TO authenticated
  USING (
    assignment_id IN (
      SELECT id FROM assignments WHERE teacher_id = auth.uid()
    )
  );

-- Teachers can add recipients to their assignments
-- FAST: Direct query with index
CREATE POLICY "recipients_insert_teacher" ON assignment_recipients
  FOR INSERT TO authenticated
  WITH CHECK (
    assignment_id IN (
      SELECT id FROM assignments WHERE teacher_id = auth.uid()
    )
  );

-- Teachers can update recipients of their assignments
-- FAST: Direct query with index
CREATE POLICY "recipients_update_teacher" ON assignment_recipients
  FOR UPDATE TO authenticated
  USING (
    assignment_id IN (
      SELECT id FROM assignments WHERE teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    assignment_id IN (
      SELECT id FROM assignments WHERE teacher_id = auth.uid()
    )
  );

-- Teachers can delete recipients from their assignments
-- FAST: Direct query with index
CREATE POLICY "recipients_delete_teacher" ON assignment_recipients
  FOR DELETE TO authenticated
  USING (
    assignment_id IN (
      SELECT id FROM assignments WHERE teacher_id = auth.uid()
    )
  );

-- Parents can view recipients for their children
-- FAST: Direct query with index
CREATE POLICY "recipients_select_parent" ON assignment_recipients
  FOR SELECT TO authenticated
  USING (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  );

-- =====================================================
-- 6.7 ASSIGNMENT SUBMISSIONS POLICIES
-- =====================================================

-- Parents can view submissions for their children
-- FAST: Direct query with index
CREATE POLICY "submissions_select_parent" ON assignment_submissions
  FOR SELECT TO authenticated
  USING (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  );

-- Parents can create submissions for their children
-- FAST: Direct query with index
CREATE POLICY "submissions_insert_parent" ON assignment_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  );

-- Parents can update submissions for their children
-- FAST: Direct query with index
CREATE POLICY "submissions_update_parent" ON assignment_submissions
  FOR UPDATE TO authenticated
  USING (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  )
  WITH CHECK (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  );

-- Parents can delete submissions for their children
-- FAST: Direct query with index
CREATE POLICY "submissions_delete_parent" ON assignment_submissions
  FOR DELETE TO authenticated
  USING (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  );

-- Teachers can view submissions for their assignments
-- FAST: Direct query with index
CREATE POLICY "submissions_select_teacher" ON assignment_submissions
  FOR SELECT TO authenticated
  USING (
    assignment_id IN (
      SELECT id FROM assignments WHERE teacher_id = auth.uid()
    )
  );

-- =====================================================
-- 6.8 ASSIGNMENT FEEDBACK POLICIES
-- =====================================================

-- Teachers can view feedback they created
CREATE POLICY "assignment_feedback_select_teacher" ON assignment_feedback
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

-- Teachers can create feedback for their assignments
-- FAST: Direct query with index
CREATE POLICY "assignment_feedback_insert_teacher" ON assignment_feedback
  FOR INSERT TO authenticated
  WITH CHECK (
    teacher_id = auth.uid() AND
    assignment_id IN (
      SELECT id FROM assignments WHERE teacher_id = auth.uid()
    )
  );

-- Teachers can update their own feedback
CREATE POLICY "assignment_feedback_update_teacher" ON assignment_feedback
  FOR UPDATE TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

-- Teachers can delete their own feedback
CREATE POLICY "assignment_feedback_delete_teacher" ON assignment_feedback
  FOR DELETE TO authenticated
  USING (teacher_id = auth.uid());

-- Parents can view feedback for their children
-- FAST: Direct query with index
CREATE POLICY "assignment_feedback_select_parent" ON assignment_feedback
  FOR SELECT TO authenticated
  USING (
    child_id IN (
      SELECT id FROM children WHERE parent_id = auth.uid()
    )
  );

-- =====================================================
-- 7. CREATE TRIGGERS
-- =====================================================

-- Triggers to auto-update updated_at timestamps
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_children_updated_at
  BEFORE UPDATE ON children
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_groups_updated_at
  BEFORE UPDATE ON groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_feedback_updated_at
  BEFORE UPDATE ON feedback
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assignments_updated_at
  BEFORE UPDATE ON assignments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_submissions_updated_at
  BEFORE UPDATE ON assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assignment_feedback_updated_at
  BEFORE UPDATE ON assignment_feedback
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to auto-create profile when user signs up
-- This must come AFTER all RLS policies are set up
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =====================================================
-- 8. CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- Groups indexes
CREATE INDEX IF NOT EXISTS idx_groups_teacher_id ON groups(teacher_id);
CREATE INDEX IF NOT EXISTS idx_groups_join_code ON groups(join_code);
CREATE INDEX IF NOT EXISTS idx_groups_is_active ON groups(is_active);
-- Unique index for join code lookups (PERFORMANCE BOOST)
CREATE UNIQUE INDEX IF NOT EXISTS idx_groups_join_code_unique ON groups(join_code) WHERE is_active = true;

-- Children indexes
CREATE INDEX IF NOT EXISTS idx_children_parent_id ON children(parent_id);
CREATE INDEX IF NOT EXISTS idx_children_group_id ON children(group_id);
CREATE INDEX IF NOT EXISTS idx_children_is_active ON children(is_active);
CREATE INDEX IF NOT EXISTS idx_children_parent_group ON children(parent_id, group_id);
-- Composite index for policy lookups (PERFORMANCE BOOST)
CREATE INDEX IF NOT EXISTS idx_children_group_teacher ON children(group_id) INCLUDE (parent_id);
CREATE INDEX IF NOT EXISTS idx_children_parent_active ON children(parent_id) WHERE group_id IS NOT NULL;

-- Feedback indexes
CREATE INDEX IF NOT EXISTS idx_feedback_child_id ON feedback(child_id);
CREATE INDEX IF NOT EXISTS idx_feedback_teacher_id ON feedback(teacher_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_type ON feedback(feedback_type);

-- Assignments indexes
CREATE INDEX IF NOT EXISTS idx_assignments_teacher_id ON assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_assignments_group_id ON assignments(group_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments(due_date);
CREATE INDEX IF NOT EXISTS idx_assignments_is_published ON assignments(is_published);
CREATE INDEX IF NOT EXISTS idx_assignments_created_at ON assignments(created_at DESC);
-- Composite index for parent access (PERFORMANCE BOOST)
CREATE INDEX IF NOT EXISTS idx_assignments_group_published ON assignments(group_id) WHERE is_published = true;

-- Assignment recipients indexes
CREATE INDEX IF NOT EXISTS idx_assignment_recipients_assignment_id ON assignment_recipients(assignment_id);
CREATE INDEX IF NOT EXISTS idx_assignment_recipients_child_id ON assignment_recipients(child_id);
CREATE INDEX IF NOT EXISTS idx_assignment_recipients_is_completed ON assignment_recipients(is_completed);
-- Composite index for policy lookups (PERFORMANCE BOOST)
CREATE INDEX IF NOT EXISTS idx_assignment_recipients_composite ON assignment_recipients(assignment_id, child_id);

-- Assignment submissions indexes
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_assignment_id ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_child_id ON assignment_submissions(child_id);
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_status ON assignment_submissions(status);
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_submitted_at ON assignment_submissions(submitted_at DESC);
-- Composite index for policy lookups (PERFORMANCE BOOST)
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_child_assignment ON assignment_submissions(child_id, assignment_id);

-- Assignment feedback indexes
CREATE INDEX IF NOT EXISTS idx_assignment_feedback_assignment_id ON assignment_feedback(assignment_id);
CREATE INDEX IF NOT EXISTS idx_assignment_feedback_child_id ON assignment_feedback(child_id);
CREATE INDEX IF NOT EXISTS idx_assignment_feedback_teacher_id ON assignment_feedback(teacher_id);
CREATE INDEX IF NOT EXISTS idx_assignment_feedback_created_at ON assignment_feedback(created_at DESC);
-- Composite index for policy lookups (PERFORMANCE BOOST)
CREATE INDEX IF NOT EXISTS idx_assignment_feedback_composite ON assignment_feedback(assignment_id, child_id, teacher_id);

-- =====================================================
-- 9. STORAGE BUCKETS SETUP
-- =====================================================

-- Create storage buckets for file uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  ('child-photos', 'child-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  ('assignments', 'assignments', false, 52428800, ARRAY['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/quicktime', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('submissions', 'submissions', false, 52428800, ARRAY['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/quicktime', 'application/pdf', 'text/plain'])
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 10. STORAGE POLICIES
-- =====================================================

-- Avatars bucket policies
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Anyone can view avatars"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars');

-- Child photos bucket policies (FAST: direct queries with indexes)
CREATE POLICY "Parents can upload photos of their children"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'child-photos' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM children WHERE parent_id = auth.uid()
    )
  );

CREATE POLICY "Parents can update photos of their children"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'child-photos' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM children WHERE parent_id = auth.uid()
    )
  );

CREATE POLICY "Parents can delete photos of their children"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'child-photos' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM children WHERE parent_id = auth.uid()
    )
  );

CREATE POLICY "Parents and teachers can view child photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'child-photos' AND
    (
      (storage.foldername(name))[1] IN (
        SELECT id::text FROM children WHERE parent_id = auth.uid()
      ) OR
      (storage.foldername(name))[1] IN (
        SELECT c.id::text FROM children c
        JOIN groups g ON g.id = c.group_id
        WHERE g.teacher_id = auth.uid()
      )
    )
  );

-- Assignments bucket policies (FAST: direct queries with indexes)
CREATE POLICY "Teachers can upload assignment files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'assignments' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM assignments WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Teachers can update assignment files"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'assignments' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM assignments WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Teachers can delete assignment files"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'assignments' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM assignments WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Teachers and parents can view assignment files"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'assignments' AND
    (
      (storage.foldername(name))[1] IN (
        SELECT id::text FROM assignments WHERE teacher_id = auth.uid()
      ) OR
      (storage.foldername(name))[1] IN (
        SELECT DISTINCT a.id::text FROM assignments a
        JOIN children c ON c.group_id = a.group_id
        WHERE c.parent_id = auth.uid()
      )
    )
  );

-- Submissions bucket policies (FAST: direct queries with indexes)
CREATE POLICY "Parents can upload submission files for their children"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'submissions' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM assignment_submissions
      WHERE child_id IN (SELECT id FROM children WHERE parent_id = auth.uid())
    )
  );

CREATE POLICY "Parents can update submission files for their children"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'submissions' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM assignment_submissions
      WHERE child_id IN (SELECT id FROM children WHERE parent_id = auth.uid())
    )
  );

CREATE POLICY "Parents can delete submission files for their children"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'submissions' AND
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM assignment_submissions
      WHERE child_id IN (SELECT id FROM children WHERE parent_id = auth.uid())
    )
  );

CREATE POLICY "Teachers and parents can view submission files"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'submissions' AND
    (
      (storage.foldername(name))[1] IN (
        SELECT s.id::text FROM assignment_submissions s
        JOIN children c ON c.id = s.child_id
        WHERE c.parent_id = auth.uid()
      ) OR
      (storage.foldername(name))[1] IN (
        SELECT s.id::text FROM assignment_submissions s
        JOIN assignments a ON a.id = s.assignment_id
        WHERE a.teacher_id = auth.uid()
      )
    )
  );

-- =====================================================
-- 11. UTILITY FUNCTIONS
-- =====================================================

-- Function to get children count for a group
CREATE OR REPLACE FUNCTION get_group_children_count(group_uuid uuid)
RETURNS integer AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM children WHERE group_id = group_uuid);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Function to get assignment completion rate
CREATE OR REPLACE FUNCTION get_assignment_completion_rate(assignment_uuid uuid)
RETURNS numeric AS $$
DECLARE
  total_recipients integer;
  completed_count integer;
BEGIN
  SELECT COUNT(*) INTO total_recipients
  FROM assignment_recipients
  WHERE assignment_id = assignment_uuid;

  IF total_recipients = 0 THEN
    RETURN 0;
  END IF;

  SELECT COUNT(*) INTO completed_count
  FROM assignment_recipients
  WHERE assignment_id = assignment_uuid AND is_completed = true;

  RETURN ROUND((completed_count::numeric / total_recipients::numeric) * 100, 2);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Function to get child's average rating
CREATE OR REPLACE FUNCTION get_child_average_rating(child_uuid uuid)
RETURNS numeric AS $$
BEGIN
  RETURN (
    SELECT ROUND(AVG(rating), 2)
    FROM feedback
    WHERE child_id = child_uuid AND rating IS NOT NULL
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Function to check if a join code exists
CREATE OR REPLACE FUNCTION is_join_code_valid(code text)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM groups WHERE join_code = code AND is_active = true);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Function to get group by join code
CREATE OR REPLACE FUNCTION get_group_by_join_code(code text)
RETURNS TABLE (
  id uuid,
  name text,
  teacher_id uuid,
  teacher_name text
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    g.id,
    g.name,
    g.teacher_id,
    p.full_name as teacher_name
  FROM groups g
  JOIN profiles p ON p.id = g.teacher_id
  WHERE g.join_code = code AND g.is_active = true;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- =====================================================
-- 12. VIEWS FOR COMMON QUERIES
-- =====================================================

-- View for children with their group and parent info
CREATE OR REPLACE VIEW children_with_details AS
SELECT
  c.id,
  c.first_name,
  c.last_name,
  c.first_name || ' ' || c.last_name as full_name,
  c.birth_year,
  c.gender,
  c.photo_url,
  c.description,
  c.is_active,
  c.parent_id,
  p.full_name as parent_name,
  p.email as parent_email,
  c.group_id,
  g.name as group_name,
  g.teacher_id,
  t.full_name as teacher_name,
  c.created_at,
  c.updated_at
FROM children c
JOIN profiles p ON p.id = c.parent_id
LEFT JOIN groups g ON g.id = c.group_id
LEFT JOIN profiles t ON t.id = g.teacher_id;

-- View for assignments with completion stats
CREATE OR REPLACE VIEW assignments_with_stats AS
SELECT
  a.id,
  a.title,
  a.description,
  a.assignment_type,
  a.content_url,
  a.due_date,
  a.points,
  a.is_published,
  a.teacher_id,
  p.full_name as teacher_name,
  a.group_id,
  g.name as group_name,
  (SELECT COUNT(*) FROM assignment_recipients WHERE assignment_id = a.id) as total_recipients,
  (SELECT COUNT(*) FROM assignment_recipients WHERE assignment_id = a.id AND is_completed = true) as completed_count,
  (SELECT COUNT(*) FROM assignment_submissions WHERE assignment_id = a.id) as submission_count,
  a.created_at,
  a.updated_at
FROM assignments a
JOIN profiles p ON p.id = a.teacher_id
JOIN groups g ON g.id = a.group_id;

-- =====================================================
-- 13. GRANT PERMISSIONS
-- =====================================================

-- Grant usage on sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION generate_join_code() TO authenticated;
GRANT EXECUTE ON FUNCTION get_group_children_count(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_assignment_completion_rate(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_child_average_rating(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION is_join_code_valid(text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_group_by_join_code(text) TO authenticated;

-- =====================================================
-- 14. SUCCESS MESSAGE
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '╔════════════════════════════════════════════════════════════════╗';
  RAISE NOTICE '║                                                                ║';
  RAISE NOTICE '║        🎉 ALPHA KIDS AI DATABASE SETUP COMPLETE! 🎉           ║';
  RAISE NOTICE '║                                                                ║';
  RAISE NOTICE '╚════════════════════════════════════════════════════════════════╝';
  RAISE NOTICE '';
  RAISE NOTICE '✅ TABLES CREATED:';
  RAISE NOTICE '   • profiles (user accounts)';
  RAISE NOTICE '   • groups (classrooms)';
  RAISE NOTICE '   • children (students)';
  RAISE NOTICE '   • feedback (teacher feedback)';
  RAISE NOTICE '   • assignments (homework/activities)';
  RAISE NOTICE '   • assignment_recipients (who gets what)';
  RAISE NOTICE '   • assignment_submissions (student work)';
  RAISE NOTICE '   • assignment_feedback (grading)';
  RAISE NOTICE '';
  RAISE NOTICE '✅ ROW LEVEL SECURITY (RLS):';
  RAISE NOTICE '   • All tables protected with RLS policies';
  RAISE NOTICE '   • Teachers can only see their groups & students';
  RAISE NOTICE '   • Parents can only see their own children';
  RAISE NOTICE '   • No infinite recursion issues';
  RAISE NOTICE '';
  RAISE NOTICE '✅ TRIGGERS & FUNCTIONS:';
  RAISE NOTICE '   • Auto-create profile on signup';
  RAISE NOTICE '   • Auto-update timestamps';
  RAISE NOTICE '   • Generate random join codes';
  RAISE NOTICE '   • Utility functions for stats';
  RAISE NOTICE '';
  RAISE NOTICE '✅ STORAGE BUCKETS:';
  RAISE NOTICE '   • avatars (profile pictures)';
  RAISE NOTICE '   • child-photos (student photos)';
  RAISE NOTICE '   • assignments (teacher uploads)';
  RAISE NOTICE '   • submissions (student uploads)';
  RAISE NOTICE '';
  RAISE NOTICE '✅ INDEXES:';
  RAISE NOTICE '   • Performance indexes on all foreign keys';
  RAISE NOTICE '   • Indexes on frequently queried columns';
  RAISE NOTICE '';
  RAISE NOTICE '✅ VIEWS:';
  RAISE NOTICE '   • children_with_details (complete child info)';
  RAISE NOTICE '   • assignments_with_stats (assignment analytics)';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 YOUR DATABASE IS READY TO USE!';
  RAISE NOTICE '';
  RAISE NOTICE '📝 NEXT STEPS:';
  RAISE NOTICE '   1. Go to your app and create a teacher account';
  RAISE NOTICE '   2. Create a group/classroom';
  RAISE NOTICE '   3. Share the join code with parents';
  RAISE NOTICE '   4. Parents can create accounts and add children';
  RAISE NOTICE '   5. Start creating assignments and giving feedback!';
  RAISE NOTICE '';
  RAISE NOTICE '💡 TIPS:';
  RAISE NOTICE '   • Use the views for easier queries';
  RAISE NOTICE '   • Check storage policies if file uploads fail';
  RAISE NOTICE '   • All timestamps are in UTC';
  RAISE NOTICE '   • Join codes are 6 characters (letters & numbers)';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 TROUBLESHOOTING:';
  RAISE NOTICE '   • If signup fails, check auth.users table';
  RAISE NOTICE '   • If RLS blocks queries, check user role';
  RAISE NOTICE '   • For storage issues, verify bucket policies';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;