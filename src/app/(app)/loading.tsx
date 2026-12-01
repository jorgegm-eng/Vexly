export default function AppLoading() {
  return (
    <div className="animate-surface-enter space-y-6">
      {/* Encabezado skeleton */}
      <div className="space-y-2">
        <div className="vexly-shimmer h-3.5 w-28 rounded-full bg-surface-container" />
        <div className="vexly-shimmer h-8 w-52 rounded-[12px] bg-surface-container-high" />
      </div>

      {/* Hero Liquid Glass skeleton */}
      <div className="glass-surface vexly-shimmer h-52 w-full rounded-[20px]" />

      {/* Tarjetas tonales skeleton */}
      <div className="space-y-3">
        <div className="vexly-shimmer h-5 w-36 rounded-full bg-surface-container" />
        <div className="vexly-shimmer h-20 w-full rounded-[20px] border border-outline-variant/40 bg-surface-container-lowest" />
        <div className="vexly-shimmer h-20 w-full rounded-[20px] border border-outline-variant/40 bg-surface-container-lowest" />
      </div>
    </div>
  );
}
