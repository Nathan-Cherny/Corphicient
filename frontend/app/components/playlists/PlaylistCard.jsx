"use client";

import * as Playlist from "./PlaylistFunctions";
import SongsList from "../songs/SongsList";
import { Edit, Eraser, SlidersHorizontal } from "lucide-react";
import EditPlaylist from "./EditPlaylist";
import FilterPlaylistForm from "./FilterPlaylistForm";
import { useSongFilterSpecs } from "../songs/SongFilter";
import { describeFilters } from "../songs/SongFilterFunctions";
import { useState, useEffect, useRef } from "react";
import PieChartVis from "../visual/PieChart";
import { getRandomColor } from "../visual/colors";
import FadeOverlay from "../layout/FadeOverlay";
import { PieChart } from "lucide-react";
import { API_BASE_URL } from "@/app/lib/config";

export default function PlaylistCard({
  playlist,
  currentSong,
  setCurrentSong,
  settings,
  setUpdate
}) {
  const [showEdit, setShowEdit] = useState(false);
  const songsListRef = useRef(null);
  const [pieChartOpen, setPieChartOpen] = useState(false);
  const filterSpecs = useSongFilterSpecs();

  return (
    <div className="relative flex flex-col min-w-0 border-4 p-3 sm:p-5 linear bg-linear-to-br from-emerald-300/85 to-lime-300/85 shadow-2xl">
      <button
        onClick={() => Playlist.deletePlaylist(playlist.id)}
        className="absolute top-2 right-2 bg-red-500 text-white w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
      >
        X
      </button>
      <button
        onClick={() => setShowEdit((prev) => !prev)}
        className="absolute top-2 text-black w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
      >
        <Edit />
      </button>

      <div className="flex flex-col min-w-0">

        <FadeOverlay isOpen={showEdit} onClose={() => setShowEdit(false)}>
          {Playlist.isFilterPlaylist(playlist) ? (
            <div className="w-full max-w-3xl rounded-2xl bg-white p-6">
              <h1 className="mb-4 text-center text-3xl">
                Edit <b>{playlist.name}</b>
              </h1>
              <FilterPlaylistForm
                idPrefix={`editFilterPlaylist${playlist.id}-`}
                playlist={playlist}
                onSave={async (name, filters) => {
                  await Playlist.patchFilterPlaylist(playlist.id, name, filters);
                  setUpdate((prev) => prev + 1);
                }}
              />
            </div>
          ) : (
            <EditPlaylist
              onSave={async (selected, name) => {
                // refetch only once the change has actually been saved
                await Playlist.patchPlaylist(playlist.id, selected, name);
                setUpdate(prev => prev + 1)
              }}
              playlist={playlist}
            />
          )}
        </FadeOverlay>

        <h3
          className={`font-bold text-2xl sm:text-3xl text-center mx-10 my-4 sm:m-5 wrap-break-word`}
        >
          {playlist.name}
        </h3>
        {Playlist.isFilterPlaylist(playlist) && (
          <p
            className="mb-3 flex flex-row items-center justify-center gap-2 text-sm text-gray-700"
            title="This playlist has no songs of its own. It always shows every song matching its filters."
          >
            <SlidersHorizontal size={14} />
            <span>
              Filter playlist:{" "}
              <i>{describeFilters(filterSpecs, playlist.filters).join(", ") || "all songs"}</i>
            </span>
          </p>
        )}

        <PlaylistMetadata playlist={playlist} setPieChartOpen={setPieChartOpen} pieChartOpen={pieChartOpen} />

        <hr className="w-full border my-6 sm:my-15" />

        <div ref={songsListRef}>
          <SongsList
            currentSong={currentSong}
            setCurrentSong={setCurrentSong}
            songs={playlist.songs}
            settings={settings}
            setUpdate={setUpdate}
          />
        </div>
      </div>
    </div>
  );
}

function PlaylistMetadata({ playlist, setPieChartOpen, pieChartOpen }) {
  return (
    <div className="w-full flex flex-col-reverse sm:flex-row sm:justify-between items-center px-2 gap-4 sm:gap-5">
      <div className="min-w-0 text-center sm:text-left">
        <p className="w-full">
          Total Songs: <i>{playlist.songs.length}</i>
        </p>
        <p className="w-full">
          Total Duration: <i>{getTotalDuration(playlist.songs)}</i>
        </p>
        <div className="w-full flex flex-row flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-5">
          <p>
            Total Time Spent Listening to Songs:{" "}
            <i>{getTotalPlayed(playlist.songs)}</i>
          </p>
          <PieChart
            className="cursor-pointer hover:scale-105"
            onClick={() => setPieChartOpen(true)}
          />
        </div>

        <FadeOverlay
          isOpen={pieChartOpen}
          onClose={() => setPieChartOpen(false)}
        >
          <PieChartVis
            data={playlist.songs.map((s) => ({
              name: s.name,
              secondsPlayed: s.secondsPlayed,
              fill: getRandomColor(),
            }))}
            playlistName={playlist.name}
          />
        </FadeOverlay>
      </div>
      <PlaylistImg playlist={playlist} />
    </div>
  )
}

export function PlaylistImg({ playlist, className }) {
  return (
    <div className={`border-4 bg-black/75 aspect-square flex items-center max-w-1/2 sm:max-w-1/4 ${className}`}>
      <img
        className="object-fit"
        src={`${API_BASE_URL}${playlist.thumbnail || "/media/thumbnail/playlist/corph.png"}`}
      />
    </div>
  )
}

function getTotalDuration(songs) {
  let totalSeconds = songs
    .map((song) => song.duration)
    .reduce((acc, current) => acc + current, 0);
  return getReadableDurationSong(totalSeconds);
}

function getTotalPlayed(songs) {
  let totalSeconds = songs
    .map((song) => song.secondsPlayed)
    .reduce((acc, current) => acc + current, 0);
  return getReadableDurationSong(totalSeconds);
}

export function getReadableDurationSong(totalSeconds, format = "full") {
  const { hours = 0, minutes = 0, seconds = 0 } = convertSeconds(totalSeconds);

  if (format === "small") {
    const pad = (n) => n.toString().padStart(2, "0");
    return hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;
  }

  const parts = [];
  if (hours) parts.push(`${hours} hour${hours !== 1 ? "s" : ""}`);
  if (minutes) parts.push(`${minutes} minute${minutes !== 1 ? "s" : ""}`);
  parts.push(`${seconds} second${seconds !== 1 ? "s" : ""}`);

  return parts.join(", ");
}

// this looks familar...
function convertSeconds(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);

  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const seconds = Math.floor(totalSeconds % 60);

  return { hours, minutes, seconds };
}
