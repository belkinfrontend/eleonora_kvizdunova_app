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
import type { Game, Movie, MovieSearchResult } from "@/types";

const subscribeToNothing = () => () => {};

/** Drafts exist only in the browser, so the editor is not server-rendered. */
export function GameEditor({ published }: { published: Game[] }) {
  const isBrowser = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  return isBrowser ? <Editor published={published} /> : null;
}

function Editor({ published }: { published: Game[] }) {
  const [state, dispatch] = useReducer(editorReducer, published, (games) =>
    createEditorState(games, loadDrafts()),
  );
  const [canStore] = useState(isStorageAvailable);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    saveDrafts(state.drafts);
  }, [state.drafts]);

  const game = getSelectedGame(state);

  function focusHeading() {
    headingRef.current?.focus();
  }

  function addMovie(result: MovieSearchResult) {
    dispatch({ type: "addMovie", result });
    setMessage(`Added ${result.title} (${result.releaseYear}).`);
  }

  function removeMovie(movie: Movie) {
    dispatch({ type: "removeMovie", movieId: movie.id });
    setMessage(`Removed ${movie.title} (${movie.releaseYear}).`);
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
