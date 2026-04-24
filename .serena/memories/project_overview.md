Project: Alpha Kids AI — a learning management system for children connecting parents, teachers, and students.
Tech stack: React 18 + TypeScript + Vite; Tailwind CSS; Supabase (DB/Auth/Storage); Lucide React icons.
Entrypoints: `index.html`, `src/main.tsx`, `src/App.tsx`.
Structure:
- `src/components/`: UI components (e.g., ParentDashboard, TeacherDashboard)
- `src/contexts/`: React contexts (Auth)
- `src/lib/`: utilities (Supabase client)
- `src/index.css`: Tailwind base/styles
- `supabase/complete_database_setup.sql`: full DB setup script
Other configs: `vite.config.ts`, `tailwind.config.js`, `eslint.config.js`, `tsconfig*.json`, `netlify.toml`.