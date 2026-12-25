import { X } from "lucide-react";

type RemovableTagProps = {
  children: string;
  onRemove: () => void;
};

const RemovableTag: React.FC<RemovableTagProps> = ({ children, onRemove }) => (
  <li className="bg-muted flex items-center rounded ps-3 text-sm">
    {children}
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove ${children}`}
      className="text-muted-foreground hover:text-foreground flex size-10 cursor-pointer items-center justify-center md:size-8"
    >
      <X className="size-4" />
    </button>
  </li>
);

export default RemovableTag;
