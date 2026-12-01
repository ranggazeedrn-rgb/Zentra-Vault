import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'default' | 'prod' | 'staging' | 'dev' | 'danger';

const badgeStyles: Record<BadgeVariant, string> = {
  default: 'bg-white/10 text-slate-300 border-white/10',
  prod: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  staging: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  dev: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  danger: 'bg-red-500/15 text-red-300 border-red-500/30',
};

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
        badgeStyles[variant],
        className
      )}
      {...props}
    />
  );
}
