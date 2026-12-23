# Brand Mirror — Co-Branded Marketing Platform

> Manufacturers design marketing templates once, and their retailers get personalized versions with their own store logo, name and address.

**Live demo:** https://brandmirror.socialsolicitor.tech/

Brand Mirror is a SaaS platform where manufacturers create co-branded marketing templates (posters, social media creatives, etc.) and distribute them to their retailer network. Retailers open a template and get a version with their store details applied automatically, ready to download or share.

## Key features

- **Manufacturer dashboard** with analytics, company profile and logo upload.
- **Canvas template editor:** drag and resize elements, undo/redo, typography and live preview.
- **Template publishing** with visibility control for the retailer network.
- **Retailer management:** add, edit and organize retailers in the manufacturer network.
- **Retailer experience:** branded template preview with automatic logo and address replacement, download center, share and copy link, store profile and logo upload.
- **Business card scan / retailer onboarding** using OCR (Gemini, with an OCR fallback).
- **Leads, demo requests and exhibition leads** capture for the landing pages.
- **Notifications** for manufacturers and retailers.
- **Admin platform** for managing manufacturers and the platform.
- **Asset library** and upload management, with local storage and an S3-ready storage abstraction.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, TanStack Query, Zustand, Tailwind CSS, shadcn/ui, React Hook Form, Zod, Axios |
| Backend | Node.js, Express 5, TypeScript, mysql2, JWT, Multer, Sharp |
| Database | MySQL 8 |
| AI / OCR | Gemini API (optional), OCR fallback |
| Deployment | PM2, nginx / Apache SPA hosting |

## Project structure

```
frontend/   React SPA (landing pages, manufacturer, retailer and admin areas)
backend/    Express API, database schema and migrations, seed and import scripts
scripts/    Deploy helper
```

## Local setup

```bash
# 1. Create the database
#    CREATE DATABASE mirror;

# 2. Backend
cd backend
cp .env.example .env      # set DATABASE_URL and JWT secrets
npm install
npm run db:schema
npm run db:seed
npm run dev               # API on http://localhost:3001

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev               # app on http://localhost:5173
```

`npm run db:seed` creates bootstrap manufacturer, retailer and admin accounts using the passwords defined in `backend/src/db/seedData.ts`. Change them before using the app anywhere public.

More detail: [WEBSITE_SUMMARY.txt](WEBSITE_SUMMARY.txt)

## Author

Built by **Samkit Jain**.
