# 🎓 AlphaKidsAI - Complete Database Setup Guide

## 📋 Overview

This guide will help you set up the complete database for your AlphaKidsAI project in Supabase. The setup includes:

- ✅ **8 Core Tables** with proper relationships
- ✅ **Row Level Security (RLS)** policies for data protection
- ✅ **Triggers** for automatic data management
- ✅ **Functions** for business logic
- ✅ **Indexes** for optimal performance
- ✅ **Storage Buckets** for file uploads
- ✅ **Views** for complex queries
- ✅ **Foreign Keys** for data integrity

---

## 🚀 Quick Start

### Step 1: Open Supabase SQL Editor

1. Go to your Supabase project dashboard
2. Click on **SQL Editor** in the left sidebar
3. Click **New Query**

### Step 2: Run the Setup Script

1. Open the file: `supabase/COMPLETE_DATABASE_SETUP_FINAL.sql`
2. Copy **ALL** the content (Ctrl+A, Ctrl+C)
3. Paste it into the Supabase SQL Editor
4. Click **Run** (or press Ctrl+Enter)

### Step 3: Verify Success

You should see a success message like this:

```
🎉 ALPHA KIDS AI DATABASE SETUP COMPLETE! 🎉
✅ All tables created successfully
✅ All RLS policies applied
✅ All indexes created
✅ Helper functions installed
```

---

## 📊 Database Schema

### Tables Overview

| Table | Purpose | Key Features |
|-------|---------|--------------|
| `profiles` | User accounts (teachers & parents) | Auto-created on signup |
| `groups` | Classrooms/groups | Unique join codes |
| `children` | Students | Linked to parents & groups |
| `feedback` | Teacher feedback | Daily, homework, progress |
| `assignments` | Homework/activities | Text, video, activity types |
| `assignment_recipients` | Who gets assignments | Tracks completion |
| `assignment_submissions` | Student work | Multiple submission types |
| `assignment_feedback` | Grading & feedback | Ratings & comments |

### Relationships

```
profiles (teacher) ──┬─→ groups ──→ children ←── profiles (parent)
                     │                 │
                     └─→ assignments ──┼─→ assignment_recipients
                                       │
                                       └─→ assignment_submissions
                                           └─→ assignment_feedback
```

---

## 🔐 Row Level Security (RLS)

### What is RLS?

RLS ensures that users can only access their own data:

- **Teachers** can only see their groups, students, and assignments
- **Parents** can only see their own children and related data
- **No one** can access data they don't own

### Key Policies

#### Profiles
- Users can view/update their own profile
- Teachers can view other teachers (for collaboration)

#### Groups
- Teachers can CRUD their own groups
- Parents can view groups where their children are members

#### Children
- Parents have full control over their children
- Teachers can view/update children in their groups

#### Assignments
- Teachers can CRUD their own assignments
- Parents can view assignments for their children's groups

#### Submissions
- Parents can submit work for their children
- Teachers can view submissions for their assignments

---

## 🔧 Functions & Triggers

### Automatic Functions

1. **`handle_new_user()`**
   - Automatically creates a profile when a user signs up
   - Extracts name and role from signup metadata

2. **`update_updated_at_column()`**
   - Automatically updates `updated_at` timestamp on record changes

3. **`generate_join_code()`**
   - Generates random 6-character codes for groups
   - Format: `ABC123` (letters and numbers)

### Utility Functions

1. **`get_group_children_count(group_id)`**
   - Returns number of children in a group

2. **`get_assignment_completion_rate(assignment_id)`**
   - Returns completion percentage (0-100)

3. **`get_child_average_rating(child_id)`**
   - Returns average rating from feedback

4. **`is_join_code_valid(code)`**
   - Checks if a join code exists and is active

5. **`get_group_by_join_code(code)`**
   - Returns group details by join code

---

## 📦 Storage Buckets

### Available Buckets

| Bucket | Purpose | Max Size | Allowed Types |
|--------|---------|----------|---------------|
| `avatars` | Profile pictures | 5 MB | Images (jpg, png, gif, webp) |
| `child-photos` | Student photos | 5 MB | Images |
| `assignments` | Teacher uploads | 50 MB | Images, videos, PDFs, docs |
| `submissions` | Student uploads | 50 MB | Images, videos, PDFs, text |

### Storage Policies

- **Avatars**: Users can upload/update their own, everyone can view
- **Child Photos**: Parents upload, parents & teachers can view
- **Assignments**: Teachers upload, teachers & parents can view
- **Submissions**: Parents upload, teachers & parents can view

---

## 📈 Views for Easy Queries

### `children_with_details`

Complete information about children including parent and teacher details.

```sql
SELECT * FROM children_with_details WHERE parent_id = auth.uid();
```

### `assignments_with_stats`

Assignments with completion statistics.

```sql
SELECT * FROM assignments_with_stats WHERE teacher_id = auth.uid();
```

---

## 🎯 Common Use Cases

### 1. Teacher Creates a Group

```sql
INSERT INTO groups (name, teacher_id, join_code)
VALUES ('Grade 1A', auth.uid(), generate_join_code());
```

### 2. Parent Joins Group with Code

```sql
-- First, get group info
SELECT * FROM get_group_by_join_code('ABC123');

-- Then, update child's group
UPDATE children 
SET group_id = 'group-uuid-here'
WHERE id = 'child-uuid' AND parent_id = auth.uid();
```

### 3. Teacher Creates Assignment

```sql
INSERT INTO assignments (teacher_id, group_id, title, description, assignment_type, due_date)
VALUES (
  auth.uid(),
  'group-uuid',
  'Math Homework',
  'Complete pages 10-15',
  'text',
  '2024-12-01 23:59:00'
);
```

### 4. Assign to Specific Children

```sql
INSERT INTO assignment_recipients (assignment_id, child_id)
SELECT 'assignment-uuid', id 
FROM children 
WHERE group_id = 'group-uuid';
```

### 5. Parent Submits Work

```sql
INSERT INTO assignment_submissions (assignment_id, child_id, submission_type, submission_text)
VALUES (
  'assignment-uuid',
  'child-uuid',
  'text',
  'Here is my homework answer...'
);
```

### 6. Teacher Gives Feedback

```sql
INSERT INTO assignment_feedback (assignment_id, child_id, teacher_id, feedback_text, rating)
VALUES (
  'assignment-uuid',
  'child-uuid',
  auth.uid(),
  'Great work! Keep it up!',
  5
);
```

---

## 🐛 Troubleshooting

### Issue: "new row violates row-level security policy"

**Solution**: Make sure you're authenticated and the data belongs to you.

```sql
-- Check your user ID
SELECT auth.uid();

-- Check your profile
SELECT * FROM profiles WHERE id = auth.uid();
```

### Issue: "Cannot create profile"

**Solution**: The trigger should auto-create profiles. If it fails:

```sql
-- Manually create profile
INSERT INTO profiles (id, email, full_name, role)
VALUES (auth.uid(), 'your@email.com', 'Your Name', 'teacher');
```

### Issue: "Storage upload fails"

**Solution**: Check bucket policies and file size/type.

```sql
-- Verify buckets exist
SELECT * FROM storage.buckets;

-- Check storage policies
SELECT * FROM storage.policies;
```

### Issue: "Join code not working"

**Solution**: Verify the code exists and is active.

```sql
-- Check if code is valid
SELECT is_join_code_valid('ABC123');

-- Get group by code
SELECT * FROM get_group_by_join_code('ABC123');
```

---

## 🔄 Updating the Database

If you need to make changes later:

1. **Add a new column**:
```sql
ALTER TABLE children ADD COLUMN nickname text;
```

2. **Add a new index**:
```sql
CREATE INDEX idx_children_nickname ON children(nickname);
```

3. **Add a new policy**:
```sql
CREATE POLICY "policy_name" ON table_name
  FOR SELECT TO authenticated
  USING (condition);
```

---

## 📞 Support

If you encounter issues:

1. Check the Supabase logs (Dashboard → Logs)
2. Verify RLS policies are correct
3. Check that triggers are active
4. Ensure storage buckets are created

---

## ✨ Features Included

- ✅ **Auto-profile creation** on signup
- ✅ **Auto-timestamp updates** on changes
- ✅ **Unique join codes** for groups
- ✅ **Completion tracking** for assignments
- ✅ **Rating system** for feedback
- ✅ **File upload support** with storage
- ✅ **Performance indexes** on all tables
- ✅ **Data integrity** with foreign keys
- ✅ **Security** with RLS policies
- ✅ **Utility functions** for common tasks

---

## 🎉 You're All Set!

Your AlphaKidsAI database is now fully configured and ready to use. Start building your app and let the database handle the rest!

**Happy coding! 🚀**

