import * as React from 'react';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

/*
 * Prose styles rendered Markdown or HTML you don't control in Sunroom: display
 * headings with tight tracking, 17px Inter at a relaxed 1.7, ink links with an
 * accent underline, accent list markers, a terra rule on quotes, code on a
 * sunken chip and code blocks in ink. Everything is a descendant selector on
 * the wrapper, so no stylesheet is needed. size="compact" is the same type at
 * 15px with tighter spacing, for notes and comments in panels.
 *
 * H1, H2, H3, Lead and Muted are the same type as single pieces, for pages you
 * write yourself.
 */
const prose = [
  'max-w-[68ch] font-sans text-[17px] leading-[1.7] text-ink',
  '[&>:first-child]:mt-0 [&>:last-child]:mb-0',

  // Headings
  '[&_:is(h1,h2,h3,h4)]:font-display [&_:is(h1,h2,h3,h4)]:font-bold [&_:is(h1,h2,h3,h4)]:text-ink',
  '[&_:is(h1,h2,h3,h4)]:leading-[1.12] [&_:is(h1,h2,h3,h4)]:tracking-display [&_:is(h1,h2,h3,h4)]:text-balance',
  '[&_h1]:mt-0 [&_h1]:mb-6 [&_h1]:text-[40px]',
  '[&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:text-[30px]',
  '[&_h3]:mt-9 [&_h3]:mb-3 [&_h3]:text-[23px]',
  '[&_h4]:mt-7 [&_h4]:mb-2 [&_h4]:text-[19px] [&_h4]:tracking-[-0.02em]',

  // Text
  '[&_p]:my-5 [&_p]:text-pretty',
  '[&_strong]:font-semibold [&_strong]:text-ink',
  '[&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:decoration-accent [&_a]:decoration-2 [&_a]:underline-offset-4',
  '[&_a]:transition-[text-decoration-color] [&_a]:duration-200 [&_a:hover]:decoration-ink',

  // Lists
  '[&_ul]:my-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:pl-6',
  '[&_li]:my-1.5 [&_li]:pl-1.5 [&_li::marker]:text-accent [&_ol>li::marker]:font-semibold',
  '[&_li>:is(ul,ol)]:my-1.5',

  // Quotes
  '[&_blockquote]:my-7 [&_blockquote]:border-l-4 [&_blockquote]:border-terra [&_blockquote]:pl-5',
  '[&_blockquote]:text-[19px] [&_blockquote]:leading-[1.6] [&_blockquote]:text-ink/80',

  // Code
  '[&_code]:rounded-[6px] [&_code]:bg-sunken [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.86em]',
  '[&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-card [&_pre]:bg-ink [&_pre]:p-5',
  '[&_pre]:text-[14px] [&_pre]:leading-[1.65] [&_pre]:text-on-ink',
  '[&_pre_code]:rounded-none [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[length:inherit] [&_pre_code]:text-inherit',

  // Tables
  // Tables scroll on their own instead of widening the page.
  '[&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto',
  '[&_table]:my-7 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[15px] [&_table]:leading-snug',
  '[&_th]:border-b [&_th]:border-line [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-left [&_th]:font-semibold',
  '[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top',

  // Rules, images, figures
  '[&_hr]:my-10 [&_hr]:h-px [&_hr]:border-0 [&_hr]:bg-line',
  '[&_img]:my-7 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-card',
  '[&_figure]:my-7 [&_figure_img]:my-0 [&_figcaption]:mt-2.5 [&_figcaption]:text-sm [&_figcaption]:text-soft',
];

const proseCompact = [
  'text-[15px] leading-relaxed',
  '[&_h1]:mb-3 [&_h1]:text-[24px] [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-[20px]',
  '[&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-[17px] [&_h4]:mt-4 [&_h4]:text-[15px]',
  '[&_p]:my-3 [&_ul]:my-3 [&_ol]:my-3 [&_li]:my-1',
  '[&_blockquote]:my-4 [&_blockquote]:text-[15px] [&_pre]:my-4 [&_pre]:p-4 [&_pre]:text-[13px]',
  '[&_table]:my-4 [&_table]:text-sm [&_hr]:my-6 [&_img]:my-4 [&_figure]:my-4',
];

function Prose({
  className,
  asChild = false,
  size = 'default',
  ...props
}: React.ComponentProps<'div'> & {
  /** `compact` is 15px with tighter spacing, for notes and comments in panels. */
  size?: 'default' | 'compact';
  /** Render your own element (e.g. an article) with prose styles. */
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot.Root : 'div';
  return (
    <Comp
      data-slot="prose"
      data-size={size}
      className={cn('min-w-0 max-w-full', prose, size === 'compact' && proseCompact, className)}
      {...props}
    />
  );
}

function H1({ className, ...props }: React.ComponentProps<'h1'>) {
  return (
    <h1
      data-slot="h1"
      className={cn(
        'font-display text-[length:clamp(36px,5vw,52px)] leading-[1.04] font-bold tracking-display text-balance',
        className,
      )}
      {...props}
    />
  );
}

function H2({ className, ...props }: React.ComponentProps<'h2'>) {
  return (
    <h2
      data-slot="h2"
      className={cn('font-display text-[32px] leading-[1.1] font-bold tracking-display text-balance', className)}
      {...props}
    />
  );
}

function H3({ className, ...props }: React.ComponentProps<'h3'>) {
  return (
    <h3
      data-slot="h3"
      className={cn('font-display text-[24px] leading-[1.15] font-bold tracking-display text-balance', className)}
      {...props}
    />
  );
}

function Lead({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p data-slot="lead" className={cn('text-[20px] leading-[1.55] text-soft text-pretty', className)} {...props} />
  );
}

function Muted({ className, ...props }: React.ComponentProps<'p'>) {
  return <p data-slot="muted" className={cn('text-sm leading-snug text-soft', className)} {...props} />;
}

export { H1, H2, H3, Lead, Muted, Prose };
