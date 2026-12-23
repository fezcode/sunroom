import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/*
 * An inline notice on a soft tint, one colour per notice. Only danger
 * interrupts screen readers (role="alert"); everything else is a polite
 * status. Pass an icon to lead the text.
 */
const alertVariants = cva('flex w-full items-start gap-3.5 rounded-card p-5 text-[15px]', {
  variants: {
    variant: {
      neutral: 'bg-sunken text-ink',
      accent: 'bg-accent-tint text-accent-ink',
      terra: 'bg-terra-tint text-terra-ink',
      sage: 'bg-sage-tint text-sage-ink',
      brass: 'bg-brass-tint text-brass-ink',
      indigo: 'bg-indigo-tint text-indigo-ink',
      blue: 'bg-blue-tint text-blue-ink',
      danger: 'bg-danger-tint text-danger-ink',
    },
  },
  defaultVariants: { variant: 'neutral' },
});

function Alert({
  className,
  variant,
  icon,
  role,
  children,
  ...props
}: React.ComponentProps<'div'> &
  VariantProps<typeof alertVariants> & {
    /** A leading icon, e.g. <InfoIcon />. Decorative: it is hidden from screen readers. */
    icon?: React.ReactNode;
  }) {
  return (
    <div
      data-slot="alert"
      data-variant={variant ?? 'neutral'}
      role={role ?? (variant === 'danger' ? 'alert' : 'status')}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {icon ? (
        <span
          data-slot="alert-icon"
          aria-hidden="true"
          className="flex h-[1.55em] shrink-0 items-center [&_svg]:pointer-events-none [&_svg:not([class*=size-])]:size-5"
        >
          {icon}
        </span>
      ) : null}
      <div data-slot="alert-body" className="grid min-w-0 flex-1 gap-1">
        {children}
      </div>
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-title" className={cn('leading-snug font-semibold', className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn('leading-relaxed [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4', className)}
      {...props}
    />
  );
}

export { Alert, AlertDescription, AlertTitle, alertVariants };
