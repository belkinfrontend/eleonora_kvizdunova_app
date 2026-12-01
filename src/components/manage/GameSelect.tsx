"use client";

import { field, panel } from "@/components/manage/styles";
import { formatDate } from "@/lib/format";

interface GameOption {
  id: string;
  title: string;
  date: string;
  changed: boolean;
}

interface GameSelectProps {
  games: GameOption[];
  selectedGameId: string;
  onSelect: (gameId: string) => void;
}

export function GameSelect({
  games,
  selectedGameId,
  onSelect,
}: GameSelectProps) {
  return (
    <div className={panel}>
      <label htmlFor="game-select" className="font-semibold">
        Game
      </label>
      <select
        id="game-select"
        value={selectedGameId}
        onChange={(event) => onSelect(event.target.value)}
        className={field}
      >
        {games.map((game) => (
          <option key={game.id} value={game.id}>
            {game.title}, {formatDate(game.date)}
            {game.changed ? " (unsaved changes)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
