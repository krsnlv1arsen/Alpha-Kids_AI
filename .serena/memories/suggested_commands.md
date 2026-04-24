Common project commands (PowerShell):
- Install deps: `npm install`
- Dev server: `npm run dev` (Vite, default http://localhost:5173)
- Build: `npm run build`
- Preview build: `npm run preview`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Deploy (Netlify): `npm run deploy` or draft `npm run deploy:draft`

System utility commands (PowerShell equivalents):
- List files: `Get-ChildItem` (or `ls` alias)
- Change dir: `Set-Location <path>` (or `cd`)
- Find files: `Get-ChildItem -Recurse -Filter <pattern>`
- Grep: `rg <pattern>` (ripgrep) or `Get-ChildItem -Recurse | Select-String -Pattern <pattern>`
- Git: `git status`, `git diff`, `git log`, `git add`, `git commit`