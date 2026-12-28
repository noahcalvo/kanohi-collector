import { ChevronDown } from "lucide-react";

/** Marks a section as expandable; points up while it is open. */
export function Chevron({ open }: { open: boolean }) {
  return (
    <ChevronDown
      aria-hidden="true"
      className={`h-5 w-5 shrink-0 text-slate-600 transition-transform motion-reduce:transition-none ${
        open ? "rotate-180" : ""
      }`}
    />
  );
}
