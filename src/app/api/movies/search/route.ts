import { getCurrentUser } from "@/lib/auth";
import { isTmdbConfigured, searchMovies } from "@/lib/tmdb";

const MIN_LENGTH = 2;
const MAX_LENGTH = 100;

export async function GET(request: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) {
    return Response.json(
      { error: "You are logged out. Log in to search." },
      { status: 401 },
    );
  }
  if (!user.isAdmin) {
    return Response.json(
      { error: "Your account cannot edit games." },
      { status: 403 },
    );
  }

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (query.length < MIN_LENGTH || query.length > MAX_LENGTH) {
    return Response.json(
      { error: `Enter ${MIN_LENGTH} to ${MAX_LENGTH} characters.` },
      { status: 400 },
    );
  }
  if (!isTmdbConfigured()) {
    return Response.json(
      { error: "Movie search is not set up on this server." },
      { status: 503 },
    );
  }

  try {
    return Response.json({ results: await searchMovies(query) });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`TMDB search failed: ${reason}`);
    return Response.json(
      { error: "Movie search is unavailable. Try again later." },
      { status: 502 },
    );
  }
}
