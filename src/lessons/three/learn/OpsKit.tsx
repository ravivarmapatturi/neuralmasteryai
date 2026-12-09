/** Shared UI helpers for the "ops" batch of Learn companions (MLOps, inference engineering, Python engineering). */
export function Pills<T>({ label, options, value, onChange, fmt }: { label: string; options: readonly T[]; value: NoInfer<T>; onChange: (v: NoInfer<T>) => void; fmt?: (v: NoInfer<T>) => string }) {
  return (
    <div className="lsn-pills" role="group" aria-label={label}>
      {options.map((o) => <button key={String(o)} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>{fmt ? fmt(o) : String(o)}</button>)}
    </div>
  );
}
