import { WhileLoading } from "../components/createScreen";

export default function SettingsLoading() {
  return (
    <WhileLoading>
      <div className="card mx-auto max-w-lg space-y-3">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
        <div className="h-14 w-full animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
      </div>
    </WhileLoading>
  );
}
