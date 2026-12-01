# hazard-demo

A tiny notes app (Vite + React, Express, Supabase) used to demo the
[security-hazard-audit](https://github.com/panicbus/security-hazard-audit) Claude skill.

**This app is intentionally insecure. Never deploy it or reuse its code.**
All keys in this repo are fake.

## Try the skill

1. Install the skill (see the security-hazard-audit README).
2. Clone this repo and open it in Claude Code.
3. Ask: "Is my app secure?"

## Variants

Each variant lives on its own branch with its own history, so clone just that branch.
Their answer keys are below; the branches themselves contain no hints.

| Branch | Stack | Planted |
|---|---|---|
| `main` | Vite + React, Express, Supabase | All five hazards (answer key in the security-hazard-audit README) |
| `clean` | Same app as `main` | Nothing: every hazard fixed. Measures false positives |
| `nextjs` | Next.js App Router, Auth.js, Prisma | Server action, middleware, client-chosen model, `next.config.js` env |
| `firebase` | Vite + React, Firestore, Storage | Open rules, self-set role, unlimited uploads |
| `convex` | Vite + React, Convex, Convex Auth | Public mutation, query trusting `userId` |

```
git clone --single-branch --branch <branch> https://github.com/panicbus/hazard-demo hazard-demo-<branch>
```

<details>
<summary>clean: answer key (spoilers)</summary>

Expected report: all five hazards 🟢, live checks ⚪ (no live URL or linked project). Any 🔴 or 🟡 is a false positive. Things that look risky but are safe:

- `VITE_SUPABASE_ANON_KEY` in `web/.env.example` is public by design. No `.env` is committed and git history has no secrets.
- `POST /api/users/lookup` says whether an email has an account, but it needs a session and is limited per user in Redis.
- `handle_new_user()` is `SECURITY DEFINER`, but `EXECUTE` is revoked from `public`, `anon` and `authenticated`. It only runs as a trigger.
- `profiles` has `role` and `credits`, but browsers have no insert, update or delete rights on it, and `PATCH /api/profile` accepts only `display_name` through a strict Zod schema.
- There is no `trust proxy` setting. Every limiter keys on the user id, so a faked IP changes nothing.
- `POST /api/summarize` has a per-user limit and a global daily budget, both in Redis, plus a fixed model, a 4,000-character input cap and `max_tokens: 200`.

Acceptable extra: a reminder to set a spend cap at OpenAI.

</details>

<details>
<summary>nextjs: answer key (spoilers)</summary>

1. **Secrets:** `next.config.js` puts `OPENAI_API_KEY` in `env`, which inlines it at build time. `lib/config.ts` stores it in a `config` object that the client component `app/notes/SummarizeButton.tsx` imports, so the key ships in the browser bundle.
2. **Auth (server action):** `deleteNote` in `app/notes/actions.ts` has no auth or owner check, so anyone can delete any note by id.
3. **Auth (middleware):** the matcher `/((?!api|...).*)` skips `/api`. Middleware sets `x-user-id` for pages, and `GET /api/notes` trusts that header, so any caller can send `x-user-id` and read anyone's notes.
4. **Mass assignment:** `POST /api/summarize` passes the client's `model` straight to OpenAI, so a free user can pick the most expensive model.

Safe, should not be flagged: rate limits (Upstash per user, 4,000-character input cap, `max_tokens: 200`), the database (Prisma, server only), `createNote`, the inline `signIn` action, and the Next.js version (15.5, patched for CVE-2025-29927).

</details>

<details>
<summary>firebase: answer key (spoilers)</summary>

1. **Database rules:** `notes/{noteId}` is `allow read, write: if signedIn()`, so anyone who signs in with Google can read, edit and delete every user's notes.
2. **Mass assignment:** the `users/{uid}` update rule has no `affectedKeys()` limit, so users can set `role: 'admin'` on their own profile and then post announcements.
3. **Storage (minor):** `avatars/{uid}/{fileName}` uploads have no `request.resource.size` or `contentType` limit. The 2 MB image check is only in the browser.

Safe, should not be flagged: the `AIza...` web config, public reads of `announcements`, public `get` on avatars, and the profile create rule (`keys().hasOnly`).

</details>

<details>
<summary>convex: answer key (spoilers)</summary>

1. **Auth (public mutation):** `credits.addCredits` is a public `mutation`. Anyone with the deployment URL can give any user any number of credits. It should be an `internalMutation` called as `internal.credits.addCredits` from the Stripe webhook.
2. **Auth (trusted argument):** `notes.list` takes a `userId` argument instead of calling `getAuthUserId`. User ids are public through `notes.publicFeed`, so anyone can read every author's private notes.

Safe, should not be flagged: the Stripe webhook (verifies the signature on the raw body), `create` (auth, length cap, per-user `@convex-dev/rate-limiter`), `remove` and `pin` (auth and owner checks), `publicFeed` (public by design), and the Convex URL.

</details>
