import * as React from 'react';
import { Slot } from 'radix-ui';
import { SidebarSimpleIcon } from '@phosphor-icons/react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

/*
 * The app shell's sidebar, after fezcodex Studio: a quiet sunken column with
 * the logo on top, rounded-full navigation rows and a footer. It collapses to
 * a 64px icon rail (the rows show their names in tooltips there), remembers
 * its state, and Ctrl+B (Cmd+B on a Mac) toggles it. Below 768px it becomes a
 * sheet that slides in from the left.
 *
 * Wrap the page in SidebarProvider. By default the shell fills the viewport;
 * give the provider a height (e.g. `h-[560px] min-h-0`) and the Sidebar
 * `variant="container"` to run it inside a box instead.
 */

const MOBILE_QUERY = '(max-width: 767px)';
const SHORTCUT_KEY = 'b';

type SidebarState = 'expanded' | 'collapsed';

type SidebarContextValue = {
  /** `expanded` or `collapsed` (the icon rail). */
  state: SidebarState;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Whether the mobile sheet is open. */
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  /** True below 768px, where the sidebar is a sheet. */
  isMobile: boolean;
  toggleSidebar: () => void;
  /** The id of the desktop sidebar, for aria-controls. */
  sidebarId: string;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) throw new Error('useSidebar must be used inside a SidebarProvider.');
  return context;
}

function useIsMobile() {
  const [mobile, setMobile] = React.useState(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(MOBILE_QUERY).matches,
  );
  React.useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setMobile(query.matches);
    onChange();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return mobile;
}

function readStoredOpen(key: string | false, fallback: boolean) {
  if (!key || typeof window === 'undefined') return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value === 'expanded';
  } catch {
    return fallback;
  }
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  storageKey = 'sunroom-sidebar',
  keyboardShortcut = true,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  /** Expanded on first visit (before anything is remembered). */
  defaultOpen?: boolean;
  /** Controlled expanded state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** localStorage key that remembers the state; `false` to remember nothing. */
  storageKey?: string | false;
  /** Toggle with Ctrl+B / Cmd+B. */
  keyboardShortcut?: boolean;
}) {
  const isMobile = useIsMobile();
  const sidebarId = React.useId();
  const [openMobile, setOpenMobile] = React.useState(false);
  const [openState, setOpenState] = React.useState(() => readStoredOpen(storageKey, defaultOpen));
  const open = openProp ?? openState;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, next ? 'expanded' : 'collapsed');
        } catch {
          // Storage can be unavailable (private mode, quota); the state still works.
        }
      }
    },
    [openProp, onOpenChange, storageKey],
  );

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) setOpenMobile((value) => !value);
    else setOpen(!open);
  }, [isMobile, open, setOpen]);

  React.useEffect(() => {
    if (!keyboardShortcut) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.shiftKey) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === SHORTCUT_KEY) {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardShortcut, toggleSidebar]);

  const value = React.useMemo<SidebarContextValue>(
    () => ({
      state: open ? 'expanded' : 'collapsed',
      open,
      setOpen,
      openMobile,
      setOpenMobile,
      isMobile,
      toggleSidebar,
      sidebarId,
    }),
    [open, setOpen, openMobile, isMobile, toggleSidebar, sidebarId],
  );

  return (
    <SidebarContext.Provider value={value}>
      <TooltipProvider delayDuration={0}>
        <div data-slot="sidebar-wrapper" className={cn('flex min-h-svh w-full', className)} {...props}>
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
}

function Sidebar({
  variant = 'viewport',
  mobileTitle = 'Navigation',
  className,
  children,
  ...props
}: React.ComponentProps<'aside'> & {
  /** `viewport` sticks to the window's full height; `container` fills its parent's height. */
  variant?: 'viewport' | 'container';
  /** Accessible title of the mobile sheet. */
  mobileTitle?: string;
}) {
  const { state, isMobile, openMobile, setOpenMobile, sidebarId } = useSidebar();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="w-[264px] max-w-[85vw] gap-0 overflow-hidden bg-sunken p-0 sm:p-0"
        >
          <SheetTitle className="sr-only">{mobileTitle}</SheetTitle>
          <aside
            data-slot="sidebar"
            data-mobile="true"
            className={cn('flex h-full w-full flex-col text-ink', className)}
            {...props}
          >
            {children}
          </aside>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      data-slot="sidebar"
      data-state={state}
      data-variant={variant}
      className={cn(
        'group/sidebar relative flex w-[264px] shrink-0 flex-col overflow-hidden bg-sunken text-ink',
        'transition-[width] duration-300 ease-day data-[state=collapsed]:w-16',
        variant === 'viewport' ? 'sticky top-0 h-svh' : 'h-full',
        className,
      )}
      {...props}
      id={sidebarId}
    >
      {children}
    </aside>
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn(
        'flex min-h-18 shrink-0 items-center gap-2 overflow-hidden px-[18px] py-4 whitespace-nowrap',
        className,
      )}
      {...props}
    />
  );
}

function SidebarContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-content"
      className={cn('flex min-h-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto px-2.5 pb-3', className)}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn('flex shrink-0 flex-col gap-1 border-t border-line p-2.5', className)}
      {...props}
    />
  );
}

function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      className={cn('mx-3 my-2 data-[orientation=horizontal]:w-auto', className)}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sidebar-group" className={cn('flex min-w-0 flex-col py-2', className)} {...props} />;
}

function SidebarGroupLabel({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-group-label"
      className={cn(
        'flex h-9 shrink-0 items-center px-3 text-[14px] whitespace-nowrap text-soft',
        'transition-[margin,opacity] duration-300 ease-day',
        'group-data-[state=collapsed]/sidebar:pointer-events-none group-data-[state=collapsed]/sidebar:-mt-9 group-data-[state=collapsed]/sidebar:opacity-0',
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul data-slot="sidebar-menu" className={cn('flex min-w-0 flex-col gap-1', className)} {...props} />;
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<'li'>) {
  return <li data-slot="sidebar-menu-item" className={cn('group/menu-item relative', className)} {...props} />;
}

// The current page (`aria-current`) or `data-active` turns a row the accent tint.
// Written out in full so Tailwind's scanner sees the classes.
const activeRow = [
  '[&:is([aria-current]:not([aria-current=false]),[data-active]:not([data-active=false]))]:bg-accent-tint',
  '[&:is([aria-current]:not([aria-current=false]),[data-active]:not([data-active=false]))]:text-accent-ink',
];

function SidebarMenuButton({
  asChild = false,
  isActive = false,
  tooltip,
  className,
  type,
  ...props
}: React.ComponentProps<'button'> & {
  /** Render the child element (e.g. a link) with the row's styles. */
  asChild?: boolean;
  /** Marks the row as the current page (`aria-current="page"`). */
  isActive?: boolean;
  /** Shown beside the row while the sidebar is the icon rail. */
  tooltip?: React.ReactNode;
}) {
  const { state, isMobile } = useSidebar();
  // Tooltips only make sense in the rail; outside it they stay shut and nothing stale is kept.
  const showTips = state === 'collapsed' && !isMobile;
  const [tipOpen, setTipOpen] = React.useState(false);
  React.useEffect(() => {
    if (!showTips) setTipOpen(false);
  }, [showTips]);
  const Comp = asChild ? Slot.Root : 'button';

  const button = (
    <Comp
      data-slot="sidebar-menu-button"
      data-active={isActive || undefined}
      aria-current={isActive ? 'page' : undefined}
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(
        'flex h-11 w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-full px-3 text-left',
        'text-[15px] leading-5 font-medium whitespace-nowrap text-ink no-underline select-none',
        'transition-[background-color,color,width,padding] duration-200 ease-day hover:bg-wash',
        'disabled:pointer-events-none disabled:opacity-50',
        '[&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0 [&>span]:min-w-0 [&>span]:truncate',
        'group-has-[[data-slot=sidebar-menu-badge]]/menu-item:pr-12',
        // In the rail the row is a 44px circle around its icon; `!` beats the badge padding above.
        'group-data-[state=collapsed]/sidebar:w-11 group-data-[state=collapsed]/sidebar:pr-3! group-data-[state=collapsed]/sidebar:[&>span]:sr-only',
        '[-webkit-tap-highlight-color:transparent]',
        activeRow,
        className,
      )}
      {...props}
    />
  );

  if (!tooltip) return button;

  return (
    <Tooltip open={showTips && tipOpen} onOpenChange={(next) => setTipOpen(showTips && next)}>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right" align="center">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

function SidebarMenuBadge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="sidebar-menu-badge"
      className={cn(
        'pointer-events-none absolute top-1/2 right-3 inline-flex h-6 min-w-6 -translate-y-1/2 items-center justify-center',
        'rounded-full bg-wash-strong px-2 text-xs leading-none font-semibold text-ink tabular-nums select-none',
        'group-data-[state=collapsed]/sidebar:hidden',
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      className={cn(
        'ml-[22px] flex min-w-0 flex-col gap-0.5 border-l border-line py-1 pl-3',
        'group-data-[state=collapsed]/sidebar:hidden',
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<'li'>) {
  return <li data-slot="sidebar-menu-sub-item" className={cn('relative', className)} {...props} />;
}

function SidebarMenuSubButton({
  asChild = false,
  isActive = false,
  className,
  type,
  ...props
}: React.ComponentProps<'button'> & {
  /** Render the child element (e.g. a link) with the row's styles. */
  asChild?: boolean;
  /** Marks the row as the current page (`aria-current="page"`). */
  isActive?: boolean;
}) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="sidebar-menu-sub-button"
      data-active={isActive || undefined}
      aria-current={isActive ? 'page' : undefined}
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(
        'flex h-9 w-full min-w-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-full px-3 text-left',
        'text-[14px] leading-5 whitespace-nowrap text-soft no-underline select-none',
        'transition-colors duration-200 ease-day hover:bg-wash hover:text-ink',
        'disabled:pointer-events-none disabled:opacity-50',
        '[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&>span]:min-w-0 [&>span]:truncate',
        activeRow,
        className,
      )}
      {...props}
    />
  );
}

function SidebarTrigger({ className, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const { open, openMobile, isMobile, toggleSidebar, sidebarId } = useSidebar();
  return (
    <Button
      data-slot="sidebar-trigger"
      variant="quiet"
      size="icon-sm"
      aria-label="Toggle sidebar"
      aria-expanded={isMobile ? openMobile : open}
      aria-controls={isMobile ? undefined : sidebarId}
      aria-keyshortcuts="Control+B Meta+B"
      className={cn('rounded-full hover:translate-y-0', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggleSidebar();
      }}
      {...props}
    >
      <SidebarSimpleIcon weight="bold" className="size-[18px]" />
    </Button>
  );
}

function SidebarInset({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<'main'> & {
  /** Render the child element instead of a <main> (e.g. when the page already has one). */
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot.Root : 'main';
  return (
    <Comp
      data-slot="sidebar-inset"
      className={cn('relative flex min-w-0 flex-1 flex-col bg-paper', className)}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
};
