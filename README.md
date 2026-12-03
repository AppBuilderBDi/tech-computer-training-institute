# Certificate Management System

Official certificate application, document verification, issuance, QR authentication, and online verification platform for:

- **Bangla:** টেক কম্পিউটার ট্রেনিং ইনস্টিটিউট
- **English:** TECH COMPUTER TRAINING INSTITUTE

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router
- **Backend & Database:** Supabase PostgreSQL, Supabase Auth, Supabase Private Storage
- **Credentials & Export:** `qrcode` (non-sequential token URLs), `jspdf` + `html-to-image` (A4 Landscape 297mm × 210mm PDFs)
- **Hosting:** Cloudflare Pages (`dist/` output with `public/_redirects` SPA routing)

---

## 1. Local Installation

```bash
npm install
cp .env.example .env
```

Edit `.env` and add your Supabase project values:

```env
VITE_SUPABASE_URL="https://your-project-id.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-or-publishable-key"
```

Run the development server:

```bash
npm run dev
```

---

## 2. Supabase Project Setup

1. Create a new project in [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / public (or publishable) key** → `VITE_SUPABASE_ANON_KEY`
3. Never place `service_role` keys in `.env` or any frontend code.

---

## 3. SQL Migrations

Open **SQL Editor** in your Supabase Dashboard and execute the migration files inside `supabase/migrations/` in exact numeric order:

1. `supabase/migrations/001_initial_schema.sql` — Creates all 9 tables (`profiles`, `user_roles`, `students`, `courses`, `applications`, `documents`, `certificates`, `audit_logs`, `institute_settings`) with UUID primary keys, foreign keys, indexes, and `updated_at` triggers.
2. `supabase/migrations/002_rls_and_security.sql` — Enables Row Level Security on every table, creates `is_admin()` / `is_super_admin()`, configures automatic `student` role provisioning on signup, and installs `verify_certificate_public(p_query TEXT)` for privacy-safe public verification.
3. `supabase/migrations/003_storage_buckets.sql` — Provisions the private `student-documents` bucket (5 MB limit, JPG/PNG/WEBP/PDF) and `institute-assets` bucket with strict storage RLS policies.
4. `supabase/migrations/004_seed_initial_data.sql` — Seeds official institute branding (`টেক কম্পিউটার ট্রেনিং ইনস্টিটিউট` / `TECH COMPUTER TRAINING INSTITUTE`) and default courses (contains zero personal student data).
5. `supabase/migrations/005_update_institute_name.sql` — Ensures existing installations also reflect the updated official institute name.

---

## 4. Storage Buckets Verification

After running `003_storage_buckets.sql`, verify in **Supabase → Storage**:

- `student-documents` exists and is marked **Private** (Public = `false`). Only the student owner and verified admins can access files via short-lived signed URLs (`createSignedUrl`).
- `institute-assets` exists for official logo, seal, authorized signature, and admin-approved public certificate portraits (`public-portraits/`). Only verified admins can upload or modify objects in `institute-assets`.

---

## 5. Admin Account Setup (Important Security Step)

Public admin registration is intentionally disabled. Every self-registered account is assigned the `'student'` role automatically by the database trigger.

To promote an authorized administrator:

1. Register a normal account via `/register` (or create the user in **Supabase → Authentication → Users**).
2. Copy the user's UUID or email.
3. Run the following SQL in **Supabase → SQL Editor**:

```sql
UPDATE public.user_roles
SET role = 'super_admin'
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'admin@techcomputer.edu.bd'
);
```

4. Sign in at `/login` and navigate to `/admin`.

---

## 6. GitHub & Cloudflare Pages Deployment

1. Push this repository to GitHub (`.gitignore` excludes `.env` and `node_modules`).
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select your repository.
3. Configure build settings:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Under **Settings → Environment variables** (Production and Preview), add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. `public/_redirects` includes `/* /index.html 200` so direct QR verification URLs such as `https://yourdomain.pages.dev/verify/<token>` load cleanly without 404 errors.
6. In **Supabase → Authentication → URL Configuration**, add your Cloudflare Pages URL (e.g. `https://yourdomain.pages.dev`) to **Site URL** and **Redirect URLs**.

---

## 7. Security Guarantees

- Strict RLS enabled on all 9 tables.
- Students can only read and insert their own applications, documents, and certificates.
- Public verification runs exclusively through `verify_certificate_public(p_query)`, which returns only approved public credential fields and **never** exposes NID numbers, NID images, addresses, or phone numbers.
- QR codes encode only the public verification URL (`/verify/<opaque-token>`) with zero embedded PII.
- All admin actions are written to append-only `audit_logs`.

---

## Troubleshooting

- **Missing configuration banner:** Confirm `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env` (local) or Cloudflare Pages Environment Variables, then rebuild (`npm run build`).
- **404 on `/verify/<token>` after deployment:** Verify `public/_redirects` is copied into `dist/_redirects` during `npm run build`.
- **Signed document preview fails:** Confirm `003_storage_buckets.sql` ran cleanly and your account has `admin` or `super_admin` in `public.user_roles`.
- **PDF image CORS issue:** Ensure your Supabase project URL is valid and `institute-assets` bucket policies allow public `SELECT`.
