# CinemaQuiz Tracker

Tracks the movies mentioned at our team's movie quizzes.

The app is read-only. Quizzes and movies are local JSON files; posters come from TMDB.

## Commands

```bash
npm run dev      # dev server at http://localhost:3000
npm run lint     # ESLint
npx tsc --noEmit # TypeScript
npm run build    # production build
```

## Posters (optional)

1. Copy `.env.example` to `.env.local`.
2. Set `TMDB_ACCESS_TOKEN` to your TMDB API Read Access Token.

Each movie is matched by its `tmdbId`. Posters are looked up on the server and
refreshed daily. Without a token, or if a lookup fails, the placeholder is shown.

TMDB allows non-commercial use with attribution (see the footer).

## Adding a quiz

1. Create `src/data/games/<id>.json` with the shape of `Game` in `src/types/index.ts`.
2. Import it and add it to the list in `src/lib/games.ts`.
