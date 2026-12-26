# Thrift Mirror
Try on a one-of-one thrift piece, then hold it for 30 minutes while you pay. Built for HackTheFashion Global'26 (Try-On Commerce) with the Clothsy AI try-on API.

## Run
1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Under Authentication > URL configuration, add `<your-url>/seller` as a redirect URL.
3. `cp .env.example .env.local` and fill it in.
4. `npm install && npm run dev`, then open `/seller`.

`TRYON_MODE=mock` spends no credits. Set it to `live` to call Clothsy. `MAX_LIVE_TRYONS` caps live spend.

## Privacy
Buyer photos are forwarded to Clothsy AI and are not stored by this app. Buyer names and numbers are visible only to the shop owner. Adults only.
