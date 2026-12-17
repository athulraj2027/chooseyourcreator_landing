# ChooseYourCreator web

Landing pages and web app (Next.js 16, Tailwind 4).

```bash
npm install
npm run dev
```
## Web app (creators and brands)

Besides the landing pages (brands at `/`, creators at `/for-creators`), this project is the creator/brand web app: sign up / log in (separate pages per side), campaigns, applications, agreements, payments, chat, notifications, analytics, billing, support and settings. Admin accounts use the separate admin panel.

1. Start the backend API (default `http://localhost:4000`).
2. Set `NEXT_PUBLIC_API_URL` in `.env.local` (and optionally `NEXT_PUBLIC_GOOGLE_CLIENT_ID` for Google sign-in).
3. `npm run dev` serves the site on **http://localhost:3001**.
