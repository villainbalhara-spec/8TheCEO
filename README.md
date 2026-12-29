# 8TheCEO Workspace — Rebuild Source

This is a fresh Next.js frontend for the existing 8TheCEO Supabase backend. It is deliberately separate from the live Vercel production site.

## What is implemented in this source

- Supabase email/password sign-in and account creation.
- Authenticated CEO chat through the existing `ceo-execute` Edge Function.
- Founder-provided OpenAI / Anthropic API key for interactive requests.
- Encrypted provider-key saving through `ceo_save_provider_key` for background jobs.
- Background task scheduling through `ceo_schedule_job`.
- Task queue display and cancellation through `ceo_cancel_job`.
- Founder memory and activity feed reads under the signed-in user's RLS context.
- Responsive workspace shell and eight internal specialist department cards.

## Honest limitations

The current backend chat endpoint is model-backed, not yet a tool-calling autonomous agent. Browser, terminal, file-system, social, advertising, payment and email actions are not connected in this build. Network, Ideas, Goals, Library, Spaces and Connectors are visible in navigation but are explicitly marked as not implemented. No external action is represented as completed.

## Setup

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the project's publishable key. Do not use a service-role key in the browser.
4. Run `npm install` and `npm run dev`.
5. Open `http://localhost:3000`.

## Deploy

Deploy as a Vercel **preview** first. Do not set a production alias until authentication, chat, background task scheduling, RLS isolation and mobile layout have been verified. The source package does not contain any secret keys.
