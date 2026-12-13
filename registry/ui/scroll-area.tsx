import * as React from 'react';
import { ScrollArea as ScrollAreaPrimitive } from 'radix-ui';

import { cn } from '@/lib/utils';

/*
 * A scrolling box with slim, rounded scrollbars that look the same everywhere:
 * a soft wash thumb that darkens under the pointer. Native scrolling, wheel,
 * touch and keyboard all keep working. Give the area a height (or max height).
 * A vertical bar is included and content keeps to the area's width, so text
 * wraps and truncates. For wide content set orientation="horizontal" (or
 * "both") and add <ScrollBar orientation="horizontal" />.
 */
function ScrollArea({
  className,
  children,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  /** Which way content may overflow. `vertical` keeps content to the area's width. */
  orientation?: 'vertical' | 'horizontal' | 'both';
}) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      data-orientation={orientation}
      className={cn('relative overflow-hidden', className)}
      {...props}
    >
      {/* Focusable so keyboard users can scroll it (axe: scrollable-region-focusable). */}
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        tabIndex={0}
        className={cn(
          'size-full rounded-[inherit] focus-visible:outline-offset-[-3px]',
          // Radix lays the content out as a table, which grows to fit its text; as a
          // block it keeps the viewport's width.
          orientation === 'vertical' && '[&>div]:block!',
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" />
    </ScrollAreaPrimitive.Root>
  );
}

function ScrollBar({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.Scrollbar>) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        'flex touch-none p-0.5 transition-colors duration-200 ease-day select-none',
        orientation === 'vertical' && 'h-full w-2.5',
        orientation === 'horizontal' && 'h-2.5 w-full flex-col',
        className,
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-wash-strong transition-colors duration-200 ease-day hover:bg-soft/45 active:bg-soft/60"
      />
    </ScrollAreaPrimitive.Scrollbar>
  );
}

export { ScrollArea, ScrollBar };
