import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { MovieTitle } from "@/components/MovieTitle";
import { ImdbRating } from "@/components/ImdbRating";
import { BookingButton } from "@/components/groups/BookingButton";
import { JoinButton } from "@/components/groups/JoinButton";
import { panel } from "@/components/manage/styles";
import { listWatchedBy } from "@/lib/account-store";
import { getCurrentUser } from "@/lib/auth";
import { describeMembers } from "@/lib/circle";
import { findGroup, listBookings, listMemberships } from "@/lib/group-store";
import { bookersByMovie, findUnwatchedByAll, isGroupId } from "@/lib/groups";
import { getImdbInfo, type ImdbInfo } from "@/lib/imdb";
import { getMovieKey } from "@/lib/movie-status";
import { getGames } from "@/lib/games";
import { publicPage } from "@/lib/metadata";
import { formatMovieCount } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import { getTitlesById } from "@/lib/tmdb";

export async function generateMetadata({
  params,
}: PageProps<"/groups/[groupId]">): Promise<Metadata> {
  const { groupId } = await params;
  const group = isGroupId(groupId) ? await findGroup(groupId) : null;
  if (!group) {
    return { title: "Page not found" };
  }
  // Only what anyone can see on the page: never members or what they watched.
  return publicPage({
    title: group.name,
    description:
      group.description ||
      `A group on ${SITE_NAME}: find quiz movies nobody in it has watched yet.`,
    path: `/groups/${group._id}`,
  });
}

export default async function GroupPage({
  params,
}: PageProps<"/groups/[groupId]">) {
  const { groupId } = await params;
  const group = isGroupId(groupId) ? await findGroup(groupId) : null;
  if (!group) {
    notFound();
  }
  const [user, memberships] = await Promise.all([
    getCurrentUser(),
    listMemberships([group._id]),
  ]);
  const memberIds = memberships.map((membership) => membership.userId);
  const isMember =
    user !== null && memberIds.some((id) => id.equals(user.id));

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol role="list" className="flex flex-wrap items-center gap-x-2">
          <li>
            <Link
              href="/groups"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Groups
            </Link>
          </li>
          <li className="flex items-center gap-x-2 text-muted">
            <span aria-hidden="true">/</span>
            <span aria-current="page">{group.name}</span>
          </li>
        </ol>
      </nav>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight wrap-break-word sm:text-4xl">
            {group.name}
          </h1>
          {group.description ? (
            <p className="mt-2 max-w-prose wrap-break-word">{group.description}</p>
          ) : null}
          <p className="mt-1 text-muted">
            {memberIds.length} {memberIds.length === 1 ? "member" : "members"}
          </p>
        </div>
        {user ? (
          <JoinButton groupId={group._id} groupName={group.name} joined={isMember} />
        ) : (
          <p>
            <Link
              href={`/login?${new URLSearchParams({ next: `/groups/${group._id}` })}`}
              className="underline underline-offset-4"
            >
              Log in to join
            </Link>
          </p>
        )}
      </div>

      {isMember ? (
        <MemberView groupId={group._id} groupMemberIds={memberIds} me={user.id} />
      ) : (
        <p className="mt-8 max-w-prose text-muted">
          Join the group to see its members and the movies none of them has
          watched.
        </p>
      )}
    </>
  );
}

async function MemberView({
  groupId,
  groupMemberIds,
  me,
}: {
  groupId: string;
  groupMemberIds: Parameters<typeof listWatchedBy>[0];
  me: Parameters<typeof describeMembers>[1];
}) {
  const [{ people, labelOf }, games, watched, bookings] = await Promise.all([
    describeMembers(groupMemberIds, me),
    getGames(),
    listWatchedBy(groupMemberIds),
    listBookings(groupId),
  ]);
  const watchedKeys = new Set(watched.map((status) => status.movieKey));
  const unwatched = findUnwatchedByAll(games, watchedKeys);
  const bookers = bookersByMovie(
    bookings.flatMap(({ userId, movieKey }) => {
      const personId = labelOf(userId);
      return personId ? [{ personId, movieKey }] : [];
    }),
    people,
    watchedKeys,
  );
  const you = Object.values(people).find((person) => person.isYou);
  const titles = await getTitlesById(
    unwatched.flatMap((game) => game.movies.flatMap((movie) => movie.tmdbId ?? [])),
  );
  const imdbEntries = await Promise.all(
    unwatched.flatMap((game) =>
      game.movies.map(async (movie) => [movie.id, await getImdbInfo(movie.tmdbId)] as const),
    ),
  );
  const imdbById = new Map<string, ImdbInfo | null>(imdbEntries);
  const total = unwatched.reduce((sum, game) => sum + game.movies.length, 0);
  const members = Object.values(people).toSorted(
    (a, b) => Number(b.isYou) - Number(a.isYou),
  );

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_2fr]">
      <section aria-labelledby="members-heading" className={panel}>
        <h2 id="members-heading" className="text-2xl font-semibold">
          Members
        </h2>
        <ul role="list" className="mt-3 space-y-2">
          {members.map((person) => (
            <li key={person.id} className="flex items-center gap-3">
              <Avatar src={person.avatarUrl} size={32} />
              <span className="min-w-0 wrap-break-word">
                {person.displayName}
                {person.isYou ? <span className="text-muted"> (you)</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="unwatched-heading" className={panel}>
        <h2 id="unwatched-heading" className="text-2xl font-semibold">
          Nobody here has watched
        </h2>
        <p className="mt-1 text-muted">
          {total === 0
            ? "Every movie from the quizzes has been watched by someone here."
            : `${formatMovieCount(total)} from the quizzes.`}
        </p>
        {unwatched.map((game) => (
          <div key={game.id} className="mt-6">
            <h3 className="text-xl font-semibold">
              <Link
                href={`/games/${game.id}`}
                className="underline underline-offset-4"
              >
                {game.title}
              </Link>
            </h3>
            <ul role="list" className="mt-2 divide-y divide-line">
              {game.movies.map((movie) => {
                const movieTitles =
                  movie.tmdbId === null ? null : (titles[movie.tmdbId] ?? null);
                const movieKey = getMovieKey(movie);
                return (
                  <li key={movie.id} className="py-3">
                    <div className="flex items-baseline justify-between gap-4">
                      <MovieTitle
                        titles={movieTitles}
                        fallback={movie.title}
                        headingLevel="h4"
                      />
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-sm text-muted">
                          {movie.releaseYear}
                        </span>
                        <ImdbRating
                          info={imdbById.get(movie.id) ?? null}
                          movieTitle={movieTitles?.title ?? movie.title}
                        />
                      </span>
                    </div>
                    {you ? (
                      <BookingButton
                        groupId={groupId}
                        movieKey={movieKey}
                        movieTitle={movieTitles?.title ?? movie.title}
                        bookers={bookers[movieKey] ?? []}
                        you={you}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
