# My Student Desk

A private student profile portal built with React, Vite, and Supabase. It is an independent student project, not an official university service.

## Current first version

- Email and password account creation and sign-in
- Private profile with name, programme, study year, and optional phone
- Users can view and update only their own profile, enforced by database row-level security
- Mobile-friendly layout

The portal deliberately does not ask for student ID numbers, national ID numbers, dates of birth, or passwords beyond the sign-in password managed by Supabase Auth.

## Set up the database

1. Create a new Supabase project for this portal. Keep it separate from Karatina Loop.
2. In the new project, open **SQL Editor** and run `schema.sql`.
3. In **Project Settings → API**, copy the Project URL and the **publishable key**. Never use a secret or service-role key in this website.
4. Copy `.env.example` to `.env.local` and add the values:

   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

5. In Supabase **Authentication → URL Configuration**, set the site URL to the deployed site URL later. Add `http://localhost:5173/**` to allowed redirect URLs while developing.

## Run locally

Install dependencies with `npm install`, then run `npm run dev` and open the local URL Vite prints. To publish, push this folder to its own GitHub repository and connect that repository to Cloudflare Pages. Set the two `VITE_SUPABASE_*` variables in the Cloudflare Pages build settings.

Do not commit `.env.local`. The publishable key is intended for browser use; database row-level security protects profile rows.
