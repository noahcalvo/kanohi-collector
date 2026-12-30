import { FRIENDS } from "../../lib/friends/words";
import { PageHeader } from "../components/PageHeader";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={FRIENDS.title} />
      {children}
    </div>
  );
}
