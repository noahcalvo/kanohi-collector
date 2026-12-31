import { HomeScreen } from "../components/HomeScreen";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <HomeScreen>{children}</HomeScreen>
    </div>
  );
}
