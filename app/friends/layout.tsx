import { FRIENDS } from "../../lib/friends/words";
import { PageHeader } from "../components/PageHeader";
import { FriendsScreen } from "./components/FriendsScreen";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={FRIENDS.title} />
      <FriendsScreen>{children}</FriendsScreen>
    </div>
  );
}
