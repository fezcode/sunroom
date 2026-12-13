// Everything the docs know about comes from the registry itself: metadata,
// demos and sources are discovered at build time, so a new component shows up
// as soon as its files exist.
import type { ComponentType } from 'react';

export type ChangelogEntry = { version: string; date: string; changes: string[] };

export type Meta = {
  name: string;
  type: 'ui' | 'lib' | 'hook' | 'style' | 'block';
  title: string;
  description: string;
  category: string;
  version: string;
  changelog: ChangelogEntry[];
  dependencies: string[];
  registryDependencies: string[];
  files: string[];
};

const metas = import.meta.glob<Meta>('../../registry/meta/*.json', { eager: true, import: 'default' });
const demos = import.meta.glob<{ default: ComponentType }>('../../registry/demos/*.tsx', { eager: true });
// A block is its own demo.
const blocks = import.meta.glob<{ default: ComponentType }>('../../registry/blocks/*.tsx', { eager: true });
const sources = import.meta.glob<string>(
  ['../../registry/ui/*.tsx', '../../registry/blocks/*.tsx', '../../registry/lib/*.ts', '../../registry/hooks/*.ts', '../../registry/styles/*.css'],
  { eager: true, query: '?raw', import: 'default' },
);
const demoSources = import.meta.glob<string>('../../registry/demos/*.tsx', { eager: true, query: '?raw', import: 'default' });

export const CATEGORY_ORDER = ['foundation', 'blocks', 'sunroom', 'actions', 'forms', 'data', 'display', 'layout', 'overlays', 'navigation', 'feedback'];

export const CATEGORY_LABEL: Record<string, string> = {
  foundation: 'Foundation',
  sunroom: 'Sunroom',
  actions: 'Actions',
  forms: 'Forms',
  data: 'Data',
  display: 'Display',
  layout: 'Layout',
  overlays: 'Overlays',
  navigation: 'Navigation',
  feedback: 'Feedback',
  blocks: 'Blocks',
};

export const items: Meta[] = Object.values(metas).sort(
  (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.title.localeCompare(b.title),
);

/** Components only, A to Z: the order of the sidebar and of previous/next. */
export const components = items.filter((i) => i.type === 'ui').sort((a, b) => a.title.localeCompare(b.title));
export const blockItems = items.filter((i) => i.type === 'block').sort((a, b) => a.title.localeCompare(b.title));

/** "2026-12-12" -> "12 Dec 2026". */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Every item's changelog entries, grouped by date (newest first), items A to Z within a date. */
export function changelogByDate(): { date: string; entries: { item: Meta; version: string; changes: string[] }[] }[] {
  const byDate = new Map<string, { item: Meta; version: string; changes: string[] }[]>();
  for (const item of [...items].sort((a, b) => a.title.localeCompare(b.title))) {
    for (const e of item.changelog) {
      if (!byDate.has(e.date)) byDate.set(e.date, []);
      byDate.get(e.date)!.push({ item, version: e.version, changes: e.changes });
    }
  }
  return [...byDate.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([date, entries]) => ({ date, entries }));
}

export function demoFor(name: string): ComponentType | null {
  return demos[`../../registry/demos/${name}.tsx`]?.default ?? blocks[`../../registry/blocks/${name}.tsx`]?.default ?? null;
}

export function sourceFor(file: string): string {
  return sources[`../../registry/${file}`] ?? '';
}

export function demoSourceFor(name: string): string {
  return demoSources[`../../registry/demos/${name}.tsx`] ?? '';
}

/** The names a component file exports (its parts), from its `export { ... }`. */
export function exportsOf(item: Meta): string[] {
  const src = sourceFor(item.files[0] ?? '');
  const names = new Set<string>();
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1]!.split(',')) {
      const name = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop()!.trim();
      if (name) names.add(name);
    }
  }
  for (const m of src.matchAll(/export\s+(?:function|const)\s+(\w+)/g)) names.add(m[1]!);
  return [...names];
}

/**
 * Usage, shadcn-style, generated from the demo: the registry imports it makes,
 * and the JSX its component returns (dedented).
 */
export function usageFor(name: string): { imports: string; snippet: string } {
  const src = demoSourceFor(name);
  // One import statement at a time ([^;] keeps a match from swallowing earlier imports).
  const imports = [...src.matchAll(/^import[^;]*?from\s+['"]@\/components\/ui\/[^'"]+['"];?$/gm)].map((m) => m[0]).join('\n');
  const start = src.search(/return \(\n/);
  let snippet = '';
  if (start >= 0) {
    const body = src.slice(start + 'return (\n'.length);
    const end = body.search(/\n\s*\);\n/);
    const lines = (end >= 0 ? body.slice(0, end) : body).split('\n');
    const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
    snippet = lines.map((l) => l.slice(indent)).join('\n');
  }
  return { imports, snippet };
}

/** Docs of the library a component is built on, shown as badges on its page. */
const LIBRARY_DOCS: Record<string, [string, string]> = {
  'radix-ui': ['Radix UI', 'https://www.radix-ui.com/primitives/docs/overview/introduction'],
  'react-day-picker': ['React DayPicker', 'https://daypicker.dev/'],
  cmdk: ['cmdk', 'https://github.com/pacocoursey/cmdk'],
  vaul: ['Vaul', 'https://vaul.emilkowal.ski/'],
  'embla-carousel-react': ['Embla Carousel', 'https://www.embla-carousel.com/'],
  recharts: ['Recharts', 'https://recharts.org/'],
  '@tanstack/react-table': ['TanStack Table', 'https://tanstack.com/table'],
  'react-resizable-panels': ['React Resizable Panels', 'https://github.com/bvaughn/react-resizable-panels'],
  'input-otp': ['input-otp', 'https://input-otp.rodz.dev/'],
  'react-hook-form': ['React Hook Form', 'https://react-hook-form.com/'],
};

export function libraryLinks(item: Meta): [string, string][] {
  return item.dependencies.filter((d) => LIBRARY_DOCS[d]).map((d) => LIBRARY_DOCS[d]!);
}
