"use client";

import { Plus, User } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

/** The API refuses anything larger; phone cameras often make larger files. */
const MAX_BYTES = 5_000_000;

type PictureInputProps = {
  label: string;
  /** URL of the picture in use. */
  current?: string;
  onChange: (file: File) => void;
};

/** Round profile picture that opens the file picker and previews the choice. */
const PictureInput: React.FC<PictureInputProps> = ({
  label,
  current,
  onChange,
}) => {
  const [preview, setPreview] = useState<string>();
  const src = preview || current;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast.error("ছবিটি ৫ মেগাবাইটের কম হতে হবে।");
      return;
    }
    onChange(file);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-fit">
      <input
        id="image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="peer sr-only"
        onChange={handleChange}
      />
      <label
        htmlFor="image"
        className="bg-muted hover:border-foreground peer-focus-visible:ring-ring relative flex size-24 cursor-pointer items-center justify-center rounded-full border border-dashed peer-focus-visible:ring-2"
      >
        <span className="sr-only">{label}</span>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- may be a local data: URL
          <img
            src={src}
            alt=""
            className="size-full rounded-full object-cover"
          />
        ) : (
          <User className="text-muted-foreground size-10" />
        )}
        <span className="bg-primary text-primary-foreground absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full">
          <Plus className="size-4" />
        </span>
      </label>
    </div>
  );
};

export default PictureInput;
