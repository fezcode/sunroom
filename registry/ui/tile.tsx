import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/*
 * The signature Sunroom tile: one app, one colour. A big soft block in the
 * app's tint with a pill, a large display title and a short line of copy.
 *
 * It sets --tile-tint, --tile-tone and --tile-ink so children can follow the
 * tone, e.g. abstract shapes behind the text: text-(color:--tile-tone) with
 * fill="currentColor", placed absolute with -z-10 (the tile isolates them).
 * As a link (asChild) it lifts slowly on hover.
 */
const tileVariants = cva(
  [
    'relative isolate flex flex-col gap-3 overflow-hidden rounded-tile',
    'bg-(color:--tile-tint) p-[clamp(24px,3.4vw,40px)] text-ink no-underline',
    'transition-transform duration-500 ease-day [a&]:hover:-translate-y-1',
  ],
  {
    variants: {
      tone: {
        terra: '[--tile-tint:var(--terra-tint)] [--tile-tone:var(--terra)] [--tile-ink:var(--terra-ink)]',
        sage: '[--tile-tint:var(--sage-tint)] [--tile-tone:var(--sage)] [--tile-ink:var(--sage-ink)]',
        brass: '[--tile-tint:var(--brass-tint)] [--tile-tone:var(--brass-deep)] [--tile-ink:var(--brass-ink)]',
        indigo: '[--tile-tint:var(--indigo-tint)] [--tile-tone:var(--indigo)] [--tile-ink:var(--indigo-ink)]',
        blue: '[--tile-tint:var(--blue-tint)] [--tile-tone:var(--blue)] [--tile-ink:var(--blue-ink)]',
        neutral: '[--tile-tint:var(--sunken)] [--tile-tone:var(--soft)] [--tile-ink:var(--ink)]',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

type TileTone = NonNullable<VariantProps<typeof tileVariants>['tone']>;

function Tile({
  className,
  tone,
  asChild = false,
  ...props
}: React.ComponentProps<'div'> &
  VariantProps<typeof tileVariants> & {
    /** Render the child element (usually a link) as the tile. */
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'div';
  return (
    <Comp
      data-slot="tile"
      data-tone={tone ?? 'neutral'}
      className={cn(tileVariants({ tone }), className)}
      {...props}
    />
  );
}

function TilePill({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="tile-pill"
      className={cn(
        'self-start rounded-full bg-panel/70 px-3 py-1.5 text-[13px] leading-tight font-semibold text-(color:--tile-ink)',
        className,
      )}
      {...props}
    />
  );
}

function TileTitle({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<'h3'> & {
  /** Render your own heading level instead of the default h3. */
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot.Root : 'h3';
  return (
    <Comp
      data-slot="tile-title"
      className={cn(
        'mt-1 font-display text-[length:clamp(32px,3.6vw,50px)] leading-none font-bold tracking-[-0.035em] text-balance',
        className,
      )}
      {...props}
    />
  );
}

function TileDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p data-slot="tile-description" className={cn('max-w-[36ch] text-ink/80 text-pretty', className)} {...props} />
  );
}

export { Tile, TileDescription, TilePill, TileTitle, tileVariants, type TileTone };
