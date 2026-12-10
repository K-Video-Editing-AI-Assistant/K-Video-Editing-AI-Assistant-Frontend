import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

// Accepts every normal <button> attribute (onClick, disabled, ...) plus our own options.
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'accentText' | 'danger'; // danger = red button for risky actions
  size?: 'md' | 'sm'; // md = 44px tall, sm = 40px tall
};

function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
  return (
    <button
      type='button'
      className={clsx(
        // Shared style
        'cursor-pointer rounded-[10px] text-sm font-bold',
        // Per-size style
        size === 'md' && 'h-11 px-[18px]',
        size === 'sm' && 'h-10 px-4',
        // Disabled style
        'disabled:cursor-not-allowed disabled:border-divider disabled:bg-[#202020] disabled:text-subtle',
        // Per-variant colors
        variant === 'primary' && 'bg-accent text-ink',
        variant === 'secondary' && 'border border-line bg-raised text-fg',
        variant === 'accentText' && 'border border-accent/50 bg-raised text-accent',
        variant === 'danger' && 'bg-error text-ink',
        // Extra classes passed in by the parent
        className,
      )}
      {...props}
    />
  );
}

export default Button;
