"use client";

import { useState } from "react";
import type { MediaItem } from "@/server/media";
import { MediaGrid } from "./media-grid";
import { MediaUploader } from "./media-uploader";

/** The /admin/media page body: uploader + library grid sharing one list. */
export function MediaLibrary({ initial }: { initial: MediaItem[] }) {
  const [items, setItems] = useState(initial);
  return (
    <div className="space-y-8">
      <section aria-labelledby="upload-heading" className="space-y-2">
        <h2 id="upload-heading" className="text-lg font-semibold text-white-50">
          Upload
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <MediaUploader kind="image" onUploaded={(m) => setItems((all) => [m, ...all])} />
        </div>
      </section>
      <section aria-labelledby="library-heading" className="space-y-2">
        <h2 id="library-heading" className="text-lg font-semibold text-white-50">
          Library
        </h2>
        <MediaGrid initial={items} />
      </section>
    </div>
  );
}
