import { BottomNav } from "@/components/layout/bottom-nav";
import { TopBar } from "@/components/layout/top-bar";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <TopBar streak={0} />
      <main className="animate-surface-enter mx-auto w-full max-w-[480px] px-5 pt-5 pb-28">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
