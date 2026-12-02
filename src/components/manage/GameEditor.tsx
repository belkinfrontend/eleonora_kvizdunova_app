"use client";

import {
  useEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { EditableMovieList } from "@/components/manage/EditableMovieList";
import { GameSelect } from "@/components/manage/GameSelect";
import { MovieSearch } from "@/components/manage/MovieSearch";
import { NewGameForm } from "@/components/manage/NewGameForm";
import { SavePanel } from "@/components/manage/SavePanel";
import {
  isStorageAvailable,
  loadDrafts,
  saveDrafts,
} from "@/lib/draft-storage";
import {
  createEditorState,
  editorReducer,
  findMovie,
  getAllGames,
  getSelectedGame,
  hasChanges,
  hasConflict,
} from "@/lib/game-draft";
import type { Game, Movie, MovieSearchResult, MovieTitles } from "@/types";

interface GameEditorProps {
  published: Game[];
  /** Russian titles from TMDB, keyed by TMDB ID. */
  titles: Record<number, MovieTitles>;
}

const subscribeToNothing = () => () => {};

/** Drafts exist only in the browser, so the editor is not server-rendered. */
export function GameEditor(props: GameEditorProps) {
  const isBrowser = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  return isBrowser ? <Editor {...props} /> : null;
}

function Editor({ published, titles: initialTitles }: GameEditorProps) {
  const [state, dispatch] = useReducer(editorReducer, published, (games) =>
    createEditorState(games, loadDrafts()),
  );
  const [canStore] = useState(isStorageAvailable);
  const [message, setMessage] = useState("");
  const [titles, setTitles] = useState(initialTitles);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    saveDrafts(state.drafts);
  }, [state.drafts]);

  const game = getSelectedGame(state);

  function focusHeading() {
    headingRef.current?.focus();
  }

  function getTitles(movie: Movie): MovieTitles | null {
    return movie.tmdbId === null ? null : (titles[movie.tmdbId] ?? null);
  }

  function addMovie(result: MovieSearchResult) {
    const { title, originalTitle, originalLanguage } = result;
    setTitles((current) => ({
      ...current,
      [result.tmdbId]: { title, originalTitle, originalLanguage },
    }));
    dispatch({ type: "addMovie", result });
    setMessage(`Added ${result.title} (${result.releaseYear}).`);
  }

  function removeMovie(movie: Movie) {
    dispatch({ type: "removeMovie", movieId: movie.id });
    const title = getTitles(movie)?.title ?? movie.title;
    setMessage(`Removed ${title} (${movie.releaseYear}).`);
  }

  function createGame(title: string, date: string) {
    dispatch({ type: "createGame", title, date });
    setMessage(`Created ${title.trim()}.`);
    focusHeading();
  }

  return (
    <div className="mt-8 space-y-8">
      <p role="status" className="sr-only">
        {message}
      </p>
      {canStore ? null : (
        <p className="border-l-4 border-accent pl-4">
          This browser is blocking storage. Save before you leave this page, or
          your changes will be lost.
        </p>
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2 sm:gap-6">
        <GameSelect
          games={getAllGames(state).map(({ id, title, date }) => ({
            id,
            title,
            date,
            changed: hasChanges(state, id),
          }))}
          selectedGameId={state.selectedGameId}
          onSelect={(gameId) => dispatch({ type: "selectGame", gameId })}
        />
        <NewGameForm onCreate={createGame} />
      </div>
      {game ? (
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <EditableMovieList
              game={game}
              headingRef={headingRef}
              getTitles={getTitles}
              onRemove={(movie) => {
                removeMovie(movie);
                focusHeading();
              }}
            />
            <SavePanel
              // A new game must not inherit another game's save result.
              key={game.id}
              game={game}
              changed={hasChanges(state, game.id)}
              conflict={hasConflict(state, game.id)}
              onSaved={(submitted, saved) => {
                dispatch({ type: "gameSaved", submitted, saved });
                setMessage(`Saved ${saved.title}.`);
              }}
              onConflict={(current) =>
                dispatch({ type: "publishedChanged", game: current })
              }
              onExport={(fileName) => setMessage(`Exported ${fileName}.`)}
              onDiscard={() => {
                dispatch({ type: "discardChanges" });
                setMessage(`Discarded changes to ${game.title}.`);
                focusHeading();
              }}
            />
          </div>
          <MovieSearch
            findAdded={(result) => findMovie(game, result)}
            onAdd={addMovie}
            onRemove={removeMovie}
          />
        </div>
      ) : (
        <p>No games yet. Create one to start adding movies.</p>
      )}
    </div>
  );
}
