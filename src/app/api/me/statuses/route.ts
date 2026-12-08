import { listStatuses } from "@/lib/account-store";
import { getCurrentUser } from "@/lib/auth";

const headers = { "Cache-Control": "private, no-store" };

/** The logged-in user's movie statuses. */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json(
        { error: "You are logged out." },
        { status: 401, headers },
      );
    }
    return Response.json({ statuses: await listStatuses(user.id) }, { headers });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Reading statuses failed: ${reason}`);
    return Response.json(
      { error: "Statuses are unavailable." },
      { status: 503, headers },
    );
  }
}
