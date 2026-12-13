import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/*
 * Buttons say what they do. Ink is the primary action; quiet sits on paper;
 * light sits on a tint or a colour field; accent uses the subtree's app colour;
 * ghost has no surface until the pointer is on it (toolbars, rows, icon buttons).
 * A soft lift on hover, a small press on click, nothing more.
 */
const buttonVariants = cva(
  [
    'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap',
    'font-sans font-semibold leading-none select-none cursor-pointer',
    'transition-[transform,background-color,color,box-shadow] duration-200 ease-day',
    'hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-[1.15em]',
    '[-webkit-tap-highlight-color:transparent]',
  ],
  {
    variants: {
      variant: {
        ink: 'bg-ink text-on-ink hover:bg-ink-hover',
        quiet: 'bg-wash text-ink hover:bg-wash-strong',
        light: 'bg-panel text-ink hover:bg-sunken',
        accent: 'bg-accent text-on-ink hover:brightness-110',
        ghost: 'bg-transparent text-ink hover:bg-wash',
        outline: 'bg-transparent text-ink shadow-[inset_0_0_0_1.5px_var(--line)] hover:bg-wash',
        danger: 'bg-danger text-on-ink hover:brightness-110',
        link: 'h-auto bg-transparent p-0 text-ink underline-offset-4 hover:translate-y-0 hover:underline',
      },
      size: {
        sm: 'h-9 rounded-small px-3.5 text-sm',
        md: 'h-11 rounded-control px-5 text-[15px]',
        lg: 'h-13 rounded-control px-6 text-base',
        icon: 'size-11 rounded-control',
        'icon-sm': 'size-9 rounded-small',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0' }],
    defaultVariants: { variant: 'ink', size: 'md' },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (e.g. a link) with button styles. */
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      // A plain <button> defaults to "submit" inside forms; be explicit.
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
