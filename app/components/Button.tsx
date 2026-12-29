import { forwardRef, type ButtonHTMLAttributes } from "react";

/** `night` is `quiet` on black, for the prologue of the tutorial. */
type Variant = "primary" | "secondary" | "quiet" | "night";
type Size = "sm" | "md" | "lg";

interface ButtonStyle {
  variant?: Variant;
  size?: Size;
  /** Width, margin, flex item classes and overrides of the `.button-*` styles; not size or display utilities. */
  className?: string;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "button-primary",
  secondary: "button-secondary",
  quiet: "button-quiet",
  night: "button-night",
};

// sm for cards and dialogs, md by default, lg for a screen's main action.
const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-9 px-4 py-1.5 text-sm",
  md: "min-h-10 px-5 py-2 text-sm",
  lg: "min-h-12 px-8 py-3 text-base",
};

/** The pill button look, for links. Buttons should use <Button>. */
export function buttonClasses({ variant = "primary", size = "md", className }: ButtonStyle = {}): string {
  return [
    VARIANT_CLASSES[variant],
    "inline-flex items-center justify-center text-center disabled:cursor-default disabled:opacity-60 aria-disabled:cursor-default aria-disabled:opacity-60",
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyle {
  /** Ignores presses for now. Unlike `disabled`, it keeps focus where it is. */
  busy?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, className, type = "button", busy = false, onClick, ...props },
  ref,
) {
  return (
    <button
      {...props}
      ref={ref}
      type={type}
      aria-disabled={busy || undefined}
      onClick={busy ? undefined : onClick}
      className={buttonClasses({ variant, size, className })}
    />
  );
});
