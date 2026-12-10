import { Alert, Badge } from '@/components/ui/primitives';
import { CONFIDENCE_HELP, CONFIDENCE_LABEL } from '@/lib/cards/format';
import type { Confidence } from '@/lib/cards/types';

export function ConfidenceBadge({ confidence }: { readonly confidence: Confidence }) {
  return (
    <Badge variant={confidence === 'low' ? 'outline' : 'secondary'} title={CONFIDENCE_HELP[confidence]}>
      {CONFIDENCE_LABEL[confidence]}
    </Badge>
  );
}

export function LoadState({ error, loading }: { readonly error: string | null; readonly loading: boolean }) {
  if (error) return <Alert variant="destructive">{error}</Alert>;
  if (loading) return <p className="text-sm text-muted-foreground">Loading card data…</p>;
  return null;
}

/** Small stat box used by the calculators. */
export function Stat({
  label,
  value,
  testId,
}: {
  readonly label: string;
  readonly value: string;
  readonly testId?: string;
}) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold" data-testid={testId}>
        {value}
      </p>
    </div>
  );
}

/** Numeric field: label, input and optional hint. Empty input gives 0. */
export function NumberField({
  id,
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  hint,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly onChange: (n: number) => void;
  readonly step?: number;
  readonly min?: number;
  readonly hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium leading-none">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => {
          const n = Number.parseFloat(e.target.value);
          onChange(Number.isFinite(n) ? n : 0);
        }}
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
