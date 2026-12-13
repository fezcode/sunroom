import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

/*
 * An input with things attached: icons, text, small buttons. InputGroup is the
 * white rounded box with the fine line; while its input has focus the whole
 * box takes the accent line and outline. Addons sit inline (start or end) or
 * as a row above or below (block-start, block-end); clicking an addon's
 * empty space or text focuses the input.
 *
 *   <InputGroup>
 *     <InputGroupAddon><MagnifyingGlassIcon /></InputGroupAddon>
 *     <InputGroupInput placeholder="Search tasks" />
 *   </InputGroup>
 */
function InputGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        'group/input-group relative flex w-full min-w-0 items-center rounded-control bg-panel text-ink',
        'shadow-[inset_0_0_0_1.5px_var(--line)] transition-[box-shadow,background-color] duration-200 ease-day',
        'h-11 has-[>textarea]:h-auto',
        'has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-start]]:items-stretch',
        'has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-end]]:items-stretch',
        // In a column the textarea's height is its own (rows, or a height set while typing).
        'has-[>[data-align=block-start]]:[&>textarea]:flex-none has-[>[data-align=block-end]]:[&>textarea]:flex-none',
        'has-[>[data-align=inline-start]]:[&>input]:pl-2 has-[>[data-align=inline-end]]:[&>input]:pr-2',
        'has-[[data-slot=input-group-control]:focus-visible]:shadow-[inset_0_0_0_1.5px_var(--accent)]',
        'has-[[data-slot=input-group-control]:focus-visible]:outline-2 has-[[data-slot=input-group-control]:focus-visible]:outline-offset-2 has-[[data-slot=input-group-control]:focus-visible]:outline-accent',
        'has-[[data-slot=input-group-control][aria-invalid=true]]:shadow-[inset_0_0_0_1.5px_var(--danger)]',
        'has-[[data-slot=input-group-control][aria-invalid=true]:focus-visible]:shadow-[inset_0_0_0_1.5px_var(--danger)] has-[[data-slot=input-group-control][aria-invalid=true]:focus-visible]:outline-danger',
        'has-[[data-slot=input-group-control]:disabled]:bg-sunken has-[[data-slot=input-group-control]:disabled]:opacity-60',
        className,
      )}
      {...props}
    />
  );
}

const inputGroupAddonVariants = cva(
  [
    'flex cursor-text items-center gap-2 text-[15px] text-soft select-none',
    '[&>svg]:pointer-events-none [&>svg:not([class*=size-])]:size-[18px]',
    'group-has-[[data-slot=input-group-control]:disabled]/input-group:cursor-not-allowed',
  ],
  {
    variants: {
      align: {
        'inline-start': 'order-first h-full justify-center pl-4 has-[>button]:pl-1',
        'inline-end': 'order-last h-full justify-center pr-4 has-[>button]:pr-1',
        'block-start': 'order-first w-full justify-start px-4 pt-3',
        'block-end': 'order-last w-full justify-start px-4 pb-3',
      },
    },
    defaultVariants: { align: 'inline-start' },
  },
);

function InputGroupAddon({
  className,
  align = 'inline-start',
  onClick,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // Controls inside the addon keep their own clicks.
        if ((event.target as Element).closest('button, a, input, select, textarea, [role=button]')) return;
        event.currentTarget.parentElement
          ?.querySelector<HTMLElement>('[data-slot=input-group-control]')
          ?.focus();
      }}
      {...props}
    />
  );
}

const inputGroupButtonVariants = cva('gap-1.5 hover:translate-y-0 active:scale-100', {
  variants: {
    size: {
      xs: 'h-8 rounded-small px-2.5 text-[13px]',
      sm: 'h-9 rounded-small px-3.5 text-sm',
      'icon-xs': 'size-8 rounded-small p-0',
      'icon-sm': 'size-9 rounded-small p-0',
    },
  },
  defaultVariants: { size: 'xs' },
});

function InputGroupButton({
  className,
  size = 'xs',
  variant = 'quiet',
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'size'> & VariantProps<typeof inputGroupButtonVariants>) {
  return (
    <Button
      data-slot="input-group-button"
      data-size={size}
      variant={variant}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  );
}

function InputGroupText({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="input-group-text"
      className={cn(
        'flex items-center gap-2 text-[15px] text-soft',
        '[&_svg]:pointer-events-none [&_svg:not([class*=size-])]:size-[18px]',
        className,
      )}
      {...props}
    />
  );
}

/* The group draws the line, focus and invalid states, so the control drops its own. */
const CONTROL_RESET = [
  'flex-1 rounded-none bg-transparent shadow-none',
  'focus-visible:shadow-none focus-visible:outline-none',
  'aria-invalid:shadow-none aria-invalid:focus-visible:shadow-none',
  'disabled:bg-transparent disabled:opacity-100',
];

function InputGroupInput({ className, ...props }: React.ComponentProps<'input'>) {
  return <Input data-slot="input-group-control" className={cn(CONTROL_RESET, 'h-11', className)} {...props} />;
}

function InputGroupTextarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn(CONTROL_RESET, 'min-h-24 resize-none py-3', className)}
      {...props}
    />
  );
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  inputGroupAddonVariants,
  inputGroupButtonVariants,
};
