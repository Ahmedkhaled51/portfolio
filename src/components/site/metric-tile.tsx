import type { Metric } from "@/server/projects";

export function MetricTile({ label, value, context }: Metric) {
  return (
    <li className="rounded-lg border border-white-50/10 bg-night-900 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-serif text-3xl text-lantern-400">{value}</p>
      {context && <p className="mt-1 text-xs text-muted-foreground">{context}</p>}
    </li>
  );
}
