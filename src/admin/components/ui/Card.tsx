import { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
  className?: string;
}

export function Card({ children, className = '', padded = true, ...rest }: CardProps) {
  return (
    <div
      {...rest}
      className={[
        'rounded-2xl border transition-colors',
        'bg-[var(--admin-surface)] border-[var(--admin-border)]',
        'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.08)]',
        padded ? 'p-5' : '',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}

export function GlassCard({ children, className = '', ...rest }: CardProps) {
  return (
    <div
      {...rest}
      className={[
        'rounded-2xl border backdrop-blur-xl',
        'bg-[var(--admin-glass)] border-[var(--admin-border)]',
        'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.08)]',
        'p-5',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}
