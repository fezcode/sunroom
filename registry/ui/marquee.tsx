import * as React from 'react';

import { cn } from '@/lib/utils';

/*
 * Strip: the dark ink band that sends people elsewhere. Put a Marquee in it and
 * a light button after it; the marquee bleeds off the left edge.
 *
 * Marquee: a masked row of big display words that scrolls endlessly (36s
 * linear), each with a small shape bullet cycling brass circle, terra rounded
 * square and sage leaf. The items are rendered twice for a seamless loop; the
 * first copy is a real list, the second is aria-hidden and inert. It pauses on
 * hover, and prefers-reduced-motion stops it.
 */
function Strip({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="strip"
      className={cn(
        'flex items-center gap-6 overflow-hidden rounded-tile bg-ink text-on-ink',
        'p-[clamp(20px,3vw,34px)] pl-0',
        '[&>a]:shrink-0 [&>button]:shrink-0',
        className,
      )}
      {...props}
    />
  );
}

const bullets = [
  'rounded-full bg-brass',
  'rounded-[0.1em] bg-terra',
  'rounded-[50%_50%_0_50%] bg-[color-mix(in_srgb,var(--sage)_45%,var(--sage-tint))]',
];

function MarqueeList({ items, copy }: { items: React.ReactNode[]; copy: boolean }) {
  return (
    <ul
      data-slot={copy ? 'marquee-copy' : 'marquee-list'}
      aria-hidden={copy || undefined}
      inert={copy || undefined}
      className="m-0 flex shrink-0 list-none p-0"
    >
      {items.map((item, i) => (
        <li
          key={i}
          data-slot="marquee-item"
          className="pr-[0.5em] font-display text-[length:clamp(24px,2.8vw,38px)] leading-[1.1] font-bold tracking-[-0.03em] whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            data-slot="marquee-bullet"
            className={cn('mr-[0.5em] mb-[0.12em] inline-block size-[0.42em]', bullets[i % 3])}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Marquee({
  items,
  duration = 36,
  className,
  style,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  /** The words that scroll by. */
  items: React.ReactNode[];
  /** Seconds for one full loop. */
  duration?: number;
}) {
  return (
    <div
      data-slot="marquee"
      style={{ '--marquee-duration': `${duration}s`, ...style } as React.CSSProperties}
      className={cn(
        // The padding (cancelled by the margin) leaves room for descenders, which the mask would cut.
        'min-w-0 flex-1 overflow-hidden -my-1 py-1',
        '[mask-image:linear-gradient(90deg,transparent,black_8%,black_86%,transparent)]',
        className,
      )}
      {...props}
    >
      <div data-slot="marquee-track" className="flex w-max">
        <MarqueeList items={items} copy={false} />
        <MarqueeList items={items} copy />
      </div>
    </div>
  );
}

export { Marquee, Strip };
