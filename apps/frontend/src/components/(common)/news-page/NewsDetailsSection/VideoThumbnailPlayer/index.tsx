"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

type VideoThumbnailPlayerProps = {
  /** An embed URL (YouTube) or, with `isDirectVideo`, a video file. */
  url: string;
  thumbnail?: string;
  title?: string;
  isDirectVideo?: boolean;
};

// The player only loads once the reader asks for it.
export default function VideoThumbnailPlayer({
  url,
  thumbnail,
  title,
  isDirectVideo = false,
}: VideoThumbnailPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  if (isPlaying && isDirectVideo) {
    return (
      <video
        src={url}
        controls
        autoPlay
        playsInline
        className="aspect-video w-full bg-black"
      />
    );
  }

  if (isPlaying) {
    return (
      <iframe
        src={url}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        className="aspect-video w-full bg-black"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsPlaying(true)}
      aria-label="ভিডিও চালান"
      className="group relative block aspect-video w-full cursor-pointer bg-black"
    >
      {thumbnail && (
        <Image
          src={thumbnail}
          alt=""
          fill
          className="object-cover"
          sizes="(min-width: 1280px) 50vw, (min-width: 768px) 768px, 100vw"
          preload // article page LCP image for video articles
        />
      )}
      <span className="absolute inset-0 m-auto flex aspect-square h-1/3 max-h-24 items-center justify-center rounded-full border border-white bg-black/50 text-white transition-colors group-hover:bg-black/75">
        <Play className="size-1/2" strokeWidth={2} />
      </span>
    </button>
  );
}
