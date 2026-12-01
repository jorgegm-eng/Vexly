import { CalendarDays, Flame, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";

const WEEK_DAYS = ["L", "M", "X", "J", "V", "S", "D"];

export default function CalendarPage() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  const monthLabel = now.toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
  });

  const firstDayOfMonth = new Date(year, month, 1);
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<number | null> = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
          Calendario y rachas
        </h1>
        <p className="text-sm leading-5 text-on-surface-variant">
          Registra cada misión diaria cumplida y construye tu constancia.
        </p>
      </header>

      {/* Tarjetas de rachas */}
      <div className="grid grid-cols-2 gap-3">
        <Card variant="glass" className="flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-container text-accent">
            <Flame className="h-6 w-6 fill-current" />
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant">
              Racha actual
            </p>
            <p className="font-display text-2xl font-bold tabular-nums text-on-surface">
              0 <span className="font-sans text-xs font-medium text-on-surface-variant">días</span>
            </p>
          </div>
        </Card>

        <Card variant="tonal" className="flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-secondary-container text-primary">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant">
              Mejor racha
            </p>
            <p className="font-display text-2xl font-bold tabular-nums text-on-surface">
              0 <span className="font-sans text-xs font-medium text-on-surface-variant">días</span>
            </p>
          </div>
        </Card>
      </div>

      {/* Calendario mensual */}
      <Card variant="tonal">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold capitalize leading-[26px] tracking-[-0.2px] text-on-surface">
            {monthLabel}
          </h2>
          <CalendarDays className="h-5 w-5 text-on-surface-variant" />
        </div>

        <div className="grid grid-cols-7 gap-2 text-center">
          {WEEK_DAYS.map((d) => (
            <span
              key={d}
              className="py-1 font-mono text-[11px] font-bold text-on-surface-variant"
            >
              {d}
            </span>
          ))}

          {cells.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="aspect-square" />;
            }

            const isToday = day === today;
            return (
              <div
                key={day}
                className={
                  isToday
                    ? "flex aspect-square items-center justify-center rounded-[12px] border-2 border-primary bg-secondary-container font-mono text-[13px] font-bold tabular-nums text-primary"
                    : "flex aspect-square items-center justify-center rounded-[12px] bg-surface-container-low font-mono text-[12px] tabular-nums text-on-surface-variant"
                }
              >
                {day}
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs leading-4 text-on-surface-variant">
          Cada día que completes tu misión diaria se iluminará en Mint Teal.
        </p>
      </Card>
    </div>
  );
}
