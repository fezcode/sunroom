// The docs shell, shadcn-style: a sticky header with search, a sidebar of
// sections and components, the page, and an "On this page" list.
import * as React from 'react';
import { ListIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Kbd } from '@/components/ui/kbd';
import { Logo } from '@/components/ui/mark';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { blockItems, components } from '../catalog';
import { CLI_VERSION } from '../site';

export const GUIDES = [
  ['docs', 'Introduction'],
  ['docs/installation', 'Installation'],
  ['docs/theming', 'Theming'],
  ['docs/cli', 'CLI'],
  ['docs/changelog', 'Changelog'],
] as const;

export function go(route: string) {
  window.location.hash = `#/${route}`;
}

// ------------------------------------------------------------------ search
export function Search({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);
  const pick = (route: string) => {
    go(route);
    onOpenChange(false);
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Search the documentation" description="Find a guide, a component or a block.">
      <CommandInput placeholder="Search documentation" />
      <CommandList>
        <CommandEmpty>Nothing matches.</CommandEmpty>
        <CommandGroup heading="Getting started">
          {GUIDES.map(([route, title]) => (
            <CommandItem key={route} value={`guide ${title}`} onSelect={() => pick(route)}>
              {title}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Components">
          {components.map((c) => (
            <CommandItem key={c.name} value={`${c.title} ${c.name} ${c.description}`} onSelect={() => pick(`components/${c.name}`)}>
              <span className="font-medium">{c.title}</span>
              <span className="ml-auto hidden truncate text-sm text-soft sm:block">{c.description}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Blocks">
          {blockItems.map((b) => (
            <CommandItem key={b.name} value={`block ${b.title} ${b.name} ${b.description}`} onSelect={() => pick(`blocks/${b.name}`)}>
              {b.title}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

// ------------------------------------------------------------------ sidebar
function NavLink({ route, current, children, onNavigate }: { route: string; current: string; children: React.ReactNode; onNavigate?: () => void }) {
  const active = current === route;
  return (
    <a
      href={`#/${route}`}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'block rounded-small px-3 py-1.5 text-[14px] text-soft no-underline transition-colors hover:bg-wash hover:text-ink',
        active && 'bg-accent-tint font-medium text-accent-ink hover:bg-accent-tint hover:text-accent-ink',
      )}
    >
      {children}
    </a>
  );
}

function NavSection({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="mb-1 flex items-baseline justify-between px-3 text-[13px] font-semibold text-ink">
        {title}
        {count !== undefined && <span className="text-xs font-normal text-soft">{count}</span>}
      </p>
      {children}
    </div>
  );
}

export function SidebarNav({ current, onNavigate }: { current: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Documentation" className="flex flex-col gap-6 pb-10">
      <NavSection title="Getting started">
        {GUIDES.map(([route, title]) => (
          <NavLink key={route} route={route} current={current} onNavigate={onNavigate}>
            {title}
          </NavLink>
        ))}
      </NavSection>
      <NavSection title="Blocks" count={blockItems.length}>
        <NavLink route="blocks" current={current} onNavigate={onNavigate}>
          All blocks
        </NavLink>
        {blockItems.map((b) => (
          <NavLink key={b.name} route={`blocks/${b.name}`} current={current} onNavigate={onNavigate}>
            {b.title}
          </NavLink>
        ))}
      </NavSection>
      <NavSection title="Components" count={components.length}>
        <NavLink route="components" current={current} onNavigate={onNavigate}>
          All components
        </NavLink>
        {components.map((c) => (
          <NavLink key={c.name} route={`components/${c.name}`} current={current} onNavigate={onNavigate}>
            {c.title}
          </NavLink>
        ))}
      </NavSection>
    </nav>
  );
}

// ------------------------------------------------------------------ header
export function Header({ current, onSearch }: { current: string; onSearch: () => void }) {
  const [menu, setMenu] = React.useState(false);
  const section = current.split('/')[0] || 'docs';
  const links = [
    ['docs', 'Docs'],
    ['components', 'Components'],
    ['blocks', 'Blocks'],
    ['docs/theming', 'Theming'],
    ['docs/changelog', 'Changelog'],
  ] as const;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <Button size="icon-sm" variant="quiet" className="lg:hidden" aria-label="Open menu">
              <ListIcon weight="bold" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Sunroom</SheetTitle>
              <SheetDescription>Guides, blocks and components.</SheetDescription>
            </SheetHeader>
            <div className="mt-4">
              <SidebarNav current={current} onNavigate={() => setMenu(false)} />
            </div>
          </SheetContent>
        </Sheet>
        <Logo asChild markSize={22} className="text-[18px]">
          <a href="#/docs" aria-label="Sunroom, documentation home">
            Sunroom
          </a>
        </Logo>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map(([route, label]) => {
            const pinned = route === 'docs/theming' || route === 'docs/changelog';
            const active = pinned ? current === route : section === route && current !== 'docs/theming' && current !== 'docs/changelog';
            return (
              <a
                key={route}
                href={`#/${route}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-full px-3.5 py-2 text-[14px] font-medium text-soft no-underline transition-colors hover:bg-wash hover:text-ink',
                  active && 'text-ink',
                )}
              >
                {label}
              </a>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onSearch}
            className="flex h-10 cursor-pointer items-center gap-2 rounded-full bg-wash px-3.5 text-left text-[14px] text-soft transition-colors hover:bg-wash-strong sm:w-64"
          >
            <MagnifyingGlassIcon weight="bold" className="size-4" />
            {/* Visible from sm up; on phones it stays the button's accessible name. */}
            <span className="max-sm:sr-only">Search documentation</span>
            <Kbd className="ml-auto hidden sm:inline-flex">Ctrl K</Kbd>
          </button>
          <Badge variant="sage" className="hidden sm:inline-flex">
            v{CLI_VERSION}
          </Badge>
        </div>
      </div>
    </header>
  );
}

// ------------------------------------------------------------------ on this page
export function Toc({ sections }: { sections: [string, string][] }) {
  const [active, setActive] = React.useState(sections[0]?.[0]);
  React.useEffect(() => {
    const els = sections.map(([id]) => document.getElementById(id)).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -60% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [sections]);
  if (!sections.length) return null;
  return (
    <nav aria-label="On this page" className="sticky top-24 flex flex-col gap-1 text-[14px]">
      <p className="mb-1 font-semibold">On this page</p>
      {sections.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className={cn('cursor-pointer py-1 text-left text-soft transition-colors hover:text-ink', active === id && 'font-medium text-ink')}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

// Every page renders its own shell, so the sidebar is rebuilt on each navigation.
// Its scroll position lives here, outside React, so the list stays where you left it,
// and so does whether a sidebar link had focus (App sets it on navigation).
export const sidebarState = { scroll: 0, refocus: false };

function useSidebarScroll(current: string) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = sidebarState.scroll;
    // Arrived some other way (search, a link in the page)? Bring the current entry into view.
    const link = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (link) {
      const box = el.getBoundingClientRect();
      const r = link.getBoundingClientRect();
      if (r.top < box.top + 32) el.scrollTop += r.top - box.top - 32;
      else if (r.bottom > box.bottom - 32) el.scrollTop += r.bottom - box.bottom + 32;
      // Navigated from the sidebar: keep focus on the link, so Tab carries on from there.
      if (sidebarState.refocus) link.focus({ preventScroll: true });
    }
    sidebarState.refocus = false;
    sidebarState.scroll = el.scrollTop;
  }, [current]);
  const onScroll = React.useCallback((e: React.UIEvent<HTMLDivElement>) => {
    sidebarState.scroll = e.currentTarget.scrollTop;
  }, []);
  return { ref, onScroll };
}

/** The three-column page: sidebar, content, and the table of contents. */
export function DocsShell({
  current,
  toc = [],
  children,
}: {
  current: string;
  toc?: [string, string][];
  children: React.ReactNode;
}) {
  const sidebar = useSidebarScroll(current);
  return (
    <div className="mx-auto flex max-w-[1440px] gap-10 px-4 sm:px-6">
      {/* A plain wrapper: the nav inside already names this region. */}
      <div {...sidebar} data-docs-sidebar className="sticky top-16 hidden h-[calc(100svh-4rem)] w-60 shrink-0 overflow-y-auto pt-8 lg:block">
        <SidebarNav current={current} />
      </div>
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 py-8 outline-none lg:py-10">
        {children}
      </main>
      {toc.length > 0 && (
        <div className="hidden w-52 shrink-0 pt-10 xl:block">
          <Toc sections={toc} />
        </div>
      )}
    </div>
  );
}
