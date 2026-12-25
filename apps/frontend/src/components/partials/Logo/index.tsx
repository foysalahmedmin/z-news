import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";

const Logo = ({ className, ...props }: { className?: string }) => {
  return (
    <Link
      href="/"
      aria-label="Z-News"
      className={cn(
        "flex items-center gap-[0.5em] text-base leading-none font-bold transition-all duration-300",
        className,
      )}
      {...props}
    >
      <Image
        className="size-[2em] object-contain"
        src="/icon.png"
        alt=""
        width={48}
        height={48}
      />
      NEWS
    </Link>
  );
};

export default Logo;
