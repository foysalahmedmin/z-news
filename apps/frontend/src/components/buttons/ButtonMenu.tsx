import { cn } from "@/lib/utils";

const bar =
  "bg-foreground h-0.5 w-6 transition-transform duration-300 ease-in-out";

export const ButtonMenu: React.FC<{
  isOpen: boolean;
  onClick: () => void;
}> = ({ isOpen, onClick }) => {
  return (
    <button
      type="button"
      className="-ms-2.5 flex size-11 shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5"
      onClick={onClick}
      aria-label={isOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
      aria-expanded={isOpen}
    >
      <span className={cn(bar, isOpen && "translate-y-2 rotate-45")} />
      <span className={cn(bar, isOpen && "scale-x-0")} />
      <span className={cn(bar, isOpen && "-translate-y-2 -rotate-45")} />
    </button>
  );
};
