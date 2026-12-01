import * as React from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'default' | 'secondary' | 'ghost' | 'destructive' | 'outline';
type ButtonSize = 'default' | 'sm' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  default:
    'bg-gradient-to-r from-[#1B56F0] via-[#4C87FF] to-[#7EB2FF] text-white shadow-[0_6px_20px_rgba(46,101,216,0.35)] hover:opacity-95',
  secondary:
    'bg-[#131824] text-slate-200 border border-white/10 hover:bg-[#192030]',
  outline:
    'bg-transparent text-slate-200 border border-white/15 hover:bg-white/5',
  ghost: 'bg-transparent text-slate-300 hover:bg-white/8 hover:text-white',
  destructive:
    'bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25',
};

const sizeClasses: Record<ButtonSize, string> = {
  default: 'h-10 px-4 py-2 text-sm',
  sm: 'h-8 px-3 text-xs',
  icon: 'h-8 w-8 p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
