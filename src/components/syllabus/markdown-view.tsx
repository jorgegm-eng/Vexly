import type { ReactNode } from "react";

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-on-surface">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function MarkdownView({ content }: { content: string }) {
  const lines = content.split("\n");

  return (
    <div className="space-y-2.5 text-sm leading-6 text-on-surface-variant">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line.startsWith("### ")) {
          return (
            <h4
              key={idx}
              className="pt-2 font-display text-[15px] font-semibold text-on-surface"
            >
              {line.slice(4)}
            </h4>
          );
        }

        if (line.startsWith("## ") || line.startsWith("# ")) {
          const text = line.replace(/^#{1,2}\s+/, "");
          return (
            <h3
              key={idx}
              className="pt-3 font-display text-[17px] font-bold tracking-[-0.2px] text-on-surface first:pt-0"
            >
              {text}
            </h3>
          );
        }

        if (line.startsWith("- [ ] ") || line.startsWith("- [x] ")) {
          const checked = line.startsWith("- [x] ");
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span
                className={
                  checked
                    ? "mt-1.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] bg-accent text-[10px] font-bold text-on-accent"
                    : "mt-1.5 h-4 w-4 shrink-0 rounded-[4px] border border-outline-variant"
                }
              >
                {checked ? "✓" : ""}
              </span>
              <p className="flex-1">{renderInlineBold(line.slice(6))}</p>
            </div>
          );
        }

        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <p className="flex-1">{renderInlineBold(line.slice(2))}</p>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}
