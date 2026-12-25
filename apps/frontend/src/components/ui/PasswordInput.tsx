"use client";

import { FormControl, FormControlProps } from "@/components/ui/FormControl";
import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

const PasswordInput: React.FC<FormControlProps & { toggleLabel?: string }> = ({
  className,
  toggleLabel = "পাসওয়ার্ড দেখুন",
  ...props
}) => {
  const [isShown, setIsShown] = useState(false);

  return (
    <div className="relative">
      <FormControl
        type={isShown ? "text" : "password"}
        className={cn("pe-11", className)}
        {...props}
      />
      <button
        type="button"
        aria-label={toggleLabel}
        aria-pressed={isShown}
        onClick={() => setIsShown(!isShown)}
        className="text-muted-foreground hover:text-foreground absolute inset-y-0 end-0 flex w-11 cursor-pointer items-center justify-center"
      >
        {isShown ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
};

export default PasswordInput;
