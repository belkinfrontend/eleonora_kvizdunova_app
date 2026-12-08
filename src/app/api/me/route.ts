import { getCurrentUser, toPublicUser } from "@/lib/auth";

const headers = { "Cache-Control": "private, no-store" };

/** Who is logged in, for pages that are the same for everyone. */
export async function GET() {
  try {
    const user = await getCurrentUser();
    return Response.json({ user: user && toPublicUser(user) }, { headers });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Reading the session failed: ${reason}`);
    return Response.json(
      { error: "Accounts are unavailable." },
      { status: 503, headers },
    );
  }
}
