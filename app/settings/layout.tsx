import { PageHeader } from "../components/PageHeader";
import { SettingsScreen } from "./components/SettingsScreen";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />
      <SettingsScreen>{children}</SettingsScreen>
    </div>
  );
}
