# My Student Desk

A personal student portal built with React, Vite, and Supabase. It is an independent student project, not an official university service.

## Current features

- Email and password account creation and sign-in
- Private profile with name, programme, study year, and optional phone
- Private course notes with editing and deletion
- Assignment deadlines with completion tracking
- A personal study planner with completion tracking
- A private revision library for uploading, previewing, editing, and deleting photos and videos
- Row-level security so each user can access only their own records
- Responsive layout for phone and desktop

The portal does not ask for student ID numbers, national ID numbers, or dates of birth. Supabase Auth manages account passwords.

## Set up the database

1. Create a Supabase project for this portal. Keep it separate from Karatina Loop.
2. For a fresh project, run `schema.sql` in the SQL Editor. For existing projects, run `study-tools-migration.sql`, then `revision-media-migration.sql` to add private revision uploads.
3. In **Project Settings → API**, use the Project URL and publishable key. Never use a secret or service-role key in the website.
4. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
5. In **Authentication → URL Configuration**, set the site URL to `https://my-student-desk.pages.dev`. The local development redirect `http://localhost:5173/**` can also be added.

## Run locally

Install dependencies with `npm install`, then run `npm run dev` and open the local URL Vite prints. Cloudflare Pages builds the public site from the GitHub `main` branch with `npm run build` and output directory `dist`.

Do not commit `.env.local`. The browser publishable key is intended for client use; row-level security protects the private records.

Revision uploads use a private Storage bucket, permit supported photo/video formats up to 50 MB each, and use owner-scoped Storage and database policies. Preview links expire after one hour.
