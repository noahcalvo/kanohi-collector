import type { ReactNode } from "react";

/** The floating card the tutorial's text steps sit on. */
export function TutorialPanel({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto w-full max-w-md rounded-3xl bg-white/80 p-6 text-center shadow-float sm:p-8">
      {eyebrow && (
        <div className="text-xs uppercase tracking-widest text-slate-500">{eyebrow}</div>
      )}
      <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <div className="mt-2 space-y-6 text-sm leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}
