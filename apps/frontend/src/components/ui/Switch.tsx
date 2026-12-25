import React from "react";

type SwitchProps = {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  "aria-label"?: string;
  id?: string;
};

export const Switch: React.FC<SwitchProps> = ({
  id,
  checked = false,
  onChange,
  disabled = false,
  label,
  "aria-label": ariaLabel,
}) => {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 select-none pointer-coarse:min-h-10">
      <div className="relative inline-flex items-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(e) => onChange?.(e.target.checked)}
          className="peer sr-only"
        />
        <div className="bg-muted-foreground/50 peer-checked:bg-accent peer-focus-visible:ring-accent ring-offset-background h-6 w-11 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50" />
        <div className="bg-card absolute top-0.5 left-0.5 h-5 w-5 transform rounded-full shadow-md transition-transform peer-checked:translate-x-5" />
      </div>
      {label && <span className="text-sm">{label}</span>}
    </label>
  );
};
