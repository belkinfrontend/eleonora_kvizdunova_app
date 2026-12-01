# Eleonora Kvizdunova

Tracks the movies mentioned at our team's movie quizzes.

Quizzes and movies are stored in MongoDB Atlas. Posters and movie search come from TMDB.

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
2. **Login.** `TEAM_PASSWORD` (16+ characters) and `SESSION_SECRET` (32+) must be
   random. Changing either logs everyone out.
3. **TMDB (optional).** `TMDB_ACCESS_TOKEN` is an API Read Access Token. Without it
   there are no posters and no search. TMDB allows non-commercial use with
   attribution (see the footer).

Then add the starting games. This never changes games that already exist:

```bash
npm run db:seed
```

**Vercel:** set all five variables, then deploy.

## Adding movies and quizzes

Log in at `/manage`, choose or create a game, add movies and select **Save**. The
site updates right away. Unsaved changes are kept in that browser only.

## Backups

`npm run db:backup` saves every game to `backups/`. Run it regularly: the free
cluster pauses after 30 days without connections, and may have no backups.
