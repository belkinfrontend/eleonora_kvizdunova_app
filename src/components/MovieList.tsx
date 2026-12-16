import { FilterableMovieList } from "@/components/FilterableMovieList";
import { MovieCard } from "@/components/MovieCard";
import { getGames } from "@/lib/games";
import { countAskedByMovie, getMovieKey } from "@/lib/movie-status";
import type { Movie } from "@/types";

export async function MovieList({ movies }: { movies: Movie[] }) {
  if (movies.length === 0) {
    return <p className="text-muted">No movies have been added yet.</p>;
  }

  // Oldest first; movies from the same year keep their order.
  const sorted = movies.toSorted(byYear);
  const asked = countAskedByMovie(await getGames());
  return (
    <FilterableMovieList
      movieKeys={sorted.map(getMovieKey)}
      cards={sorted.map((movie) => (
        <MovieCard
          key={movie.id}
          movie={movie}
          asked={asked[getMovieKey(movie)] ?? 1}
        />
      ))}
    />
  );
}

function byYear(a: Movie, b: Movie): number {
  return a.releaseYear - b.releaseYear;
}
