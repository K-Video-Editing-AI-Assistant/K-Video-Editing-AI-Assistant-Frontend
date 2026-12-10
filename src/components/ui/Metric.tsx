import clsx from 'clsx';

// The data this component needs. label and value must be text.
type MetricProps = {
  label: string;
  value: string;
  compact?: boolean;
  tone?: 'default' | 'success'; // "success" shows the value in green
};

function Metric({ label, value, tone = 'default', compact = false }: MetricProps) {
  return (
    <div
      className={clsx(
        'flex min-w-0 items-center gap-3 rounded-lg border bg-raised',
        compact ? 'min-h-10 border-divider px-3 py-1' : 'h-13 border-line px-4',
      )}
    >
      <span className={clsx('shrink-0 text-muted', compact ? 'text-xs' : 'text-base')}>
        {label}
      </span>
      <span
        className={clsx(
          'min-w-0 font-bold wrap-anywhere',
          compact ? 'text-sm' : 'text-value',
          tone === 'success' ? 'text-success' : 'text-fg',
        )}
      >
        {value}
      </span>
    </div>
  );
}

export default Metric;
