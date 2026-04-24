# 🎓 AlphaKidsAI - Supabase Database

Complete database setup for the AlphaKidsAI educational platform.

---

## 📁 Files in This Directory

| File | Purpose | When to Use |
|------|---------|-------------|
| **COMPLETE_DATABASE_SETUP_FINAL.sql** | 🔥 **Main setup script** | Run this FIRST in Supabase SQL Editor |
| **DATABASE_SETUP_INSTRUCTIONS.md** | 📖 Complete documentation | Read for detailed explanations |
| **SETUP_CHECKLIST.md** | ✅ Verification checklist | Use to verify setup worked |
| **COMMON_QUERIES.sql** | 🔍 Query examples | Copy queries for testing/debugging |
| **README.md** | 📋 This file | Quick overview |

---

## 🚀 Quick Start (3 Steps)

### 1️⃣ Run the Setup Script

```bash
1. Open Supabase Dashboard → SQL Editor
2. Copy ALL content from: COMPLETE_DATABASE_SETUP_FINAL.sql
3. Paste and click "Run"
4. Wait for success message (5-10 seconds)
```

### 2️⃣ Verify It Worked

```sql
-- Run this in SQL Editor:
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' ORDER BY table_name;

-- You should see 8 tables
```

### 3️⃣ Start Using Your App

```bash
✅ Database is ready!
✅ Sign up users in your app
✅ Profiles auto-create
✅ Start creating groups and assignments
```

---

## 📊 What Gets Created

### 🗄️ Tables (8)

```
profiles              → User accounts (teachers & parents)
├── groups            → Classrooms/groups
│   └── children      → Students
│       ├── feedback  → Teacher feedback
│       └── assignments → Homework/activities
│           ├── assignment_recipients → Who gets what
│           ├── assignment_submissions → Student work
│           └── assignment_feedback → Grading
```

### 🔐 Security (37 RLS Policies)

- ✅ Teachers can only see their groups & students
- ✅ Parents can only see their own children
- ✅ Automatic data isolation
- ✅ No unauthorized access possible

### ⚡ Functions (8)

| Function | Purpose |
|----------|---------|
| `generate_join_code()` | Create random 6-char codes |
| `handle_new_user()` | Auto-create profile on signup |
| `update_updated_at_column()` | Auto-update timestamps |
| `get_group_children_count()` | Count students in group |
| `get_assignment_completion_rate()` | Calculate % complete |
| `get_child_average_rating()` | Get average feedback rating |
| `is_join_code_valid()` | Check if code exists |
| `get_group_by_join_code()` | Find group by code |

### 🔔 Triggers (8)

- Auto-create profile when user signs up
- Auto-update `updated_at` on all tables
- Maintain data consistency

### 📦 Storage Buckets (4)

| Bucket | Size Limit | Public | Purpose |
|--------|------------|--------|---------|
| `avatars` | 5 MB | ✅ Yes | Profile pictures |
| `child-photos` | 5 MB | ✅ Yes | Student photos |
| `assignments` | 50 MB | ❌ No | Teacher uploads |
| `submissions` | 50 MB | ❌ No | Student work |

### 📈 Views (2)

- `children_with_details` - Complete child info with parent/teacher
- `assignments_with_stats` - Assignments with completion stats

### 🚀 Indexes (25+)

- Performance indexes on all foreign keys
- Indexes on frequently queried columns
- Optimized for fast queries

---

## 🎯 Common Use Cases

### Teacher Workflow

```sql
-- 1. Create a group
INSERT INTO groups (name, teacher_id, join_code)
VALUES ('Grade 1A', auth.uid(), generate_join_code());

-- 2. Share join code with parents
SELECT join_code FROM groups WHERE teacher_id = auth.uid();

-- 3. Create assignment
INSERT INTO assignments (teacher_id, group_id, title, description, assignment_type)
VALUES (auth.uid(), 'group-id', 'Math Homework', 'Pages 10-15', 'text');

-- 4. View submissions
SELECT * FROM assignment_submissions WHERE assignment_id = 'assignment-id';

-- 5. Give feedback
INSERT INTO assignment_feedback (assignment_id, child_id, teacher_id, feedback_text, rating)
VALUES ('assignment-id', 'child-id', auth.uid(), 'Great work!', 5);
```

### Parent Workflow

```sql
-- 1. Create child profile
INSERT INTO children (first_name, last_name, parent_id)
VALUES ('John', 'Doe', auth.uid());

-- 2. Join group with code
SELECT * FROM get_group_by_join_code('ABC123');
UPDATE children SET group_id = 'group-id' WHERE id = 'child-id';

-- 3. View assignments
SELECT * FROM assignments WHERE group_id = 'group-id';

-- 4. Submit work
INSERT INTO assignment_submissions (assignment_id, child_id, submission_type, submission_text)
VALUES ('assignment-id', 'child-id', 'text', 'My homework answer...');

-- 5. View feedback
SELECT * FROM assignment_feedback WHERE child_id = 'child-id';
```

---

## 🔍 Testing Your Setup

### Quick Test Queries

```sql
-- 1. Check your user ID
SELECT auth.uid();

-- 2. Check your profile
SELECT * FROM profiles WHERE id = auth.uid();

-- 3. Test join code generation
SELECT generate_join_code();

-- 4. Count all tables
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';
-- Should return: 8

-- 5. Count all policies
SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public';
-- Should return: ~37

-- 6. Check storage buckets
SELECT * FROM storage.buckets;
-- Should return: 4 buckets
```

---

## 📖 Documentation

### For Setup & Installation
👉 Read: `DATABASE_SETUP_INSTRUCTIONS.md`

### For Verification
👉 Use: `SETUP_CHECKLIST.md`

### For Query Examples
👉 Reference: `COMMON_QUERIES.sql`

---

## 🎨 Database Schema Diagram

```
┌─────────────┐
│  auth.users │ (Supabase Auth)
└──────┬──────┘
       │
       ↓
┌─────────────┐
│  profiles   │ (id, email, full_name, role)
└──────┬──────┘
       │
       ├─────────────────────────────────┐
       │                                 │
       ↓ (teacher)                       ↓ (parent)
┌─────────────┐                   ┌─────────────┐
│   groups    │                   │  children   │
│ (join_code) │←──────────────────│ (group_id)  │
└──────┬──────┘                   └──────┬──────┘
       │                                 │
       ↓                                 ↓
┌─────────────┐                   ┌─────────────┐
│ assignments │                   │  feedback   │
└──────┬──────┘                   └─────────────┘
       │
       ├──→ assignment_recipients
       ├──→ assignment_submissions
       └──→ assignment_feedback
```

---

## 🛠️ Maintenance

### Backup Your Database

```bash
# In Supabase Dashboard:
Settings → Database → Backups
```

### Monitor Performance

```sql
-- Check slow queries
SELECT * FROM pg_stat_statements 
ORDER BY total_time DESC LIMIT 10;

-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Update Schema

```sql
-- Add new column
ALTER TABLE children ADD COLUMN nickname text;

-- Add new index
CREATE INDEX idx_children_nickname ON children(nickname);

-- Add new policy
CREATE POLICY "policy_name" ON table_name
  FOR SELECT TO authenticated
  USING (condition);
```

---

## 🐛 Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| "relation does not exist" | Re-run setup script |
| "RLS policy violation" | Check you're authenticated |
| "duplicate key" | Use UPDATE instead of INSERT |
| Storage upload fails | Check bucket policies |
| Trigger not firing | Verify trigger is enabled |

### Get Help

1. Check Supabase logs (Dashboard → Logs)
2. Review RLS policies
3. Test with `COMMON_QUERIES.sql`
4. Check `SETUP_CHECKLIST.md`

---

## ✨ Features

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

## 📊 Statistics

- **Tables:** 8
- **RLS Policies:** ~37
- **Functions:** 8
- **Triggers:** 8
- **Storage Buckets:** 4
- **Storage Policies:** ~16
- **Indexes:** 25+
- **Views:** 2
- **Foreign Keys:** 12+

---

## 🎉 You're All Set!

Your AlphaKidsAI database is production-ready with:

✅ Complete data model
✅ Security policies
✅ Performance optimization
✅ File storage
✅ Automatic triggers
✅ Utility functions

**Start building your app now!** 🚀

---

## 📞 Support

Need help? Check these resources:

1. **Setup Guide:** `DATABASE_SETUP_INSTRUCTIONS.md`
2. **Checklist:** `SETUP_CHECKLIST.md`
3. **Query Examples:** `COMMON_QUERIES.sql`
4. **Supabase Docs:** https://supabase.com/docs

---

**Last Updated:** 2024
**Version:** 1.0.0
**Status:** ✅ Production Ready

