// The documentation pages: guides, the component pages (preview, code,
// installation, usage, API) and the blocks.
import * as React from 'react';
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from '@phosphor-icons/react';

import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Flow } from '@/components/ui/flow';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  blockItems,
  CATEGORY_LABEL,
  changelogByDate,
  components,
  demoFor,
  demoSourceFor,
  exportsOf,
  formatDate,
  items,
  libraryLinks,
  sourceFor,
  usageFor,
  type Meta,
} from '../catalog';
import { CodeBlock, CommandTabs } from './code';
import { DocsShell } from './layout';
import { CLI, CLI_VERSION, REGISTRY, REPO } from '../site';

// ------------------------------------------------------------------ pieces
function PageHeader({
  trail,
  title,
  description,
  children,
}: {
  trail: [string, string?][];
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-10 flex flex-col gap-3">
      <Breadcrumb>
        <BreadcrumbList>
          {trail.map(([label, route], i) => (
            <React.Fragment key={label}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {route ? (
                  <BreadcrumbLink href={`#/${route}`}>{label}</BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="text-[clamp(34px,4.4vw,48px)] leading-[1.02]">{title}</h1>
      <p className="max-w-[64ch] text-lg text-soft">{description}</p>
      {children}
    </header>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12 flex scroll-mt-24 flex-col gap-4 first:mt-0">
      <h2 id={id} className="scroll-mt-24 border-b border-line pb-2 text-[28px] leading-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The version badge and last update, for an item's page header. */
function VersionBadge({ item }: { item: Meta }) {
  return (
    <>
      <Badge variant="accent">v{item.version}</Badge>
      <span className="self-center text-sm text-soft">Updated {formatDate(item.changelog[0]!.date)}</span>
    </>
  );
}

function ChangelogSection({ item }: { item: Meta }) {
  return (
    <Section id="changelog" title="Changelog">
      <ol className="flex flex-col gap-5">
        {item.changelog.map((e) => (
          <li key={e.version} className="flex flex-col gap-1.5">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-semibold">{e.version}</span>
              <span className="text-sm text-soft">{formatDate(e.date)}</span>
            </p>
            <ul className="ml-5 list-disc text-[15px] text-ink marker:text-soft">
              {e.changes.map((ch) => (
                <li key={ch}>{ch}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="ml-4 flex flex-col gap-8 border-l border-line pl-8 [counter-reset:step]">{children}</ol>;
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="relative flex flex-col gap-3 [counter-increment:step] before:absolute before:-left-[49px] before:flex before:size-8 before:items-center before:justify-center before:rounded-full before:bg-accent-tint before:text-sm before:font-semibold before:text-accent-ink before:content-[counter(step)]">
      <h3 className="font-sans text-lg font-semibold tracking-normal">{title}</h3>
      {children}
    </li>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="max-w-[68ch] leading-relaxed text-ink/85">{children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  // Long URLs break anywhere rather than widening the page on a phone.
  return <code className="rounded-[6px] bg-sunken px-1.5 py-0.5 font-mono text-[0.9em] [overflow-wrap:anywhere]">{children}</code>;
}

function PrevNext({ list, current, base }: { list: Meta[]; current: string; base: string }) {
  const i = list.findIndex((m) => m.name === current);
  const prev = list[i - 1];
  const next = list[i + 1];
  return (
    <nav aria-label="Previous and next" className="mt-16 flex items-center justify-between gap-3 border-t border-line pt-6">
      {prev ? (
        <Button asChild variant="quiet">
          <a href={`#/${base}/${prev.name}`}>
            <ArrowLeftIcon weight="bold" /> {prev.title}
          </a>
        </Button>
      ) : (
        <span />
      )}
      {next && (
        <Button asChild variant="quiet">
          <a href={`#/${base}/${next.name}`}>
            {next.title} <ArrowRightIcon weight="bold" />
          </a>
        </Button>
      )}
    </nav>
  );
}

// ------------------------------------------------------------------ guides
export function IntroductionPage() {
  const linkCard = 'flex flex-col gap-1 rounded-card bg-panel p-5 no-underline shadow-[inset_0_0_0_1px_var(--line)] transition-transform duration-500 ease-day hover:-translate-y-1';
  return (
    <DocsShell current="docs" toc={[['what', 'What it is'], ['principles', 'Principles'], ['next', 'Where to next']]}>
      <PageHeader trail={[['Docs', 'docs'], ['Introduction']]} title="Introduction" description="Sunroom is a set of React components in the style of fezcode.studio. You copy them into your project and they become your code." />
      <Flow palette="hero" className="mb-10 flex min-h-56 flex-col justify-end gap-2 rounded-tile p-8">
        <p className="font-display text-[clamp(28px,4vw,42px)] leading-none font-bold tracking-display">
          {components.length} components, {blockItems.length} blocks.
        </p>
        <p className="text-[#3a342e]">Bright, rounded, product-first. Accessible by default.</p>
      </Flow>
      <Section id="what" title="What it is">
        <P>
          This is not a component library you install as a dependency. It works like shadcn/ui: the <Code>sunroom</Code> CLI copies each
          component's source into your project, with the theme that makes it look like fezcode.studio. Change anything; nothing updates
          underneath you.
        </P>
        <P>
          Components are built on Radix primitives for accessibility, styled with Tailwind v4 and the Sunroom tokens, and use Phosphor icons.
          The registry also speaks shadcn's format, so <Code>npx shadcn add</Code> works with it too.
        </P>
        <P>
          The source, tests and this site live on{' '}
          <a href={REPO} className="underline underline-offset-4">
            GitHub
          </a>
          .
        </P>
      </Section>
      <Section id="principles" title="Principles">
        <ul className="grid gap-3 sm:grid-cols-2">
          {[
            ['One colour per app', 'Terracotta, sage, brass, indigo and blue, each with a tint. Set data-accent on any element and everything inside follows.'],
            ['Rounded and soft', '32px tiles, 20px cards, 14px controls, round chips. Generous padding and quiet hierarchy.'],
            ['Calm motion', 'Slow loops and eased transitions that never carry meaning on their own, and stop entirely under reduced motion.'],
            ['Accessible by default', 'Real buttons, labels and focus. Every component is tested with axe and keyboard interaction.'],
          ].map(([title, body]) => (
            <li key={title} className="rounded-card bg-sunken p-5">
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-[15px] text-soft">{body}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="next" title="Where to next">
        <div className="grid gap-3 sm:grid-cols-3">
          <a href="#/docs/installation" className={linkCard}>
            <span className="font-semibold">Installation</span>
            <span className="text-sm text-soft">Set up a project in four steps.</span>
          </a>
          <a href="#/components" className={linkCard}>
            <span className="font-semibold">Components</span>
            <span className="text-sm text-soft">All {components.length}, with previews and code.</span>
          </a>
          <a href="#/blocks" className={linkCard}>
            <span className="font-semibold">Blocks</span>
            <span className="text-sm text-soft">Whole pages to start from.</span>
          </a>
        </div>
      </Section>
    </DocsShell>
  );
}

export function InstallationPage() {
  return (
    <DocsShell current="docs/installation" toc={[['vite', 'Vite'], ['aliases', 'Path aliases'], ['shadcn', 'With the shadcn CLI']]}>
      <PageHeader trail={[['Docs', 'docs'], ['Installation']]} title="Installation" description="Set up a React project with Tailwind v4, add the Sunroom theme and copy in the components you need." />
      <Section id="vite" title="Vite">
        <Steps>
          <Step title="Create a project">
            <CommandTabs kind="create" command="vite@latest my-app -- --template react-ts" />
          </Step>
          <Step title="Add Tailwind CSS">
            <CommandTabs kind="install" command="tailwindcss @tailwindcss/vite" />
            <P>
              Add the plugin to <Code>vite.config.ts</Code>, and import Tailwind at the top of <Code>src/index.css</Code>:
            </P>
            <CodeBlock
              title="vite.config.ts"
              code={`import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nimport tailwindcss from '@tailwindcss/vite';\n\nexport default defineConfig({\n  plugins: [react(), tailwindcss()],\n});`}
            />
          </Step>
          <Step title="Run sunroom init">
            <P>It writes sunroom.json, adds the theme and the cn() helper, imports the theme after Tailwind and installs the fonts.</P>
            <CommandTabs kind="sunroom" command="init" />
          </Step>
          <Step title="Add components">
            <CommandTabs kind="sunroom" command="add button dialog select" />
            <P>Each component brings its dependencies. Add everything with --all, and the page blocks with --blocks.</P>
          </Step>
          <Step title="Use them">
            <CodeBlock
              title="src/App.tsx"
              code={`import { Button } from './components/ui/button';\n\nexport function App() {\n  return <Button>Create task</Button>;\n}`}
            />
          </Step>
        </Steps>
      </Section>
      <Section id="aliases" title="Path aliases">
        <P>
          Without any setup, the CLI rewrites imports to relative paths. If your tsconfig maps <Code>@/*</Code> to <Code>./src/*</Code>, it keeps
          the shorter <Code>@/components/ui/button</Code> form instead.
        </P>
      </Section>
      <Section id="shadcn" title="With the shadcn CLI">
        <P>The registry is in shadcn's format, so you can also add any component by its URL:</P>
        <CommandTabs command={`shadcn@latest add ${REGISTRY}/dialog.json`} />
      </Section>
    </DocsShell>
  );
}

const SWATCHES: [string, string, string][] = [
  ['paper', 'bg-paper', 'The page'],
  ['panel', 'bg-panel', 'Cards, menus, dialogs'],
  ['sunken', 'bg-sunken', 'Wells, quiet buttons'],
  ['ink', 'bg-ink', 'Text, primary buttons'],
  ['soft', 'bg-soft', 'Secondary text'],
  ['danger', 'bg-danger', 'Errors only'],
];
const TONES = [
  ['terra', 'Urban Tasks', 'bg-terra', 'bg-terra-tint'],
  ['sage', 'Drops', 'bg-sage', 'bg-sage-tint'],
  ['brass', 'Daybranch', 'bg-brass-deep', 'bg-brass-tint'],
  ['indigo', 'Cogas', 'bg-indigo', 'bg-indigo-tint'],
  ['blue', 'CDN', 'bg-blue', 'bg-blue-tint'],
] as const;

export function ThemingPage() {
  return (
    <DocsShell current="docs/theming" toc={[['colours', 'Colours'], ['accents', 'Accents'], ['shape', 'Shape'], ['type', 'Type'], ['motion', 'Motion'], ['tokens', 'Tokens']]}>
      <PageHeader trail={[['Docs', 'docs'], ['Theming']]} title="Theming" description="The Sunroom tokens live in one CSS file as Tailwind v4 theme values. Change them there and every component follows." />
      <Section id="colours" title="Colours">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SWATCHES.map(([name, cls, use]) => (
            <div key={name} className="overflow-hidden rounded-card bg-panel shadow-[inset_0_0_0_1px_var(--line)]">
              <div className={cn('h-16 border-b border-line', cls)} />
              <div className="p-3">
                <p className="font-mono text-sm">{name}</p>
                <p className="text-sm text-soft">{use}</p>
              </div>
            </div>
          ))}
        </div>
        <P>Each app owns one colour: a strong tone, a tint of it, and a readable ink for text on the tint.</P>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {TONES.map(([name, app, tone, tint]) => (
            <div key={name} className={cn('flex flex-col gap-3 rounded-card p-4', tint)}>
              <span className={cn('size-8 rounded-full', tone)} />
              <div>
                <p className="font-mono text-sm">{name}</p>
                <p className="text-sm">{app}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>
      <Section id="accents" title="Accents">
        <P>
          The accent is what selected and active states use. Sage by default; set <Code>data-accent</Code> on any element and everything inside
          takes that app's colour:
        </P>
        <div className="grid gap-3 sm:grid-cols-4">
          {TONES.map(([name]) => (
            <div key={name} data-accent={name} className="flex items-center justify-between gap-3 rounded-card bg-panel p-4 shadow-[inset_0_0_0_1px_var(--line)]">
              <span className="font-mono text-sm">{name}</span>
              <Switch defaultChecked aria-label={`${name} accent`} />
            </div>
          ))}
        </div>
        <CodeBlock code={`<section data-accent="terra">\n  <Switch defaultChecked /> {/* fills terracotta */}\n</section>`} />
      </Section>
      <Section id="shape" title="Shape">
        <div className="flex flex-wrap items-end gap-4">
          {[
            ['rounded-tile', '32px', 'size-28'],
            ['rounded-card', '20px', 'size-24'],
            ['rounded-control', '14px', 'size-20'],
            ['rounded-small', '10px', 'size-16'],
            ['rounded-full', 'chips', 'size-14'],
          ].map(([cls, label, size]) => (
            <div key={cls} className="flex flex-col items-center gap-2">
              <div className={cn('bg-accent-tint shadow-[inset_0_0_0_1.5px_var(--accent)]', cls, size)} />
              <span className="font-mono text-xs">{cls}</span>
              <span className="text-xs text-soft">{label}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section id="type" title="Type">
        <div className="flex flex-col gap-4 rounded-card bg-panel p-6 shadow-[inset_0_0_0_1px_var(--line)]">
          <p className="font-display text-5xl leading-none font-bold tracking-display">Bricolage Grotesque</p>
          <p className="text-soft">Display: headings and big numbers, weight 700, tight tracking (-0.04em).</p>
          <p className="text-2xl">Inter for everything else.</p>
          <p className="text-soft">Plain sentence case. No monospace labels, no all-caps.</p>
        </div>
      </Section>
      <Section id="motion" title="Motion">
        <P>
          Overlays rise in gently and leave quickly; signature loops run 5 to 64 seconds. Under <Code>prefers-reduced-motion</Code> everything stops,
          and every page still reads correctly as a still.
        </P>
      </Section>
      <Section id="tokens" title="Tokens">
        <CodeBlock title="src/styles/sunroom.css" language="css" collapsible code={sourceFor('styles/sunroom.css')} />
      </Section>
    </DocsShell>
  );
}

export function CliPage() {
  const rows: [string, string][] = [
    ['sunroom init', 'Write sunroom.json, add the theme and utilities, wire the theme into your CSS after Tailwind.'],
    ['sunroom add <name...>', 'Copy components in, with everything they depend on.'],
    ['sunroom add --all', 'Every component. Add --blocks for the page blocks too.'],
    ['sunroom list', 'Show what the registry offers, by category, with versions.'],
    ['sunroom outdated', 'List installed items with newer versions, what changed, and whether you edited them.'],
    ['sunroom add <name> --diff', 'Show how your copy differs from the registry. Writes nothing.'],
  ];
  const flags: [string, string][] = [
    ['--registry <url|dir>', 'Where components come from (init). A URL or a local folder.'],
    ['--overwrite', 'Replace files you have changed. Without it, edited files are skipped.'],
    ['--dry-run', 'Show what would be written and installed, change nothing.'],
    ['--no-install', 'Write files but leave package installs to you.'],
    ['--diff', 'With add: show how your copies differ from the registry, change nothing.'],
    ['--yes', 'With init: replace the settings in an existing sunroom.json (what you installed is kept).'],
    ['--cwd <dir>', 'Run in another folder.'],
  ];
  const table = (data: [string, string][], head: [string, string]) => (
    <div className="overflow-x-auto rounded-card bg-panel shadow-[inset_0_0_0_1px_var(--line)]">
      <table className="w-full text-left text-[15px]">
        <thead className="text-soft">
          <tr>
            <th className="px-4 py-3 font-medium">{head[0]}</th>
            <th className="px-4 py-3 font-medium">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {data.map(([a, b]) => (
            <tr key={a} className="border-t border-line">
              <td className="px-4 py-3 align-top whitespace-nowrap">
                <Code>{a}</Code>
              </td>
              <td className="px-4 py-3">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <DocsShell current="docs/cli" toc={[['commands', 'Commands'], ['updates', 'Updates'], ['flags', 'Flags'], ['config', 'sunroom.json']]}>
      <PageHeader trail={[['Docs', 'docs'], ['CLI']]} title="CLI" description="Copy components and blocks into your project. It never overwrites your changes unless you ask." />
      <Section id="commands" title="Commands">
        <P>
          The CLI is the <Code>{CLI}</Code> package on npm, a single file with no dependencies. Run it with npx:{' '}
          <Code>npx {CLI} add button</Code>, or install it globally. The commands below write <Code>sunroom</Code> for short.
        </P>
        {table(rows, ['Command', 'What it does'])}
      </Section>
      <Section id="updates" title="Updates">
        <P>
          Every component has its own version and changelog. The CLI remembers what it installed in sunroom.json, so{' '}
          <Code>sunroom outdated</Code> can tell you which components have newer versions, what changed, and whether you edited your copy.
        </P>
        <P>
          Running <Code>sunroom add</Code> again updates files you never changed. Files you changed are skipped: compare them with{' '}
          <Code>sunroom add &lt;name&gt; --diff</Code>, then replace them with <Code>--overwrite</Code> or carry the change over by hand.
        </P>
        <P>
          Components installed with CLI 0.1 have no record yet: <Code>sunroom outdated</Code> lists the ones that differ from the registry as
          version unknown. Check them with <Code>--diff</Code> and replace them with <Code>--overwrite</Code>; after that they are recorded.
        </P>
        <P>This is version {CLI_VERSION} of the CLI. Its version is separate from the components' versions.</P>
      </Section>
      <Section id="flags" title="Flags">{table(flags, ['Flag', 'Meaning'])}</Section>
      <Section id="config" title="sunroom.json">
        <CodeBlock
          title="sunroom.json"
          code={`{\n  "registry": "https://your-registry/r",\n  "importStyle": "relative",\n  "css": "src/index.css",\n  "paths": {\n    "components": "src/components/ui",\n    "lib": "src/lib",\n    "hooks": "src/hooks",\n    "blocks": "src/components/blocks",\n    "styles": "src/styles"\n  },\n  "installed": {\n    "button": {\n      "version": "1.0.0",\n      "files": { "src/components/ui/button.tsx": "<sha256 of the file as installed>" }\n    }\n  }\n}`}
        />
      </Section>
    </DocsShell>
  );
}

/** An item's name, linked to its page when it has one (the theme and utils don't). */
function ItemLink({ item }: { item: Meta }) {
  if (item.type !== 'ui' && item.type !== 'block') return <span className="font-medium">{item.title}</span>;
  return (
    <a href={`#/${item.type === 'block' ? 'blocks' : 'components'}/${item.name}`} className="font-medium">
      {item.title}
    </a>
  );
}

export function ChangelogPage() {
  const days = changelogByDate();
  return (
    <DocsShell current="docs/changelog" toc={days.slice(0, 12).map(({ date }): [string, string] => [`d-${date}`, formatDate(date)])}>
      <PageHeader
        trail={[['Docs', 'docs'], ['Changelog']]}
        title="Changelog"
        description={`What changed in each component, newest first. The CLI's own version is v${CLI_VERSION}.`}
      />
      {days.map(({ date, entries }) => {
        // "First release." on the same day reads better as one line.
        const firsts = entries.filter((e) => e.changes.length === 1 && e.changes[0] === 'First release.');
        const rest = entries.filter((e) => !firsts.includes(e));
        return (
          <Section key={date} id={`d-${date}`} title={formatDate(date)}>
            <ul className="flex flex-col gap-2 text-[15px]">
              {rest.flatMap(({ item, version, changes }) =>
                changes.map((ch) => (
                  <li key={`${item.name}-${version}-${ch}`}>
                    <ItemLink item={item} /> <span className="text-soft">{version}</span>: {ch}
                  </li>
                )),
              )}
              {firsts.length > 0 && (
                <li>
                  First release of {firsts.length} items:{' '}
                  {firsts.map(({ item }, i) => (
                    <React.Fragment key={item.name}>
                      {i > 0 && ', '}
                      <ItemLink item={item} />
                    </React.Fragment>
                  ))}
                  .
                </li>
              )}
            </ul>
          </Section>
        );
      })}
    </DocsShell>
  );
}

// ------------------------------------------------------------------ components
export function ComponentsIndexPage() {
  const byCategory = new Map<string, Meta[]>();
  for (const c of components) {
    if (!byCategory.has(c.category)) byCategory.set(c.category, []);
    byCategory.get(c.category)!.push(c);
  }
  return (
    <DocsShell current="components" toc={[['all', 'A to Z'], ...[...byCategory.keys()].map((k): [string, string] => [`cat-${k}`, CATEGORY_LABEL[k] ?? k])]}>
      <PageHeader trail={[['Docs', 'docs'], ['Components']]} title="Components" description={`All ${components.length} components. Each page has a live preview, its code, how to install it and how to use it.`} />
      <Section id="all" title="A to Z">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
          {components.map((c) => (
            <li key={c.name}>
              <a href={`#/components/${c.name}`} className="block rounded-small py-1.5 text-[15px] underline-offset-4 hover:underline">
                {c.title}
              </a>
            </li>
          ))}
        </ul>
      </Section>
      {[...byCategory.entries()].map(([cat, list]) => (
        <Section key={cat} id={`cat-${cat}`} title={CATEGORY_LABEL[cat] ?? cat}>
          <div className="grid gap-3 sm:grid-cols-2">
            {list.map((c) => (
              <a
                key={c.name}
                href={`#/components/${c.name}`}
                className="flex flex-col gap-1 rounded-card bg-panel p-5 no-underline shadow-[inset_0_0_0_1px_var(--line)] transition-transform duration-500 ease-day hover:-translate-y-1"
              >
                <span className="font-semibold">{c.title}</span>
                <span className="text-sm text-soft">{c.description}</span>
              </a>
            ))}
          </div>
        </Section>
      ))}
    </DocsShell>
  );
}

export function ComponentPage({ item }: { item: Meta }) {
  const Demo = demoFor(item.name);
  const parts = exportsOf(item);
  const usage = usageFor(item.name);
  const file = item.files[0]!;
  const target = `components/ui/${file.split('/').pop()}`;
  const deps = item.dependencies;
  const regDeps = item.registryDependencies.filter((d) => d !== 'utils');
  return (
    <DocsShell
      current={`components/${item.name}`}
      toc={[
        ['preview', 'Preview'],
        ['installation', 'Installation'],
        ['usage', 'Usage'],
        ['api', 'API reference'],
        ['changelog', 'Changelog'],
      ]}
    >
      <PageHeader trail={[['Docs', 'docs'], ['Components', 'components'], [item.title]]} title={item.title} description={item.description}>
        <div className="flex flex-wrap gap-2">
          <VersionBadge item={item} />
          <Badge variant="neutral">{CATEGORY_LABEL[item.category] ?? item.category}</Badge>
          {libraryLinks(item).map(([label, href]) => (
            <Badge key={label} variant="neutral" asChild>
              <a href={href} target="_blank" rel="noreferrer">
                {label} <ArrowUpRightIcon weight="bold" className="size-3" />
              </a>
            </Badge>
          ))}
        </div>
      </PageHeader>

      <section aria-labelledby="preview" className="scroll-mt-24">
        <h2 id="preview" className="sr-only">
          Preview
        </h2>
        <Tabs defaultValue="preview">
          <TabsList aria-label="Example">
            <TabsTrigger value="preview">Preview</TabsTrigger>
            <TabsTrigger value="code">Code</TabsTrigger>
          </TabsList>
          <TabsContent value="preview">
            <div data-testid="demo" className="flex min-h-[360px] items-center justify-center rounded-card bg-panel p-6 shadow-[inset_0_0_0_1px_var(--line)] sm:p-10">
              <div className="w-full max-w-full min-w-0 [&>*]:mx-auto">{Demo ? <Demo /> : <p className="text-soft">No preview.</p>}</div>
            </div>
          </TabsContent>
          <TabsContent value="code">
            <CodeBlock title={`demos/${item.name}.tsx`} code={demoSourceFor(item.name)} />
          </TabsContent>
        </Tabs>
      </section>

      <Section id="installation" title="Installation">
        <Tabs defaultValue="cli">
          <TabsList aria-label="Installation method">
            <TabsTrigger value="cli">CLI</TabsTrigger>
            <TabsTrigger value="manual">Manual</TabsTrigger>
          </TabsList>
          <TabsContent value="cli" className="flex flex-col gap-3">
            <CommandTabs kind="sunroom" command={`add ${item.name}`} />
            <p className="text-sm text-soft">
              Or with the shadcn CLI: <Code>npx shadcn@latest add {REGISTRY}/{item.name}.json</Code>
            </p>
            {(regDeps.length > 0 || deps.length > 0) && (
              <p className="text-sm text-soft">
                Also brings in{' '}
                {regDeps.map((d, i) => (
                  <React.Fragment key={d}>
                    {i > 0 && ', '}
                    <a href={`#/components/${d}`} className="underline underline-offset-4">
                      {items.find((x) => x.name === d)?.title ?? d}
                    </a>
                  </React.Fragment>
                ))}
                {regDeps.length > 0 && deps.length > 0 && ' and '}
                {deps.join(', ')}.
              </p>
            )}
          </TabsContent>
          <TabsContent value="manual">
            <Steps>
              {deps.length > 0 && (
                <Step title="Install the dependencies">
                  <CommandTabs kind="install" command={deps.join(' ')} />
                </Step>
              )}
              {regDeps.length > 0 && (
                <Step title="Add the components it uses">
                  <CommandTabs kind="sunroom" command={`add ${regDeps.join(' ')}`} />
                </Step>
              )}
              <Step title="Copy the source into your project">
                <CodeBlock title={target} code={sourceFor(file)} collapsible />
              </Step>
              <Step title="Match the import paths">
                <P>
                  The source imports <Code>@/lib/utils</Code> and <Code>@/components/ui/…</Code>. Change them if your project uses different paths.
                </P>
              </Step>
            </Steps>
          </TabsContent>
        </Tabs>
      </Section>

      <Section id="usage" title="Usage">
        {usage.imports && <CodeBlock code={usage.imports} />}
        {usage.snippet && <CodeBlock code={usage.snippet} collapsible={usage.snippet.split('\n').length > 28} />}
      </Section>

      <Section id="api" title="API reference">
        <P>Parts exported from {target}. Each one takes the props of the element or Radix part it renders, plus className.</P>
        <div className="flex flex-wrap gap-2">
          {parts.map((p) => (
            <Code key={p}>{p}</Code>
          ))}
        </div>
        {deps.length > 0 && (
          <P>
            Built on <span className="font-medium">{deps.join(', ')}</span>.
          </P>
        )}
      </Section>

      <ChangelogSection item={item} />

      <PrevNext list={components} current={item.name} base="components" />
    </DocsShell>
  );
}

// ------------------------------------------------------------------ blocks
const FRAMES = [
  ['Desktop', '100%'],
  ['Tablet', '820px'],
  ['Phone', '390px'],
] as const;

function BlockFrame({ item, height = 720 }: { item: Meta; height?: number }) {
  const [width, setWidth] = React.useState<string>(FRAMES[0][1]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1" role="group" aria-label={`${item.title} preview width`}>
          {FRAMES.map(([label, w]) => (
            <Button key={label} size="sm" variant={w === width ? 'ink' : 'quiet'} aria-pressed={w === width} onClick={() => setWidth(w)}>
              {label}
            </Button>
          ))}
        </div>
        <Button asChild size="sm" variant="outline">
          <a href={`#/full/${item.name}`} target="_blank" rel="noreferrer">
            Full screen <ArrowUpRightIcon weight="bold" />
          </a>
        </Button>
      </div>
      <div className="overflow-hidden rounded-tile bg-sunken p-2 sm:p-3">
        <iframe
          title={`${item.title} preview`}
          src={`#/full/${item.name}`}
          loading="lazy"
          className="mx-auto block max-w-full rounded-card bg-paper shadow-float transition-[width] duration-500 ease-day"
          style={{ width, height }}
        />
      </div>
    </div>
  );
}

export function BlocksIndexPage() {
  return (
    <DocsShell current="blocks">
      <PageHeader trail={[['Docs', 'docs'], ['Blocks']]} title="Blocks" description="Whole pages built only from Sunroom components. Install one with sunroom add and make it yours." />
      <div className="flex flex-col gap-16">
        {blockItems.map((b) => (
          <section key={b.name} aria-labelledby={`block-${b.name}`} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id={`block-${b.name}`} className="text-2xl">
                  <a href={`#/blocks/${b.name}`} className="no-underline hover:underline">
                    {b.title}
                  </a>
                </h2>
                <p className="max-w-[60ch] text-soft">{b.description}</p>
              </div>
              <code className="rounded-small bg-sunken px-2.5 py-1 font-mono text-[13px]">sunroom add {b.name}</code>
            </div>
            <BlockFrame item={b} height={560} />
          </section>
        ))}
      </div>
    </DocsShell>
  );
}

export function BlockPage({ item }: { item: Meta }) {
  return (
    // No 'On this page' column: the preview gets the full width, so 'Desktop' is a real desktop width.
    <DocsShell current={`blocks/${item.name}`}>
      <PageHeader trail={[['Docs', 'docs'], ['Blocks', 'blocks'], [item.title]]} title={item.title} description={item.description}>
        <div className="flex flex-wrap gap-2">
          <VersionBadge item={item} />
        </div>
      </PageHeader>
      <section aria-labelledby="preview" className="scroll-mt-24">
        <h2 id="preview" className="sr-only">
          Preview
        </h2>
        <BlockFrame item={item} />
      </section>
      <Section id="installation" title="Installation">
        <CommandTabs kind="sunroom" command={`add ${item.name}`} />
        <p className="text-sm text-soft">
          Brings in {item.registryDependencies.filter((d) => d !== 'utils').length} components and installs to components/blocks/{item.name}.tsx.
        </p>
      </Section>
      <Section id="code" title="Code">
        <CodeBlock title={`components/blocks/${item.name}.tsx`} code={sourceFor(item.files[0]!)} collapsible />
      </Section>
      <ChangelogSection item={item} />
      <PrevNext list={blockItems} current={item.name} base="blocks" />
    </DocsShell>
  );
}
