import * as React from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';

import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';

/*
 * A white card with a search field on top and a list of commands under it.
 * Typing filters the list, arrow keys move the soft wash, Enter runs the
 * highlighted command. CommandDialog puts the same palette in a dialog.
 * Give Command a `label` so the search field has an accessible name.
 */
function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn('flex size-full flex-col overflow-hidden rounded-card bg-panel text-ink', className)}
      {...props}
    />
  );
}

function CommandDialog({
  title = 'Command palette',
  description = 'Search for a page or an action to run.',
  className,
  showClose = false,
  loop = true,
  shouldFilter,
  filter,
  contentProps,
  children,
  ...props
}: React.ComponentProps<typeof Dialog> &
  Pick<React.ComponentProps<typeof CommandPrimitive>, 'shouldFilter' | 'filter'> & {
  /** Read by screen readers; also names the search field. */
  title?: string;
  /** Read by screen readers. */
  description?: string;
  className?: string;
  /** Show the round close button in the corner. */
  showClose?: boolean;
  /** Arrow keys wrap around at the ends of the list. */
  loop?: boolean;
  /** Props for the dialog's content, e.g. onEscapeKeyDown. */
  contentProps?: Omit<React.ComponentProps<typeof DialogContent>, 'children' | 'className' | 'showClose'>;
}) {
  return (
    <Dialog {...props}>
      <DialogContent
        {...contentProps}
        data-slot="command-dialog"
        showClose={showClose}
        className={cn('top-[18%] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-tile p-0 sm:p-0', className)}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        <Command label={title} loop={loop} shouldFilter={shouldFilter} filter={filter} className="rounded-none">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div
      data-slot="command-input-wrapper"
      className={cn(
        'flex h-12 shrink-0 items-center gap-2.5 border-b border-line px-4',
        // The field is borderless; its focus shows as an ink line under it instead of an outline.
        'transition-shadow duration-200 ease-day has-[input:focus-visible]:shadow-[inset_0_-2px_0_var(--ink)]',
      )}
    >
      <MagnifyingGlassIcon aria-hidden weight="bold" className="size-[18px] shrink-0 text-soft" />
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn(
          'h-full w-full min-w-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-soft',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
    </div>
  );
}

function CommandList({ className, label = 'Suggestions', ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      label={label}
      className={cn('max-h-80 scroll-py-1.5 overflow-x-hidden overflow-y-auto overscroll-contain p-1.5', className)}
      {...props}
    />
  );
}

function CommandEmpty({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn('py-8 text-center text-[15px] text-soft', className)}
      {...props}
    />
  );
}

function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        'overflow-hidden text-ink',
        '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1',
        '[&_[cmdk-group-heading]]:text-[13px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-soft',
        className,
      )}
      {...props}
    />
  );
}

function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        'relative flex cursor-pointer items-center gap-2.5 rounded-small px-3 py-2.5 text-[15px] leading-snug select-none',
        'transition-colors duration-150 ease-day',
        'data-[selected=true]:bg-wash',
        'data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
        '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-[1.1em]',
        '[&_svg:not([class*=text-])]:text-soft',
        className,
      )}
      {...props}
    />
  );
}

function CommandShortcut({ className, ...props }: React.ComponentProps<'kbd'>) {
  return <Kbd data-slot="command-shortcut" className={cn('ml-auto', className)} {...props} />;
}

function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      // Decorative: group headings already tell the groups apart.
      aria-hidden
      className={cn('-mx-1.5 my-1.5 h-px bg-line', className)}
      {...props}
    />
  );
}

export {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
};
