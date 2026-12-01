export default function SessionLoading() {
  return (
    <div className="animate-surface-enter mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-4 pb-8">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="vexly-shimmer h-10 w-10 rounded-full bg-surface-container" />
          <div className="vexly-shimmer h-4 w-40 rounded-full bg-surface-container" />
          <div className="vexly-shimmer h-7 w-12 rounded-full bg-secondary-container/70" />
        </div>
        <div className="vexly-shimmer h-2 w-full rounded-full bg-surface-container-high" />
      </div>

      <div className="mt-8 space-y-4">
        <div className="vexly-shimmer h-7 w-32 rounded-[12px] bg-secondary-container/60" />
        <div className="glass-surface vexly-shimmer h-64 w-full rounded-[20px]" />
      </div>
    </div>
  );
}
