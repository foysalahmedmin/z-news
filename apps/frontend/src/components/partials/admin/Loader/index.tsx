import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import React from "react";

const Loader: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={cn("flex min-h-80 items-center justify-center", className)}>
      <Loader2 aria-label="Loading" className="size-8 animate-spin" />
    </div>
  );
};

export default Loader;
