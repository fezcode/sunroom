import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from '@phosphor-icons/react';

import { cn } from '@/lib/utils';

/*
 * A dashboard metric: a soft label, a big display number and how it moved.
 * StatIcon puts a round icon chip above the label. White by default, or one app tint. The delta reads its direction aloud
 * ("Increased by 12%"); sage means good and danger means bad, and a fall can be
 * good (fewer failed uploads), so the colour follows `trend`, not the arrow.
 */
const statVariants = cva('flex flex-col gap-2 rounded-card p-6 text-ink', {
  variants: {
    tone: {
      panel: 'bg-panel shadow-[inset_0_0_0_1px_var(--line)]',
      neutral: 'bg-sunken',
      terra: 'bg-terra-tint',
      sage: 'bg-sage-tint',
      brass: 'bg-brass-tint',
      indigo: 'bg-indigo-tint',
      blue: 'bg-blue-tint',
    },
  },
  defaultVariants: { tone: 'panel' },
});

function Stat({ className, tone, ...props }: React.ComponentProps<'div'> & VariantProps<typeof statVariants>) {
  return (
    <div data-slot="stat" data-tone={tone ?? 'panel'} className={cn(statVariants({ tone }), className)} {...props} />
  );
}

function StatIcon({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="stat-icon"
      aria-hidden="true"
      className={cn(
        'mb-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent-ink',
        '[&_svg]:pointer-events-none [&_svg:not([class*=size-])]:size-5',
        className,
      )}
      {...props}
    />
  );
}

function StatLabel({ className, ...props }: React.ComponentProps<'p'>) {
  return <p data-slot="stat-label" className={cn('text-sm leading-snug font-medium text-ink/70', className)} {...props} />;
}

function StatValue({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      data-slot="stat-value"
      className={cn(
        'font-display text-[clamp(32px,3.2vw,44px)] leading-none font-bold tracking-display tabular-nums',
        className,
      )}
      {...props}
    />
  );
}

type StatDirection = 'up' | 'down' | 'flat';
type StatTrend = 'good' | 'bad' | 'neutral';

const spokenDirection: Record<StatDirection, string> = {
  up: 'Increased by',
  down: 'Decreased by',
  flat: 'No change,',
};

const defaultTrend: Record<StatDirection, StatTrend> = { up: 'good', down: 'bad', flat: 'neutral' };

function StatDelta({
  className,
  direction = 'up',
  trend,
  children,
  ...props
}: React.ComponentProps<'p'> & {
  /** Which way the number moved. */
  direction?: StatDirection;
  /** Whether the move is good news. Defaults to up = good, down = bad. */
  trend?: StatTrend;
}) {
  const mood = trend ?? defaultTrend[direction];
  const DirectionIcon = direction === 'up' ? ArrowUpIcon : direction === 'down' ? ArrowDownIcon : MinusIcon;
  return (
    <p
      data-slot="stat-delta"
      data-direction={direction}
      data-trend={mood}
      className={cn(
        'inline-flex w-fit items-center gap-1 text-sm font-semibold tabular-nums',
        mood === 'good' && 'text-sage-ink',
        mood === 'bad' && 'text-danger-ink',
        mood === 'neutral' && 'text-soft',
        className,
      )}
      {...props}
    >
      <DirectionIcon aria-hidden weight="bold" className="size-3.5 shrink-0" />
      <span className="sr-only">{spokenDirection[direction]} </span>
      {children}
    </p>
  );
}

function StatDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p data-slot="stat-description" className={cn('text-[13px] leading-snug text-ink/70', className)} {...props} />;
}

export { Stat, StatDelta, StatDescription, StatIcon, StatLabel, StatValue, statVariants };
