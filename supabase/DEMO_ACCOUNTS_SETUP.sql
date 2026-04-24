-- ============================================
-- 🎭 DEMO ACCOUNTS SETUP FOR ALPHAKIDS
-- ============================================
-- This script creates 2 demo accounts with realistic data:
-- 1. Teacher: Sarah Johnson
-- 2. Parent: Michael Chen
-- ============================================

-- Note: You need to create these users in Supabase Auth Dashboard first
-- Then run this script to populate their data

-- ============================================
-- STEP 1: CREATE DEMO USERS IN SUPABASE AUTH
-- ============================================
-- Go to: Supabase Dashboard → Authentication → Users → Add User
-- 
-- Teacher Account:
--   Email: sarah.johnson@alphakids.demo
--   Password: Demo123!
--   Auto Confirm: YES
--
-- Parent Account:
--   Email: michael.chen@alphakids.demo
--   Password: Demo123!
--   Auto Confirm: YES
--
-- After creating users, get their UUIDs and replace below:

-- ============================================
-- STEP 2: SET YOUR USER IDs HERE
-- ============================================
-- Replace these with actual UUIDs from Supabase Auth Dashboard

DO $$
DECLARE
  teacher_id uuid;
  parent_id uuid;
  group_id uuid;
  child1_id uuid;
  child2_id uuid;
  assignment1_id uuid;
  assignment2_id uuid;
  assignment3_id uuid;
BEGIN
  -- Get the user IDs (you need to replace emails with actual created users)
  SELECT id INTO teacher_id FROM auth.users WHERE email = 'sarah.johnson@alphakids.demo' LIMIT 1;
  SELECT id INTO parent_id FROM auth.users WHERE email = 'michael.chen@alphakids.demo' LIMIT 1;

  -- Check if users exist
  IF teacher_id IS NULL THEN
    RAISE EXCEPTION 'Teacher user not found. Please create sarah.johnson@alphakids.demo in Auth first.';
  END IF;

  IF parent_id IS NULL THEN
    RAISE EXCEPTION 'Parent user not found. Please create michael.chen@alphakids.demo in Auth first.';
  END IF;

  -- ============================================
  -- CREATE PROFILES
  -- ============================================
  
  -- Teacher Profile
  INSERT INTO profiles (id, email, full_name, role, created_at)
  VALUES (
    teacher_id,
    'sarah.johnson@alphakids.demo',
    'Sarah Johnson',
    'teacher',
    NOW() - INTERVAL '6 months'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = 'Sarah Johnson',
    role = 'teacher';

  -- Parent Profile
  INSERT INTO profiles (id, email, full_name, role, created_at)
  VALUES (
    parent_id,
    'michael.chen@alphakids.demo',
    'Michael Chen',
    'parent',
    NOW() - INTERVAL '4 months'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = 'Michael Chen',
    role = 'parent';

  -- ============================================
  -- CREATE GROUP (Classroom)
  -- ============================================
  
  INSERT INTO groups (id, name, description, teacher_id, join_code, created_at)
  VALUES (
    gen_random_uuid(),
    'Sunshine Kindergarten - Class A',
    'Morning class for 5-6 year olds. Focus on early literacy, math basics, and creative arts.',
    teacher_id,
    'SUN123',
    NOW() - INTERVAL '5 months'
  )
  RETURNING id INTO group_id;

  -- ============================================
  -- CREATE CHILDREN
  -- ============================================
  
  -- Child 1: Emma Chen
  INSERT INTO children (id, first_name, last_name, birth_year, parent_id, group_id, created_at)
  VALUES (
    gen_random_uuid(),
    'Emma',
    'Chen',
    2019,
    parent_id,
    group_id,
    NOW() - INTERVAL '4 months'
  )
  RETURNING id INTO child1_id;

  -- Child 2: Lucas Chen
  INSERT INTO children (id, first_name, last_name, birth_year, parent_id, group_id, created_at)
  VALUES (
    gen_random_uuid(),
    'Lucas',
    'Chen',
    2020,
    parent_id,
    group_id,
    NOW() - INTERVAL '4 months'
  )
  RETURNING id INTO child2_id;

  -- ============================================
  -- CREATE ASSIGNMENTS
  -- ============================================
  
  -- Assignment 1: Letter Recognition (Completed with feedback)
  INSERT INTO assignments (id, title, description, assignment_type, teacher_id, group_id, due_date, created_at)
  VALUES (
    gen_random_uuid(),
    'Letter Recognition - A to E',
    'Practice writing letters A, B, C, D, and E. Draw a picture of something that starts with each letter!',
    'activity',
    teacher_id,
    group_id,
    NOW() + INTERVAL '2 days',
    NOW() - INTERVAL '5 days'
  )
  RETURNING id INTO assignment1_id;

  -- Assignment 2: Counting Fun (Submitted, waiting for feedback)
  INSERT INTO assignments (id, title, description, assignment_type, teacher_id, group_id, due_date, created_at)
  VALUES (
    gen_random_uuid(),
    'Counting Fun - Numbers 1 to 10',
    'Count objects around your house! Take photos of groups of 1, 2, 3... up to 10 items.',
    'activity',
    teacher_id,
    group_id,
    NOW() + INTERVAL '3 days',
    NOW() - INTERVAL '2 days'
  )
  RETURNING id INTO assignment2_id;

  -- Assignment 3: Story Time (Not yet submitted)
  INSERT INTO assignments (id, title, description, assignment_type, teacher_id, group_id, due_date, created_at)
  VALUES (
    gen_random_uuid(),
    'Story Time - My Favorite Animal',
    'Draw your favorite animal and tell us 3 things about it. Parents can help write the words!',
    'text',
    teacher_id,
    group_id,
    NOW() + INTERVAL '5 days',
    NOW() - INTERVAL '1 day'
  )
  RETURNING id INTO assignment3_id;

  -- ============================================
  -- CREATE ASSIGNMENT RECIPIENTS
  -- ============================================
  
  -- All assignments for both children
  INSERT INTO assignment_recipients (assignment_id, child_id)
  VALUES 
    (assignment1_id, child1_id),
    (assignment1_id, child2_id),
    (assignment2_id, child1_id),
    (assignment2_id, child2_id),
    (assignment3_id, child1_id),
    (assignment3_id, child2_id);

  -- ============================================
  -- CREATE SUBMISSIONS
  -- ============================================

  -- Emma's submission for Assignment 1 (Letter Recognition)
  INSERT INTO assignment_submissions (assignment_id, child_id, submission_type, submission_text, submitted_at)
  VALUES (
    assignment1_id,
    child1_id,
    'text',
    'Emma practiced all her letters! A is for Apple, B is for Ball, C is for Cat, D is for Dog, E is for Elephant. She drew beautiful pictures for each one!',
    NOW() - INTERVAL '3 days'
  );

  -- Lucas's submission for Assignment 1 (Letter Recognition)
  INSERT INTO assignment_submissions (assignment_id, child_id, submission_type, submission_text, submitted_at)
  VALUES (
    assignment1_id,
    child2_id,
    'text',
    'Lucas worked hard on his letters. He especially loved drawing the elephant for E!',
    NOW() - INTERVAL '3 days'
  );

  -- Emma's submission for Assignment 2 (Counting) - waiting for feedback
  INSERT INTO assignment_submissions (assignment_id, child_id, submission_type, submission_text, submitted_at)
  VALUES (
    assignment2_id,
    child1_id,
    'text',
    'Emma counted: 1 teddy bear, 2 shoes, 3 books, 4 crayons, 5 toy cars, 6 blocks, 7 pencils, 8 stickers, 9 buttons, 10 cookies!',
    NOW() - INTERVAL '1 day'
  );

  -- ============================================
  -- CREATE FEEDBACK
  -- ============================================

  -- Feedback for Emma's Letter Recognition
  INSERT INTO assignment_feedback (assignment_id, child_id, teacher_id, rating, feedback_text, created_at)
  VALUES (
    assignment1_id,
    child1_id,
    teacher_id,
    5,
    'Excellent work, Emma! Your letters are beautifully written and your drawings are so creative. I especially love your elephant! Keep up the great work! ⭐',
    NOW() - INTERVAL '2 days'
  );

  -- Feedback for Lucas's Letter Recognition
  INSERT INTO assignment_feedback (assignment_id, child_id, teacher_id, rating, feedback_text, created_at)
  VALUES (
    assignment1_id,
    child2_id,
    teacher_id,
    4,
    'Great job, Lucas! Your letters are getting better every day. Try to make the lines a bit straighter next time. Your elephant drawing is wonderful! 🎨',
    NOW() - INTERVAL '2 days'
  );

  -- ============================================
  -- SUCCESS MESSAGE
  -- ============================================
  
  RAISE NOTICE '✅ Demo accounts created successfully!';
  RAISE NOTICE '';
  RAISE NOTICE '👩‍🏫 TEACHER ACCOUNT:';
  RAISE NOTICE '   Email: sarah.johnson@alphakids.demo';
  RAISE NOTICE '   Password: Demo123!';
  RAISE NOTICE '   Name: Sarah Johnson';
  RAISE NOTICE '   Group: Sunshine Kindergarten - Class A';
  RAISE NOTICE '   Join Code: SUN123';
  RAISE NOTICE '';
  RAISE NOTICE '👨‍👧‍👦 PARENT ACCOUNT:';
  RAISE NOTICE '   Email: michael.chen@alphakids.demo';
  RAISE NOTICE '   Password: Demo123!';
  RAISE NOTICE '   Name: Michael Chen';
  RAISE NOTICE '   Children: Emma Chen (5 years), Lucas Chen (4 years)';
  RAISE NOTICE '';
  RAISE NOTICE '📊 DEMO DATA INCLUDES:';
  RAISE NOTICE '   • 1 Classroom group';
  RAISE NOTICE '   • 2 Children enrolled';
  RAISE NOTICE '   • 3 Assignments created';
  RAISE NOTICE '   • 3 Submissions (2 graded, 1 pending)';
  RAISE NOTICE '   • 2 Teacher feedback entries';
  RAISE NOTICE '';
  RAISE NOTICE '🎉 You can now sign in with either account!';

END $$;

