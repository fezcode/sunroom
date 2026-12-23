import * as React from 'react';
import { Progress as ProgressPrimitive } from 'radix-ui';

import { cn } from '@/lib/utils';

/*
 * A round track that fills with the accent, gliding smoothly between values.
 * Exposed as a progressbar with its value; give it a name with aria-label or
 * aria-labelledby. Without a value it breathes as indeterminate. `tone` picks
 * an app colour instead of the accent; `color` takes any CSS colour.
 */
const progressTones = {
  accent: 'bg-accent',
  terra: 'bg-terra',
  sage: 'bg-sage',
  brass: 'bg-brass',
  indigo: 'bg-indigo',
  blue: 'bg-blue',
  danger: 'bg-danger',
  ink: 'bg-ink',
} as const;

function Progress({
  className,
  value,
  max = 100,
  tone = 'accent',
  color,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  /** The fill's colour. Defaults to the subtree's accent. */
  tone?: keyof typeof progressTones;
  /** Any CSS colour for the fill, e.g. a project's own colour. Wins over `tone`. */
  color?: string;
}) {
  const percent = value == null ? null : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      data-tone={color ? undefined : tone}
      value={value}
      max={max}
      className={cn('relative h-2.5 w-full overflow-hidden rounded-full bg-wash-strong', className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn(
          'size-full flex-1 rounded-full transition-transform duration-500 ease-day',
          !color && progressTones[tone],
          'data-[state=indeterminate]:animate-day-breathe data-[state=indeterminate]:opacity-60',
        )}
        style={{
          backgroundColor: color,
          transform: percent == null ? undefined : `translateX(-${100 - percent}%)`,
        }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
