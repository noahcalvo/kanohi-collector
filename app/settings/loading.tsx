import { PageHeader } from "../components/PageHeader";

export default function SettingsLoading() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />
      <div className="card mx-auto max-w-lg space-y-3">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
        <div className="h-14 w-full animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
      </div>
    </div>
  );
}
