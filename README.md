# Alpha Kids AI

A comprehensive learning management system for children, connecting parents, teachers, and students.

## Features

### For Parents

- 👶 Manage children profiles
- 📚 View assignments and homework
- 📤 Submit assignments (text, photo, video)
- ⭐ See teacher feedback and ratings
- 👥 Join groups with join codes

### For Teachers

- 📊 Analytics dashboard with statistics
- 👥 Create and manage groups
- 📝 Create assignments (text, video, activity)
- 👁️ View student submissions
- ✅ Give feedback and ratings
- 🔍 Search and filter assignments

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Backend**: Supabase (Database, Auth, Storage)
- **Icons**: Lucide React

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup

1. Go to your Supabase Dashboard → SQL Editor
2. Copy and paste the entire content from `supabase/complete_database_setup.sql`
3. Click "Run" to set up the complete database

### 4. Run Development Server

```bash
npm run dev
```

Open http://localhost:5173

## Project Structure

```
src/
├── components/          # React components
│   ├── ParentDashboard.tsx
│   ├── TeacherDashboard.tsx
│   └── ...
├── contexts/           # React contexts (Auth)
├── lib/               # Utilities (Supabase client)
└── main.tsx           # Entry point

supabase/
└── complete_database_setup.sql  # Complete database setup
```

## Key Features

### Assignment Submission System

- Parents can submit text, photos, or videos
- Files stored as base64 in database
- Real-time status tracking (To Check → Graded)

### Teacher Feedback System

- View all submissions in one place
- Filter by status (To Check, Graded, Not Submitted)
- Rate submissions (1-5 stars)
- Write feedback comments

### Group Management

- Create groups with auto-generated join codes
- Add/remove students
- Rename or delete groups
- View all students in each group

## License

TSI AUCA
