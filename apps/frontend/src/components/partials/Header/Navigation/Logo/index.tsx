"use client";

import Logo from "@/components/partials/Logo";
import useIsScrolled from "@/hooks/ui/useIsScrolled";
import { cn } from "@/lib/utils";

const NavigationLogo = () => (
  <Logo
    className={cn(
      "text-sm",
      !useIsScrolled(64) && "invisible scale-0 opacity-0",
    )}
  />
);

export default NavigationLogo;
