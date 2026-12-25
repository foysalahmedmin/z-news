"use client";

import { cn } from "@/lib/utils";
import { userImageUrl } from "@/utils/userImageUrl";
import Image from "next/image";
import { useState } from "react";

type AvatarProps = {
  name?: string;
  image?: string | null;
  /** Width and height in px. */
  size?: number;
  className?: string;
};

/** A picture or the first letter. Decorative: the name always stands beside it. */
const Avatar: React.FC<AvatarProps> = ({
  name,
  image,
  size = 40,
  className,
}) => {
  const src = userImageUrl(image);
  const [brokenSrc, setBrokenSrc] = useState("");
  const style = { width: size, height: size };

  return src && src !== brokenSrc ? (
    <Image
      src={src}
      onError={() => setBrokenSrc(src)}
      alt=""
      width={size}
      height={size}
      style={style}
      className={cn("shrink-0 rounded-full object-cover", className)}
    />
  ) : (
    <span
      aria-hidden
      style={{ ...style, fontSize: size * 0.45 }}
      className={cn(
        "bg-muted text-muted-foreground flex shrink-0 items-center justify-center rounded-full font-semibold",
        className,
      )}
    >
      {name?.charAt(0).toUpperCase()}
    </span>
  );
};

export default Avatar;
