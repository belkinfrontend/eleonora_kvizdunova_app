import { getCurrentUser } from "@/lib/auth";
import { getCircle } from "@/lib/circle";
import { getGames } from "@/lib/games";

const headers = { "Cache-Control": "private, no-store" };

/** The user's groups and who in them watched which movie. */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json(
        { error: "You are logged out." },
        { status: 401, headers },
      );
    }
    const circle = await getCircle(user, await getGames());
    return Response.json({ circle }, { headers });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Reading groups failed: ${reason}`);
    return Response.json(
      { error: "Groups are unavailable." },
      { status: 503, headers },
    );
  }
}
