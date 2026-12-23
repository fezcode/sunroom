import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/*
 * The Sunroom pill: fully round, small and semibold. Neutral sits on paper,
 * the app colours use their tint with readable ink, light sits on a tint or a
 * colour field. One colour per surface; danger is for errors only.
 */
const badgeVariants = cva(
  [
    'inline-flex w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap',
    'rounded-full px-3 py-1 font-sans text-[13px] leading-tight font-semibold',
    'transition-colors duration-200 ease-day',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-3.5',
  ],
  {
    variants: {
      variant: {
        neutral: 'bg-wash text-ink [a&]:hover:bg-wash-strong',
        accent: 'bg-accent-tint text-accent-ink',
        terra: 'bg-terra-tint text-terra-ink',
        sage: 'bg-sage-tint text-sage-ink',
        brass: 'bg-brass-tint text-brass-ink',
        indigo: 'bg-indigo-tint text-indigo-ink',
        blue: 'bg-blue-tint text-blue-ink',
        danger: 'bg-danger-tint text-danger-ink',
        ink: 'bg-ink text-on-ink',
        light: 'bg-panel/70 text-ink',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & {
    /** Render the child element (e.g. a link) with badge styles. */
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'span';
  return (
    <Comp
      data-slot="badge"
      data-variant={variant ?? 'neutral'}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
