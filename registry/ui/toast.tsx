import * as React from 'react';
import { Toast as ToastPrimitive } from 'radix-ui';
import { XIcon } from '@phosphor-icons/react';

import { cn } from '@/lib/utils';

/*
 * Quiet notifications in the bottom-right corner (or wherever `position` puts
 * them). Render <Toaster /> once near the root, then call toast(), toast.success() or toast.error() from anywhere.
 * At most three show at a time; each eases in, waits five seconds (paused while
 * hovered or focused), and can be swiped away to the right.
 */

type ToastVariant = 'default' | 'success' | 'error';

type ToastAction = {
  /** The button's text; also what screen readers hear as the alternative. */
  label: string;
  onClick: () => void;
};

type ToastOptions = {
  /** Reuse an id to replace a toast that is already showing. */
  id?: string;
  description?: React.ReactNode;
  action?: ToastAction;
  /** Milliseconds before it closes. Defaults to the Toaster's duration (5000). */
  duration?: number;
};

type ToastItem = Omit<ToastOptions, 'id'> & {
  id: string;
  title: React.ReactNode;
  variant: ToastVariant;
  open: boolean;
};

const VISIBLE_LIMIT = 3;
// Long enough for the closing animation to finish before the toast is dropped.
const REMOVE_DELAY = 400;

/* A tiny store outside React, so toast() works from any module. */
let items: ToastItem[] = [];
let counter = 0;
const listeners = new Set<() => void>();

function setItems(next: ToastItem[]) {
  items = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return items;
}

function scheduleRemove(id: string) {
  setTimeout(() => setItems(items.filter((t) => t.id !== id || t.open)), REMOVE_DELAY);
}

function show(variant: ToastVariant, title: React.ReactNode, options: ToastOptions = {}) {
  const { id: givenId, ...rest } = options;
  const id = givenId ?? `toast-${++counter}`;
  const next: ToastItem[] = [...items.filter((t) => t.id !== id), { ...rest, id, title, variant, open: true }];
  // Only the newest few stay open; older ones step aside.
  let open = next.filter((t) => t.open).length;
  setItems(
    next.map((t) => {
      if (open > VISIBLE_LIMIT && t.open) {
        open--;
        scheduleRemove(t.id);
        return { ...t, open: false };
      }
      return t;
    }),
  );
  return id;
}

function dismiss(id?: string) {
  let changed = false;
  const next = items.map((t): ToastItem => {
    if (t.open && (id === undefined || t.id === id)) {
      changed = true;
      scheduleRemove(t.id);
      return { ...t, open: false };
    }
    return t;
  });
  if (changed) setItems(next);
}

/** Show a notification. Returns its id. */
const toast = Object.assign(
  (title: React.ReactNode, options?: ToastOptions) => show('default', title, options),
  {
    /** A notification with a sage dot, for things that worked. */
    success: (title: React.ReactNode, options?: ToastOptions) => show('success', title, options),
    /** A notification with a danger dot, announced right away. */
    error: (title: React.ReactNode, options?: ToastOptions) => show('error', title, options),
    /** Close one toast by id, or all of them. */
    dismiss,
  },
);

function ToastCard({ item }: { item: ToastItem }) {
  const { id, title, description, action, duration, variant, open } = item;
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      data-variant={variant}
      open={open}
      onOpenChange={(next) => {
        if (!next) dismiss(id);
      }}
      duration={duration}
      type={variant === 'error' ? 'foreground' : 'background'}
      className={cn(
        'pointer-events-auto relative flex w-full items-start gap-3 rounded-card bg-panel py-3.5 pr-3 pl-5 text-ink shadow-pop',
        'data-[state=open]:animate-day-in data-[state=closed]:animate-day-out',
        'data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:translate-y-[var(--radix-toast-swipe-move-y)]',
        'data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:translate-y-0 data-[swipe=cancel]:transition-[translate] data-[swipe=cancel]:duration-200 data-[swipe=cancel]:ease-day',
        'data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=end]:translate-y-[var(--radix-toast-swipe-end-y)]',
        'data-[swipe=end]:animate-day-fade-out',
      )}
    >
      {variant !== 'default' && (
        <span
          data-slot="toast-dot"
          aria-hidden="true"
          className={cn('mt-2 size-2.5 shrink-0 rounded-full', variant === 'success' ? 'bg-sage' : 'bg-danger')}
        />
      )}
      <div className="grid min-w-0 flex-1 gap-0.5 py-0.5">
        <ToastPrimitive.Title data-slot="toast-title" className="text-[15px] leading-snug font-semibold">
          {title}
        </ToastPrimitive.Title>
        {description ? (
          <ToastPrimitive.Description data-slot="toast-description" className="text-sm text-soft">
            {description}
          </ToastPrimitive.Description>
        ) : null}
      </div>
      {action && (
        <ToastPrimitive.Action
          data-slot="toast-action"
          altText={action.label}
          onClick={action.onClick}
          className={cn(
            'inline-flex h-9 shrink-0 cursor-pointer items-center rounded-small bg-wash px-3.5 text-sm font-semibold',
            'transition-colors hover:bg-wash-strong',
          )}
        >
          {action.label}
        </ToastPrimitive.Action>
      )}
      <ToastPrimitive.Close
        data-slot="toast-close"
        className={cn(
          'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full',
          'text-soft transition-colors hover:bg-wash hover:text-ink',
        )}
      >
        <XIcon weight="bold" className="size-4" />
        <span className="sr-only">Dismiss</span>
      </ToastPrimitive.Close>
    </ToastPrimitive.Root>
  );
}

type ToastPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

const toasterPositions: Record<ToastPosition, string> = {
  'top-left': 'top-0 left-0',
  'top-center': 'top-0 left-1/2 -translate-x-1/2',
  'top-right': 'top-0 right-0',
  'bottom-left': 'bottom-0 left-0',
  'bottom-center': 'bottom-0 left-1/2 -translate-x-1/2',
  'bottom-right': 'right-0 bottom-0',
};

// Toasts leave towards the nearest edge.
const toasterSwipe: Record<ToastPosition, 'left' | 'right' | 'up' | 'down'> = {
  'top-left': 'left',
  'top-center': 'up',
  'top-right': 'right',
  'bottom-left': 'left',
  'bottom-center': 'down',
  'bottom-right': 'right',
};

function Toaster({
  className,
  duration = 5000,
  position = 'bottom-right',
  swipeDirection = toasterSwipe[position],
  ...props
}: React.ComponentProps<typeof ToastPrimitive.Viewport> &
  Pick<React.ComponentProps<typeof ToastPrimitive.Provider>, 'duration' | 'swipeDirection'> & {
    /** The corner or edge the stack sits at. */
    position?: ToastPosition;
  }) {
  const toasts = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return (
    <ToastPrimitive.Provider duration={duration} swipeDirection={swipeDirection} label="Notification">
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
      <ToastPrimitive.Viewport
        data-slot="toaster"
        data-position={position}
        className={cn(
          toasterPositions[position],
          'fixed z-[100] m-0 flex max-h-screen w-full list-none flex-col gap-3 p-4 outline-none',
          'sm:max-w-sm sm:p-6',
          className,
        )}
        {...props}
      />
    </ToastPrimitive.Provider>
  );
}

export { Toaster, toast };
export type { ToastAction, ToastOptions, ToastPosition, ToastVariant };
