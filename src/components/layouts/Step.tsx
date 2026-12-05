import clsx from 'clsx';

type StepProps = {
  number: number; // 1 to 5
  label: string;
  status: 'done' | 'current' | 'upcoming';
};

function Step({ number, label, status }: StepProps) {
  return (
    <div
      // Tells screen readers which step is the current one
      aria-current={status === 'current' ? 'step' : undefined}
      className={clsx(
        'flex h-11 items-center gap-3 rounded-[10px] border border-transparent px-3 text-sm whitespace-nowrap',
        status === 'done' && 'text-muted',
        status === 'current' && 'border-accent/35 bg-raised font-bold text-fg',
        status === 'upcoming' && 'text-subtle',
      )}
    >
      <span
        className={clsx(
          'grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold',
          status === 'done' && 'bg-raised text-accent',
          status === 'current' && 'bg-accent text-ink',
          status === 'upcoming' && 'border border-line',
        )}
      >
        {status === 'done' ? '✓' : number}
      </span>
      <span>{label}</span>
    </div>
  );
}

export default Step;
