import { PageHeader } from "../components/PageHeader";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Collection" />
      {children}
    </div>
  );
}
