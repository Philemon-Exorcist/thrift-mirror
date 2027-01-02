# Thrift Mirror

**Try it on. Hold it. Pay the seller.**

Thrift pieces usually exist only once. Buyers can't see how an item
looks on them, and sellers risk promising it to two people.

Thrift Mirror gives a seller one shop link to share on WhatsApp or
Instagram. Buyers try an item on with AI, then lock it for 30 minutes
while they pay. No app install and no buyer account.

## Features
- AI virtual try-on powered by Clothsy AI
- 30-minute hold that only one buyer can win
- Seller dashboard to add items, confirm payment or release a hold
- Installable PWA with an offline screen
- Mock mode for development without spending credits

## Stack
Next.js, TypeScript, Supabase

## Local setup

Run `npm install` and `cp .env.example .env.local` from the project root.
Fill in these values from your Supabase project in `.env.local`.

- `NEXT_PUBLIC_SUPABASE_URL` holds the project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` holds the public anon or publishable key.
- `SUPABASE_SERVICE_ROLE_KEY` holds the server-only service role key for API routes.

For a new project, run `supabase/schema.sql` in the Supabase SQL Editor to set up the tables, policies, and storage bucket. Start the app with `npm run dev` and open `/seller`. Restart the dev server after editing `.env.local`.

Built for HackTheFashion Global'26, Try-On Commerce track.

## Privacy
Buyer photos are forwarded to Clothsy AI and are not stored by this app. Buyer names and numbers are visible only to the shop owner. Adults only.
