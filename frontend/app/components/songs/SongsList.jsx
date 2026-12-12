"use client";

// imports from next

import { useState, useEffect, useRef } from "react";
import SongCard, { playSong } from "./SongCard";
import * as Song from "./SongFunctions";
import { getReadableDurationSong } from "../playlists/PlaylistCard";
import { useNotification } from "../layout/notification/NotificationContext";
import FadeOverlay from "../layout/FadeOverlay";
import EditSong from "./EditSong";
import AudioVisualizer from "./AudioVisualizer";
import SongFilter, { SongFilterToggleButton, useSongFilters } from "./SongFilter";

import { API_BASE_URL } from "@/app/lib/config";

import {
  Pause,
  Edit,
  Play,
  Repeat,
  RepeatOff,
  ArrowRight,
  ArrowLeft,
  SkipForward,
  SkipBack,
  XCircle,
  ListOrdered,
} from "lucide-react";
import { mapSongColorToLowerTint } from "../visual/colors";

/**
 * The part of the Playlist that displays Songs. Manages going from song to song and such
 */
export default function SongsList({
  songs,
  currentSong,
  setCurrentSong,
  settings,
  setUpdate,
}) {
  const { filters, setFilters, filteredSongs } = useSongFilters(songs)
  const currentAudioRef = useRef(null);
  const timeSkip = settings?.timeSkip || 5;
  const [progress, setProgress] = useState({ currentTime: 0, duration: 0 });
  const notify = useNotification();

  const [filterOpen, setFilterOpen] = useState(false)
  const [orderOpen, setOrderOpen] = useState(false)

  const [songToEdit, setSongToEdit] = useState(null);

  // helper functions

  function togglePause(audio, notify) {
    if (!audio) {
      notify({ message: "Hey, silly, there's no song to play or resume!!" });
      return;
    }
    if (audio.paused) audio.play();
    else audio.pause();
  }

  const playNextSong = () => {
    // current song isn't defined here
    setCurrentSong((prev) => {
      const otherSongs = filteredSongs.filter((s) => s.id !== prev?.id);
      if (otherSongs.length == 0) return prev; // nothing else to play, keep the current song
      return getRandomSong(otherSongs);
    });
  };

  const getRandomSong = (otherSongs) => {
    return otherSongs[Math.floor(Math.random() * otherSongs.length)];
  };

  const hotkeysMap = {
    s: (e, audio) => {
      if (!audio) return;
      playNextSong();
    },
    0: (e, audio) => {
      if (!audio) return;
      audio.currentTime = 0;
    },
    ArrowRight: (e, audio) => {
      if (!audio) return;
      audio.currentTime += timeSkip;
    },
    ArrowLeft: (e, audio) => {
      if (!audio) return;
      audio.currentTime -= timeSkip;
    },
    l: (e, audio) => {
      if (!audio) return;
      if (audio.loop) audio.loop = false;
      else audio.loop = true;
    },
    x: (e, audio) => {
      setCurrentSong(null)
    },
    " ": (e, audio) => {
      if (!audio) return;
      e.preventDefault();
      togglePause(audio, notify);
    },
  };

  // Always points at this render's hotkeysMap. Listeners registered once (like the
  // media session handlers) read from here so they never use stale filters/timeSkip.
  const hotkeysRef = useRef(hotkeysMap);
  hotkeysRef.current = hotkeysMap;

  // use effects

  useEffect(() => {
    const audio = currentAudioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      const duration = audio.duration;
      const position = audio.currentTime;

      // Update your React progress bar
      setProgress({
        currentTime: position,
        duration: Number.isFinite(duration) ? duration : 0,
      });

      // Update the OS/browser Media Session
      if (
        "mediaSession" in navigator &&
        "setPositionState" in navigator.mediaSession &&
        Number.isFinite(duration) &&
        duration > 0 &&
        Number.isFinite(position)
      ) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: audio.playbackRate,
          position: Math.min(position, duration),
        });
      }
    };

    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("loadedmetadata", updateProgress);
    audio.addEventListener("durationchange", updateProgress);
    audio.addEventListener("seeked", updateProgress);
    audio.addEventListener("ratechange", updateProgress);

    if (currentSong) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong.name,
        album: currentSong.album,
        artwork: [
          {
            src:
              API_BASE_URL +
              (currentSong.thumbnail ||
                "/media/thumbnail/corphishbop.jpg"),
            sizes: "512x512",
            type: "image/jpeg",
          },
        ],
      });
    }

    // Initialize immediately if metadata is already available
    updateProgress();

    return () => {
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("loadedmetadata", updateProgress);
      audio.removeEventListener("durationchange", updateProgress);
      audio.removeEventListener("seeked", updateProgress);
      audio.removeEventListener("ratechange", updateProgress);
    };
  }, [currentSong]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!currentSong) return;

      // Don't hijack keys while the user is typing in a filter box, select, etc.
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))
      ) {
        return;
      }

      let audio = currentAudioRef.current;
      let key = e.key;

      if (key in hotkeysRef.current) hotkeysRef.current[key](e, audio);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentSong]);

  useEffect(() => {
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      const audio = currentAudioRef.current;
      if (!audio || details.seekTime == null) return;

      audio.currentTime = details.seekTime;
    });

    // These are registered once, so they go through hotkeysRef to always see the latest filters
    navigator.mediaSession.setActionHandler("previoustrack", (e) => {
      hotkeysRef.current["0"](e, currentAudioRef.current);
    });

    navigator.mediaSession.setActionHandler("nexttrack", (e) => {
      hotkeysRef.current["s"](e, currentAudioRef.current);
    });

    navigator.mediaSession.setActionHandler("seekbackward", (e) => {
      hotkeysRef.current["ArrowLeft"](e, currentAudioRef.current);
    });

    navigator.mediaSession.setActionHandler("seekforward", (e) => {
      hotkeysRef.current["ArrowRight"](e, currentAudioRef.current);
    });
  }, []);

  return (
    <div className="flex flex-col gap-2.5 w-full min-w-0">
      <FadeOverlay isOpen={songToEdit} onClose={() => setSongToEdit(null)}>
        <EditSong
          song={songToEdit}
          onSave={async (id, formData) => { 
            await Song.patchSong(id, formData);
          }}
        />
      </FadeOverlay>

      <CurrentSongInfo
        currentAudioRef={currentAudioRef}
        progress={progress}
        currentSong={currentSong}
        notify={notify}
        hotkeysMap={hotkeysMap}
        setProgress={setProgress}
        setSongToEdit={setSongToEdit}
      />

      <div className="flex flex-col gap-5 border bg-black/20 rounded-xl shadow-x">

        <SongsListOptions
          filterOpen={filterOpen}
          setFilterOpen={setFilterOpen}
          songFilter={<SongFilter songs={songs} filters={filters} setFilters={setFilters} filteredSongs={filteredSongs} setOpen={setFilterOpen} />}
          orderOpen={orderOpen}
          setOrderOpen={setOrderOpen}
          songOrder={<div><button >reorder</button></div>}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5 p-3 sm:p-5">
          {filteredSongs.map((song) => (
            <SongCard
              key={song.id}
              song={song}
              isCurrentSong={currentSong?.id == song.id}
              setCurrentSong={setCurrentSong}
              onSongEnd={playNextSong}
              onAudioRef={(ref) => {
                currentAudioRef.current = ref;
              }} // this allows the currentAudioRef to change if a new song becomes currentSong
              setSongToEdit={setSongToEdit}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function CurrentSongInfo({
  currentAudioRef,
  progress,
  currentSong,
  notify,
  hotkeysMap,
  setProgress,
  setSongToEdit
}) {
  
  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState(0);

  const displayTime = isDragging
    ? dragProgress * progress.duration
    : progress.currentTime;

  // Calculate width percentage
  const displayPercentage = progress.duration
    ? (displayTime / progress.duration) * 100
    : 0;

  const dragProgressRef = useRef(0);
  const progressBarRef = useRef(null);

  const updateScrubPosition = (e) => {
    if (!progressBarRef.current) return 0;

    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;

    const ratio = Math.max(0, Math.min(1, clickX / rect.width));

    // Keep both the UI state and an immediately-readable value
    dragProgressRef.current = ratio;
    setDragProgress(ratio);

    return ratio;
  };

  const handlePointerDown = (e) => {
    if (!progress.duration) return;

    setIsDragging(true);

    e.currentTarget.setPointerCapture(e.pointerId);

    updateScrubPosition(e);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || !progress.duration) return;

    updateScrubPosition(e);
  };

  const handlePointerUp = (e) => {
    if (!isDragging || !progress.duration || !currentAudioRef.current) {
      return;
    }

    // Read the latest position directly from the ref
    const ratio = dragProgressRef.current;
    const newTime = ratio * progress.duration;

    // Immediately synchronize React's progress state
    setProgress({
      currentTime: newTime,
      duration: progress.duration,
    });

    // Seek the actual audio
    currentAudioRef.current.currentTime = newTime;

    // Now switch back from dragProgress to progress.currentTime
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  if (!currentSong) progress = { currentTime: 0, duration: 0 };
  const color = mapSongColorToLowerTint(currentSong)

  return (
    <div
      className="bg-black/20 p-3 sm:p-5 rounded-xl shadow-lg border-2"
      style={{ borderColor: color }}
    >
      <div
        className={`flex flex-col lg:flex-row justify-between items-stretch mb-3 sm:mb-5 *:text-center p-0 sm:p-5 gap-5 lg:gap-10`}
      >
        <div className="flex items-stretch min-w-0 justify-center">
          <div
            className={`p-1 rounded-xl hover:scale-101 min-w-0 flex-1 lg:flex-none`}
            style={{
              backgroundColor: color
            }}
          >
            <img
              onClick={(e) => hotkeysMap[" "](e, currentAudioRef.current)}
              className={`w-full aspect-6/5 lg:aspect-auto lg:w-120 lg:h-100 bg-gray-600 object-contain border-black border p-1 shadow-2xl rounded-xl cursor-pointer`}
              src={
                currentSong?.thumbnail
                  ? `${API_BASE_URL}${currentSong?.thumbnail}`
                  : `${API_BASE_URL}/media/thumbnail/corphishbop.jpg`
              }
            />
          </div>
          <AudioVisualizer
            currentAudioRef={currentAudioRef}
            currentSong={currentSong}
          />
        </div>
        <div
          className="flex relative border rounded-xl shadow-lg flex-col justify-evenly items-center w-full lg:w-100 min-w-0 gap-4 py-4 lg:gap-0 lg:py-0"
          style={{ backgroundColor: mapSongColorToLowerTint(currentSong, 150, 0.1) }}
        >
          <h1 className="text-2xl sm:text-4xl wrap-break-word px-8 sm:px-3 lg:px-0 max-w-full">
            <b
              style={{
                color: color,
                WebkitTextStrokeWidth: "1px",
                WebkitTextStrokeColor: mapSongColorToLowerTint(currentSong, -50, 1)
              }}
            >
              {currentSong?.name || "N/A"}
            </b>
          </h1>

          {currentSong && <button
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
            className="absolute top-1 right-1 text-black w-4 h-4 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
          >
            <Edit size={24} onClick={() => setSongToEdit(currentSong)} />
          </button>}

          <div className="flex flex-col gap-5 items-center px-3 w-full min-w-0">
            <HotKeyButtons
              hotkeysMap={hotkeysMap}
              currentAudioRef={currentAudioRef}
            />
            <div className="flex flex-col gap-2 border-t-2 w-full pt-5 text-sm sm:text-base [&>h3]:flex [&>h3]:flex-row [&>h3]:justify-between [&>h3]:gap-3">
              <h3 className="">
                <b>Total Time Played</b> <p>{getReadableDurationSong(currentSong?.secondsPlayed || 0, "small")}</p>
              </h3>
              <h3>
                <b>Date Added</b><p>{currentSong?.date_created ? new Date(currentSong.date_created).toLocaleString() : "N/A"}</p>
              </h3>
              <h3>
                <b>Album</b> <p>{currentSong?.album || "N/A"}</p>
              </h3>
            </div>

            {currentSong?.tags.length > 0 && <TagsList tags={currentSong?.tags} className={"border-t-2"} />}
          </div>
        </div>
      </div>
      <div className="flex flex-row items-center gap-2">
        <p className="select-none">{getReadableDurationSong(displayTime, "small")}</p>

        <div
          ref={progressBarRef}
          // Added touch-none to prevent page scrolling on mobile while scrubbing
          className="w-full h-2 rounded-full bg-gray-700 cursor-pointer relative overflow-hidden touch-none border"

          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp} // Failsafe if the browser interrupts the drag
        >
          <div
            className="h-full border-gray-300 border rounded-xl"
            style={{
              width: `${displayPercentage}%`,
              backgroundColor: mapSongColorToLowerTint(currentSong, Math.trunc(displayPercentage), 1)
            }}
          />
        </div>

        <p className="select-none">{getReadableDurationSong(progress.duration, "small")}</p>
      </div>
    </div >
  );
}

function HotKeyButtons({ hotkeysMap, currentAudioRef }) {
  const iconSize = 16
  return (
    <div className="flex flex-row gap-3 sm:gap-5 content-center justify-center flex-wrap bg-black/10 p-3 sm:p-5 rounded-xl *:hover:scale-105 *:border *:p-2 sm:*:p-1 *:rounded-xl *:bg-white/20 *:active:scale-95 *:select-none">
      <h1
        className="cursor-pointer"
        title="Toggle Playing"
        onClick={(e) => hotkeysMap[" "](e, currentAudioRef.current)}
      >
        {currentAudioRef?.current?.paused ? <Play size={iconSize} /> : <Pause size={iconSize} />}
      </h1>

      <h1
        className="cursor-pointer"
        title="Toggle Loop"
        onClick={(e) => {
          e.preventDefault();
          hotkeysMap["l"](e, currentAudioRef.current);
        }}
      >
        {currentAudioRef?.current?.loop ? <Repeat size={iconSize} /> : <RepeatOff size={iconSize} />}
      </h1>

      <h1
        className="cursor-pointer"
        title="Start From Beginning"
        onClick={(e) => {
          e.preventDefault();
          hotkeysMap[0](e, currentAudioRef.current);
        }}
      >
        <SkipBack size={iconSize} />
      </h1>

      <h1
        className="cursor-pointer"
        title="Play Next Song"
        onClick={(e) => {
          e.preventDefault();
          hotkeysMap["s"](e, currentAudioRef.current);
        }}
      >
        <SkipForward size={iconSize} />
      </h1>

      <h1
        className="cursor-pointer"
        title="Skip Backward"
        onClick={(e) => {
          e.preventDefault();
          hotkeysMap["ArrowLeft"](e, currentAudioRef.current);
        }}
      >
        <ArrowLeft size={iconSize} />
      </h1>

      <h1
        className="cursor-pointer"
        title="Skip Forward"
        onClick={(e) => {
          e.preventDefault();
          hotkeysMap["ArrowRight"](e, currentAudioRef.current);
        }}
      >
        <ArrowRight size={iconSize} />
      </h1>

      <h1
        className="cursor-pointer"
        title="Remove Current Song"
        onClick={(e) => {
          e.preventDefault();
          hotkeysMap["x"](e, currentAudioRef.current);
        }}
      >
        <XCircle size={iconSize} />
      </h1>
    </div>
  );
}

function SongsListOptions({ filterOpen, setFilterOpen, orderOpen, setOrderOpen, songFilter, songOrder }) {
  return (
    <div className="p-3 sm:p-5 w-full bg-gray-500/25 rounded-t-xl border-b border-black flex flex-col">
      <div className="flex flex-row gap-5 items-center">
        {<SongFilterToggleButton setFilterOpen={setFilterOpen} />}
        {<ListOrdered size={18} className="border cursor-pointer hover:scale-105" onClick={() => setOrderOpen(prev => !prev)} />}
      </div>
      {filterOpen && songFilter}
      {orderOpen && songOrder}
    </div>
  )
}

export function TagsList({ tags, tagOnClick, className }) {
  let defaultFunction = () => { }

  return (<div className={`${className} pt-5 w-full flex flex-row flex-wrap gap-3`}>
    {tags.map((tag, i) =>
      <div onClick={tagOnClick || defaultFunction} className="bg-gray-700 text-white max-w-fit p-2 rounded-2xl border shadow-2xl hover:scale-105 cursor-pointer max-h-fit" key={i}>
        {tag}
      </div>)}
  </div>)
}

export function TagManager({ tags, setTags }) {
  return (
    <>
      <input className="hidden" id="hiddenTagsInput" name="tags" type="text" defaultValue={tags} />
      <TagsList tags={tags} tagOnClick={(e) => { setTags(tags.filter(tag => tag != e.target.innerHTML)) }} />
      <div className="flex flex-row gap-5">
        <input id="newTag" className="border w-1/4 p-1" type="text" />
        <button onClick={(e) => {
          e.stopPropagation()
          e.preventDefault()

          let newTagInput = document.getElementById("newTag")
          let newTag = newTagInput.value

          newTagInput.value = ""
          setTags(prev => [newTag, ...prev])
        }} className="bg-red-500 rounded-xl p-1 cursor-pointer border">Add Tag</button>
      </div>
    </>
  )
}