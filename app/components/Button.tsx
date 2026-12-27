import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "quiet";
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
    "inline-flex items-center justify-center text-center disabled:cursor-default disabled:opacity-60",
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle) {
  return <button {...props} type={type} className={buttonClasses({ variant, size, className })} />;
}
