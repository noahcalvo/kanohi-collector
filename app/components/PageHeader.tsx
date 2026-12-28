import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  /** A small control at the right of the title. */
  action?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, action, children }: PageHeaderProps) {
  const heading = (
    <h1 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight font-voya-nui">
      {title}
    </h1>
  );

  return (
    <header>
      {action ? (
        <div className="flex items-center justify-between gap-4">
          {heading}
          {action}
        </div>
      ) : (
        heading
      )}
      {children}
    </header>
  );
}
