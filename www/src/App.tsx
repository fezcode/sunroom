import * as React from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';
import { blockItems, components, demoFor } from './catalog';
import { Header, Search, sidebarState } from './docs/layout';
import {
  BlockPage,
  BlocksIndexPage,
  ChangelogPage,
  CliPage,
  ComponentPage,
  ComponentsIndexPage,
  InstallationPage,
  IntroductionPage,
  ThemingPage,
} from './docs/pages';

function readRoute() {
  return decodeURIComponent(window.location.hash.replace(/^#\/?/, ''));
}

function useHashRoute() {
  const [route, setRoute] = React.useState(readRoute);
  const focusMain = React.useRef(false);
  React.useEffect(() => {
    const on = () => {
      // A click in the docs sidebar keeps focus there (the shell puts it back on the new
      // page's link); anything else moves focus to the page, for screen readers.
      const fromSidebar = Boolean(document.activeElement?.closest('[data-docs-sidebar]'));
      sidebarState.refocus = fromSidebar;
      focusMain.current = !fromSidebar;
      setRoute(readRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // After the new page has rendered: its <main> replaces the old one.
  React.useEffect(() => {
    if (!focusMain.current) return;
    focusMain.current = false;
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [route]);
  return route;
}

function Page({ route }: { route: string }) {
  const [section, name] = route.split('/');
  if (section === 'docs' && name === 'installation') return <InstallationPage />;
  if (section === 'docs' && name === 'theming') return <ThemingPage />;
  if (section === 'docs' && name === 'cli') return <CliPage />;
  if (section === 'docs' && name === 'changelog') return <ChangelogPage />;
  if (section === 'components' && !name) return <ComponentsIndexPage />;
  if (section === 'blocks' && !name) return <BlocksIndexPage />;
  const component = components.find((c) => c.name === name);
  if (section === 'components' && component) return <ComponentPage key={component.name} item={component} />;
  const block = blockItems.find((b) => b.name === name);
  if (section === 'blocks' && block) return <BlockPage key={block.name} item={block} />;
  return <IntroductionPage />;
}

export function App() {
  const route = useHashRoute();
  const [searching, setSearching] = React.useState(false);

  // Old addresses (#/button) move to their new home (#/components/button).
  React.useEffect(() => {
    if (!route || route.includes('/') || ['docs', 'components', 'blocks'].includes(route)) return;
    const target = components.some((c) => c.name === route) ? `components/${route}` : blockItems.some((b) => b.name === route) ? `blocks/${route}` : 'docs';
    window.location.replace(`#/${target}`);
  }, [route]);

  // A block on its own, full screen (what the block previews' iframes load).
  if (route.startsWith('full/')) {
    const Block = demoFor(route.slice(5));
    return Block ? <Block /> : <p className="p-8">No block called {route.slice(5)}.</p>;
  }

  return (
    <TooltipProvider>
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
        className="sr-only z-50 rounded-control bg-ink px-4 py-2 text-on-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Header current={route || 'docs'} onSearch={() => setSearching(true)} />
      <Page route={route} />
      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1440px] px-4 py-8 text-sm text-soft sm:px-6">Sunroom, in the style of fezcode.studio. Built with its own components.</div>
      </footer>
      <Search open={searching} onOpenChange={setSearching} />
    </TooltipProvider>
  );
}
