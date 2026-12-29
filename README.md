# Hussain Ahmed — Portfolio Website

A full-stack portfolio built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. Features an interactive scroll-driven hero canvas, a rotary skills console, an X-Ray diagnostic FAQ, a thermal CV printer that displays your uploaded PDF directly, a filterable projects page, a contact form, and a private `/admin` dashboard backed by a local JSON database.

---

## Pages & Routes

| Route | Purpose |
| --- | --- |
| `/` | Home page — full-screen scroll-driven hero (`frame_001.webp`–`frame_030.webp`), featured projects, rotary skills console, View CV CTA, Our Designs services list, Start a Project cards, X-Ray FAQ, and footer |
| `/portfolio` | Clean `PROJECTS` listing page with search, category filter, pagination, and hover video previews |
| `/about` | Interactive Thermal Dossier printer (`SYS-04`) that displays and downloads the exact PDF uploaded from `/admin` |
| `/contact` | Client inquiry form connected to `POST /api/contact` (messages saved in the Admin inbox) |
| `/admin` | Private single-admin login & dashboard (manage projects, categories, homepage featured toggles, website copy, CV PDF upload, and contact messages) |

## API Routes

- `GET /api/portfolio` — Public projects, categories, and site settings (`Cache-Control: no-store`)
- `POST /api/contact` — Validated, rate-limited contact message submission
- `GET / POST /api/admin/auth` — Admin status check, login, and logout (signup disabled)
- `GET / POST /api/admin/projects` — Protected CRUD for projects and image/video uploads
- `GET / POST /api/admin/content` — Protected categories and website settings updates
- `POST /api/admin/cv` — Protected PDF upload & replacement for About page printer + download
- `GET / POST /api/admin/messages` — Protected inbox status updates & deletions

---

## Tech Stack

- **Framework:** Next.js 16.5.3 (Turbopack) + React 19.3.1
- **Styling:** Tailwind CSS v4 + custom obsidian & warm gold theme (dark default, light mode toggle)
- **Data Storage:** Atomic JSON store in `data/db/` (`projects.json`, `content.json`, `messages.json`, `admin.json`)
- **Media Storage:** `public/uploads/` (project images/videos) and `public/cv/` (uploaded CV PDF)
- **Audio:** Subtle, single-voice, cooldown-gated Web Audio mechanical clicks (no music, protected by a dynamics compressor limiter)

---

## Running Locally

```bash
# Install dependencies
npm install

# Development mode (hot reload; pages compile lazily on first visit)
npm run dev

# Fast production preview (builds once — zero "Compiling..." delay between pages)
npm run serve

# Or separately
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000).

> **Note:** On Windows, running `npm run dev` on an external/slower drive can trigger Next.js's slow-filesystem notice. Use `npm run serve` for instant page transitions.

---

## Environment Variables

Create a single `.env` file inside `portfolios/` (copy from `.env.example` — do not keep a duplicate `.env.local` with placeholders, because Next.js gives `.env.local` priority over `.env`):

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/portfolio?retryWrites=true&w=majority
SESSION_SECRET=
```

- **`MONGODB_URI`** — Your full MongoDB Atlas connection string including username, password, and database name (URL-encode special characters like `@`, `#`, `$` in your password). The app automatically reads the database name from the URI path (default: `portfolio`).
- **`MONGODB_DB`** — Optional; only needed if your `MONGODB_URI` does not include a database name.
- **`SESSION_SECRET`** — Random secret (at least 16 characters) used to sign admin session tokens. Recommended in production so sessions stay valid across server restarts.
- **`ADMIN_USERNAME` / `ADMIN_PASSWORD`** — Optional override for the salted `scrypt`-hashed credentials stored in `data/db/admin.json`. If unset, the server authenticates against `data/db/admin.json`.

---

## Admin Panel Workflow

1. Navigate to `/admin` and sign in with the admin credentials (no public signup exists).
2. **Projects:** Add/edit/delete projects with cover images (JPG/PNG/WebP/GIF) or demo videos (MP4/WebM), tags, live URLs, category, and the **Show on Home** toggle.
3. **Categories:** Create, rename, or remove categories used in `/portfolio` filters.
4. **Settings & CV:** Update homepage title/description, portfolio intro, featured project selection, and upload a new CV PDF (max 10 MB). Uploading a PDF immediately updates both the About page printer preview and the **Download PDF** button.
5. **Messages:** Read, filter, mark as read/replied, or delete incoming contact submissions.

---

## Security Features

- Single-admin login only (public signup disabled at both UI and API layers)
- Passwords hashed with salted `crypto.scryptSync` and checked with `crypto.timingSafeEqual`
- Signed HMAC-SHA256 bearer tokens kept strictly in React memory (never persisted in `localStorage`/`sessionStorage`)
- Rate limiting with automatic expired-bucket cleanup on `/api/admin/auth` and `/api/contact`
- Magic-byte signature validation for uploaded PDFs, images (JPG/PNG/WebP/GIF), and videos (MP4/WebM)
- Strict path confinement (`path.resolve` + trailing `path.sep` check) for file cleanup and uploads
- HTTP security headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`)
- Control-character sanitization and max storage cap (500 messages) on contact submissions

---

## Folder Structure

```text
portfolios/
├── app/
│   ├── page.tsx                 # Home page
│   ├── portfolio/page.tsx       # Projects listing (no hero banner)
│   ├── about/page.tsx           # Thermal Dossier PDF printer CV page
│   ├── contact/page.tsx         # Contact form page
│   ├── admin/page.tsx           # Admin login & workspace
│   ├── api/                     # Public & protected API route handlers
│   ├── globals.css              # Design tokens & responsive styles
│   └── layout.tsx               # Root layout, fonts, theme init
├── components/                  # Modular UI components
├── data/
│   ├── portfolio.ts             # Defaults, services, pricing, skills, FAQ
│   └── db/                      # JSON database files
├── lib/
│   ├── audio.ts                 # Single-voice limiter-protected UI clicks
│   ├── auth.ts                  # Scrypt hashing, HMAC sessions, rate limits
│   ├── db.ts                    # Atomic JSON read/write & safe path helpers
│   ├── scroll.ts                # Smooth scroll utility
│   └── types.ts                 # Shared TypeScript types
├── public/
│   ├── assets_webp/             # Hero sequence frames (001–030)
│   ├── cv/                      # Active CV PDF
│   ├── images/                  # Admin login visual
│   └── uploads/                 # Project cover images & demo videos
├── next.config.ts               # Security headers & dev caching config
└── package.json
```

---

## Deployment (Vercel + MongoDB Atlas)

This app supports **direct deployment to Vercel** with full persistent `/admin` and `/contact` functionality using **only MongoDB Atlas** (projects, categories, settings, contact messages, admin account, and GridFS-stored images/videos/CV PDFs served via `/api/media/[id]`).

1. Push the project to GitHub and import it in Vercel.
2. Set **Root Directory** to `portfolios`.
3. Add these **Environment Variables** in Vercel Project Settings:
   - `MONGODB_URI` — Your full MongoDB Atlas connection string including username, password, and database name (e.g. `mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/portfolio?retryWrites=true&w=majority`)
   - `SESSION_SECRET` — A random secret string (16+ characters)
   - *(Optional)* `MONGODB_DB` — Only needed if your URI has no database name at the end
4. Deploy — on the first request, empty MongoDB collections are automatically seeded from `data/db/` (including your existing projects, settings, and salted admin password hash).

> **Upload size note:** Vercel serverless API routes have a ~4.5 MB request body limit. Keep direct image/PDF uploads under ~4 MB when hosted on Vercel (larger video demos can be uploaded when self-hosted on a persistent Node.js server via `npm run build && npm start`).
>
> **Local mode:** Leaving `MONGODB_URI` empty (or with placeholder text) automatically falls back to the local JSON files inside `data/db/` and `public/uploads/` + `public/cv/`.
