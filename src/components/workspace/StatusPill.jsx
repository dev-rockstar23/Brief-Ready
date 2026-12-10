import { cn } from "@/lib/utils";

const STATUS_STYLES = {
  confirmed: "border-success/30 bg-success/10 text-success",
  unclear: "border-warn/30 bg-warn/10 text-warn",
  missing: "border-danger/30 bg-danger/10 text-danger",
};

const DOT_STYLES = {
  confirmed: "bg-success",
  unclear: "bg-warn",
  missing: "bg-danger",
};

export default function StatusPill({ status, accentColor }) {
  const statusKey = STATUS_STYLES[status] ? status : "unclear";
  
  if (accentColor) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em]"
        )}
        style={{
          borderColor: `${accentColor}30`,
          backgroundColor: `${accentColor}1a`,
          color: accentColor
        }}
      >
        <span className="h-1 w-1 rounded-full" style={{ backgroundColor: accentColor }} />
        {statusKey}
      </span>
    );
  }
  
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em]",
        STATUS_STYLES[statusKey],
      )}
    >
      <span className={cn("h-1 w-1 rounded-full", DOT_STYLES[statusKey])} />
      {statusKey}
    </span>
  );
}
