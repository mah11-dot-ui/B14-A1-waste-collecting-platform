# EcoCollect - Client

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 frontend for the Smart Waste Collection & Recycling Platform.

## Run

```bash
npm install
npm run dev     # http://localhost:3000
```

The API is expected at `http://localhost:5000` (configure with `NEXT_PUBLIC_API_URL` in `.env.local`).

## Structure

- `src/app/(site)` - public pages (home, about, services, waste categories, legal)
- `src/app/(auth)` - login and register
- `src/app/dashboard` - customer area
- `src/app/operator` - operator area
- `src/app/admin` - admin area
- `src/app/payment` - gateway checkout page
- `src/components` - UI primitives, site chrome, dashboard widgets, charts
- `src/lib` - API client, auth context, types, utilities

See the root `README.md` for the full project documentation and demo credentials.
