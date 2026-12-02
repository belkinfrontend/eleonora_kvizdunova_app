import { MovieCard } from "@/components/MovieCard";
import type { Movie } from "@/types";

export function MovieList({ movies }: { movies: Movie[] }) {
  if (movies.length === 0) {
    return <p className="text-muted">No movies have been added yet.</p>;
  }

  return (
    <ul
      role="list"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4"
    >
      {/* Oldest first; movies from the same year keep their order. */}
      {movies.toSorted(byYear).map((movie) => (
        <li key={movie.id}>
          <MovieCard movie={movie} />
        </li>
      ))}
    </ul>
  );
}

function byYear(a: Movie, b: Movie): number {
  return a.releaseYear - b.releaseYear;
}
