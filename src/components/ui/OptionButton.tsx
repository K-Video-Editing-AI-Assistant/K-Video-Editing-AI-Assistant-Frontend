import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

type OptionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: 'default' | 'compact';
  selected: boolean; // true = this option is the chosen one (yellow border)
};

function OptionButton({ selected, size = 'default', className, ...props }: OptionButtonProps) {
  return (
    <button
      type='button'
      // Tells screen readers whether this option is currently chosen
      aria-pressed={selected}
      className={clsx(
        'w-full cursor-pointer rounded-lg border bg-raised font-bold text-fg',
        size === 'compact' ? 'h-10 text-sm' : 'h-13 text-section',
        selected ? 'border-accent' : 'border-line',
        className,
      )}
      {...props}
    />
  );
}

export default OptionButton;
