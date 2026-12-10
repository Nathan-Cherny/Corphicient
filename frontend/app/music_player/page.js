"use client";

import PlaylistList from ".././components/playlists/PlaylistList";
import { PageMain } from "../components/layout/PageMain";

export default function Music() {
  return (
    <PageMain mainClassName="px-3 pb-8 sm:px-8 sm:pb-15 lg:px-15">
      <PlaylistList />
    </PageMain>
  );
}
