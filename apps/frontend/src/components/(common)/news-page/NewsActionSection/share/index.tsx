"use client";

import { TNews } from "@/types/news.type";
import { Share2 } from "lucide-react";
import dynamic from "next/dynamic";
import React, { useState } from "react";

const ShareModal = dynamic(() => import("./ShareModal"));

type ShareProps = {
  news: Partial<TNews>;
};

const Share: React.FC<ShareProps> = ({ news }) => {
  // Set on the first click, so the share buttons only load when needed.
  const [url, setUrl] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const handleClick = () => {
    const link = `${window.location.origin}/news/${news.slug}`;
    // Phones: the system share sheet already lists the reader's own apps.
    if (
      typeof navigator.share === "function" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      // Rejects when the reader closes the sheet; nothing to do then.
      navigator.share({ title: news.title, url: link }).catch(() => {});
      return;
    }
    setUrl(link);
    setIsOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="শেয়ার করুন"
        title="শেয়ার করুন"
        className="bg-muted flex size-11 cursor-pointer items-center justify-center rounded-md md:size-10"
      >
        <Share2 className="size-5" />
      </button>
      {url && <ShareModal url={url} isOpen={isOpen} setIsOpen={setIsOpen} />}
    </>
  );
};

export default Share;
