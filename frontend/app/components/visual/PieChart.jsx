"use client";

import { useState } from "react";
import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import { getReadableDurationSong } from "../playlists/PlaylistCard";

const BAR_ROW_HEIGHT = 32;
const BAR_CHART_PADDING = 40;

const VIEWS = [
  { key: "pie", label: "Pie" },
  { key: "bar", label: "Bar" },
];

export default function PieChartVis({ data, playlistName }) {
  const [view, setView] = useState("pie");

  return (
    <div className="w-full h-110 flex flex-col items-center bg-white p-4 rounded-xl shadow-md">
      <h2 className="text-xl font-bold mb-2 text-gray-800">
        {playlistName}
      </h2>

      <div className="flex flex-row gap-2 mb-2">
        {VIEWS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            className={`px-3 py-1 rounded-md border text-sm cursor-pointer transition-colors ${
              view === key
                ? "bg-gray-800 text-white border-gray-800"
                : "bg-white text-gray-800 border-gray-300 hover:bg-gray-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="w-full flex-1 min-h-0">
        {view === "pie" ? (
          <SongTimePie data={data} />
        ) : (
          <SongTimeBars data={data} />
        )}
      </div>
    </div>
  );
}

function formatTimePlayed(value) {
  return [getReadableDurationSong(value), "Time Played"];
}

function SongTimePie({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={0} // Change to a higher number (e.g., 60) for a Donut Chart
          outerRadius={100}
          paddingAngle={0.5}
          label={(e) => e.name}
          nameKey="name"
          dataKey="secondsPlayed"
        ></Pie>

        {/* Interactive tooltips and labels */}
        <Tooltip formatter={formatTimePlayed} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function SongTimeBars({ data }) {
  // Longest listened song on top
  const sorted = [...data].sort((a, b) => b.secondsPlayed - a.secondsPlayed);

  // Grow with the number of songs and let the container scroll, so labels
  // stay readable for long playlists
  const chartHeight = sorted.length * BAR_ROW_HEIGHT + BAR_CHART_PADDING;

  return (
    <div className="w-full h-full overflow-y-auto">
      <div style={{ height: chartHeight, minHeight: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sorted}
            layout="vertical"
            margin={{ top: 5, right: 20, bottom: 5, left: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(v) => getReadableDurationSong(v, "small")}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={140}
              interval={0}
              tick={{ fontSize: 12 }}
              tickFormatter={(name) =>
                name.length > 20 ? `${name.slice(0, 19)}…` : name
              }
            />
            <Tooltip
              formatter={formatTimePlayed}
              cursor={{ fill: "rgba(0, 0, 0, 0.05)" }}
            />
            <Bar dataKey="secondsPlayed" name="Time Played">
              {sorted.map((song, index) => (
                <Cell key={`${song.name}-${index}`} fill={song.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
