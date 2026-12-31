import { PageHeader } from "../components/PageHeader";
import { CollectionScreen } from "./components/CollectionScreen";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Collection" />
      <CollectionScreen>{children}</CollectionScreen>
    </div>
  );
}
