import { PAGE } from "../../lib/story/chronicleText";
import { PageHeader } from "../components/PageHeader";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={PAGE.title} />
      {children}
    </div>
  );
}
