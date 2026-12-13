import * as React from 'react';
import { ContextMenu as ContextMenuPrimitive } from 'radix-ui';
import { CaretRightIcon, CheckIcon, CircleIcon } from '@phosphor-icons/react';

import { cn } from '@/lib/utils';

/*
 * The dropdown menu's white card, opened with a right-click (or a long press,
 * or the keyboard's menu key) where the pointer is. Same rows, same keys:
 * arrows move, typing jumps, Escape closes.
 */
const menuSurface = [
  'z-50 min-w-48 overflow-x-hidden overflow-y-auto rounded-card bg-panel p-1.5 text-ink shadow-pop outline-none',
  'data-[state=open]:animate-day-in data-[state=closed]:animate-day-out',
];

const menuRow = [
  'relative flex cursor-pointer items-center gap-2.5 rounded-small px-3 py-2 text-[15px] leading-snug select-none',
  'transition-colors duration-150 ease-day focus-visible:outline-offset-[-3px]',
  'data-[highlighted]:bg-wash',
  'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
  '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-[1.1em]',
];

function ContextMenu(props: React.ComponentProps<typeof ContextMenuPrimitive.Root>) {
  return <ContextMenuPrimitive.Root data-slot="context-menu" {...props} />;
}

function ContextMenuTrigger({
  longPress = true,
  onPointerDown,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Trigger> & {
  /** Open on a long press with a finger or pen. Turn off where a held finger drags something. */
  longPress?: boolean;
}) {
  return (
    <ContextMenuPrimitive.Trigger
      data-slot="context-menu-trigger"
      onPointerDown={(event) => {
        onPointerDown?.(event);
        // Radix skips its long-press timer when the event is already handled.
        if (!longPress && event.pointerType !== 'mouse') event.preventDefault();
      }}
      {...props}
    />
  );
}

function ContextMenuPortal(props: React.ComponentProps<typeof ContextMenuPrimitive.Portal>) {
  return <ContextMenuPrimitive.Portal data-slot="context-menu-portal" {...props} />;
}

function ContextMenuContent({ className, ...props }: React.ComponentProps<typeof ContextMenuPrimitive.Content>) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Content
        data-slot="context-menu-content"
        className={cn(
          menuSurface,
          'max-h-[var(--radix-context-menu-content-available-height)]',
          'origin-[var(--radix-context-menu-content-transform-origin)]',
          className,
        )}
        {...props}
      />
    </ContextMenuPrimitive.Portal>
  );
}

function ContextMenuGroup(props: React.ComponentProps<typeof ContextMenuPrimitive.Group>) {
  return <ContextMenuPrimitive.Group data-slot="context-menu-group" {...props} />;
}

function ContextMenuItem({
  className,
  inset,
  variant = 'default',
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Item> & {
  /** Line the text up with checkbox and radio items. */
  inset?: boolean;
  /** `danger` for destructive actions such as delete. */
  variant?: 'default' | 'danger';
}) {
  return (
    <ContextMenuPrimitive.Item
      data-slot="context-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        menuRow,
        'data-[inset=true]:pl-9',
        'data-[variant=danger]:text-danger-ink data-[variant=danger]:data-[highlighted]:bg-danger-tint',
        className,
      )}
      {...props}
    />
  );
}

function ContextMenuCheckboxItem({
  className,
  children,
  checked,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.CheckboxItem>) {
  return (
    <ContextMenuPrimitive.CheckboxItem
      data-slot="context-menu-checkbox-item"
      checked={checked}
      className={cn(menuRow, 'pl-9', className)}
      {...props}
    >
      <span className="pointer-events-none absolute left-3 flex size-4 items-center justify-center">
        <ContextMenuPrimitive.ItemIndicator>
          <CheckIcon weight="bold" className="size-4 text-accent" />
        </ContextMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.CheckboxItem>
  );
}

function ContextMenuRadioGroup(props: React.ComponentProps<typeof ContextMenuPrimitive.RadioGroup>) {
  return <ContextMenuPrimitive.RadioGroup data-slot="context-menu-radio-group" {...props} />;
}

function ContextMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.RadioItem>) {
  return (
    <ContextMenuPrimitive.RadioItem
      data-slot="context-menu-radio-item"
      className={cn(menuRow, 'pl-9', className)}
      {...props}
    >
      <span className="pointer-events-none absolute left-3 flex size-4 items-center justify-center">
        <ContextMenuPrimitive.ItemIndicator>
          <CircleIcon weight="fill" className="size-2.5 text-accent" />
        </ContextMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.RadioItem>
  );
}

function ContextMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Label> & {
  /** Line the label up with checkbox and radio items. */
  inset?: boolean;
}) {
  return (
    <ContextMenuPrimitive.Label
      data-slot="context-menu-label"
      data-inset={inset}
      className={cn('px-3 pt-2 pb-1 text-[13px] font-semibold text-soft data-[inset=true]:pl-9', className)}
      {...props}
    />
  );
}

function ContextMenuSeparator({ className, ...props }: React.ComponentProps<typeof ContextMenuPrimitive.Separator>) {
  return (
    <ContextMenuPrimitive.Separator
      data-slot="context-menu-separator"
      className={cn('-mx-1.5 my-1.5 h-px bg-line', className)}
      {...props}
    />
  );
}

function ContextMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span data-slot="context-menu-shortcut" className={cn('ml-auto pl-4 text-[13px] text-soft', className)} {...props} />
  );
}

function ContextMenuSub(props: React.ComponentProps<typeof ContextMenuPrimitive.Sub>) {
  return <ContextMenuPrimitive.Sub data-slot="context-menu-sub" {...props} />;
}

function ContextMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.SubTrigger> & {
  /** Line the text up with checkbox and radio items. */
  inset?: boolean;
}) {
  return (
    <ContextMenuPrimitive.SubTrigger
      data-slot="context-menu-sub-trigger"
      data-inset={inset}
      className={cn(menuRow, 'data-[inset=true]:pl-9 data-[state=open]:bg-wash', className)}
      {...props}
    >
      {children}
      <CaretRightIcon weight="bold" className="ml-auto size-3.5 text-soft" />
    </ContextMenuPrimitive.SubTrigger>
  );
}

function ContextMenuSubContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.SubContent>) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.SubContent
        data-slot="context-menu-sub-content"
        sideOffset={sideOffset}
        className={cn(menuSurface, 'origin-[var(--radix-context-menu-content-transform-origin)]', className)}
        {...props}
      />
    </ContextMenuPrimitive.Portal>
  );
}

export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
};
