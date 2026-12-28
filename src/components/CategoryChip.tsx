export function CategoryChip({ name, color }: { name: string | null; color: string | null }) {
  return (
    <span className="chip">
      <span className="chip-dot" style={{ background: color ?? "var(--border)" }} aria-hidden />
      {name ?? "Uncategorized"}
    </span>
  );
}
