# Eleonora Kvizdunova

Tracks the movies mentioned at our team's movie quizzes.

Anyone can browse the quizzes. Visitors who sign up can mark movies as
watched, wanted or not interesting, and see their statistics at `/account`.

Quizzes, movies and accounts are stored in MongoDB Atlas. Posters and movie search come from TMDB.

## Commands

```bash
npm run dev      # dev server at http://localhost:3000
npm run lint     # ESLint
npx tsc --noEmit # TypeScript
npm test         # unit tests (Node's built-in runner)
npm run build    # production build
```

## Setup

Copy `.env.example` to `.env.local` and fill it in. The build needs the database.

1. **Database.** In MongoDB Atlas create a free (M0) cluster and a user with
   `readWrite` on the `eleonora_kvizdunova_app` database only. Vercel has no fixed
   IP addresses, so network access must be `0.0.0.0/0`; use a long random password.
   **There is one database: saving locally changes the live data.** The live home
   and game pages show such changes within a day, or after the next save on the site.
2. **Admins.** `ADMIN_USERNAMES` lists the usernames, comma-separated, that may
   edit games. Sign up with one of them; removing a name takes its rights away at once.
3. **TMDB (optional).** `TMDB_ACCESS_TOKEN` is an API Read Access Token. Without it
   there are no posters and no search. TMDB allows non-commercial use with
   attribution (see the footer).

**Vercel:** set all four variables, then deploy.

## Adding movies and quizzes

Log in with an admin account, open `/manage`, choose or create a game, add movies and select **Save**. The
site updates right away. Unsaved changes are kept in that browser only.

## Accounts

- Passwords are hashed with scrypt (Node's `node:crypto`); the database never
  holds a password itself. Sessions are random tokens in an `HttpOnly` cookie;
  the database stores only their SHA-256 hash. Changing a password logs out
  every other device.
- Avatars come from the DiceBear HTTP API (CC0 styles only) with a random seed,
  so usernames are never sent there.
- There is no limit on login attempts: this is a trial app, so ask people not
  to reuse passwords.

## Groups

- Admins create groups in `/manage` and can remove members there. Anyone
  logged in can join or leave a group at `/groups`; removed members can join
  again.
- Members see each other's names and avatars, which movies nobody in the
  group has watched, and, on game pages, who of their groups watched each
  movie. Guests and people outside a group see none of this.
- Stored in the `groups` and `memberships` collections. `npm run db:backup`
  saves games only.

## Backups

`npm run db:backup` saves every game to `backups/`. Run it regularly: the free
cluster pauses after 30 days without connections, and may have no backups.
