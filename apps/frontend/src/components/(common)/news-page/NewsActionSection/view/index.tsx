"use client";

import { recordNewsView } from "@/services/view.service";
import { TNews } from "@/types/news.type";
import { formatCount } from "@/utils/formatCount";
import { Eye } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

type ViewProps = {
  news: Partial<TNews>;
};

// Records the page view (POST, once per article mount) and shows the count.
const View: React.FC<ViewProps> = ({ news }) => {
  const [viewCount, setViewCount] = useState(news.views || 0);
  // Guards against StrictMode's dev double-effect posting a second view.
  const recordedFor = useRef<string | null>(null);

  useEffect(() => {
    const id = news._id;
    if (!id || recordedFor.current === id) return;
    recordedFor.current = id;

    recordNewsView(id)
      .then(({ meta }) => setViewCount(Number(meta?.views) || 0))
      .catch(() => {});
  }, [news._id]);

  return (
    <div className="text-muted-foreground flex items-center gap-1.5">
      <Eye className="size-5" aria-hidden />
      <span className="text-base leading-none">
        {formatCount(viewCount)}
        <span className="sr-only"> বার পড়া হয়েছে</span>
      </span>
    </div>
  );
};

export default View;
