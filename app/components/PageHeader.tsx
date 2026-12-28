import type { ReactNode } from "react";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header>
      <h1 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight font-voya-nui">
        {title}
      </h1>
      {children}
    </header>
  );
}
