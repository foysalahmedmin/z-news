import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";
import type React from "react";

const CardRoot: React.FC<ComponentProps<"div">> = ({ className, ...props }) => (
  <div
    className={cn(
      "bg-card text-card-foreground rounded-md border shadow-sm",
      className,
    )}
    {...props}
  />
);

const CardHeader: React.FC<ComponentProps<"div">> = ({
  className,
  ...props
}) => (
  <div
    data-slot="card-header"
    className={cn("flex flex-col space-y-1.5 p-(--card-pad)", className)}
    {...props}
  />
);

const CardTitle: React.FC<ComponentProps<"h2">> = ({ className, ...props }) => (
  <h2
    className={cn(
      "text-xl leading-none font-semibold tracking-tight",
      className,
    )}
    {...props}
  />
);

// Right below a header without a line, the header's own padding is the gap.
const CardContent: React.FC<ComponentProps<"div">> = ({
  className,
  ...props
}) => (
  <div
    className={cn(
      "p-(--card-pad) [[data-slot=card-header]:not(.border-b)+&]:pt-0",
      className,
    )}
    {...props}
  />
);

const CardFooter: React.FC<ComponentProps<"div">> = ({
  className,
  ...props
}) => (
  <div
    className={cn("flex items-center p-(--card-pad)", className)}
    {...props}
  />
);

export { CardRoot as Card, CardHeader, CardTitle, CardContent, CardFooter };
