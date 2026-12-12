// Code blocks for the docs: a small TSX/CSS highlighter in Sunroom's colours,
// a copy button, an optional file name, and a collapsed state for long files.
import * as React from 'react';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CLI } from '../site';

const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|(<\/?[A-Za-z][\w.]*|\/?>)|\b(import|from|export|default|function|return|const|let|if|else|type|interface|extends|as|async|await|new|true|false|null|undefined|typeof|keyof|@import|@theme|@layer|@media)\b|(\b\d+(?:\.\d+)?(?:px|ms|s|%|em|rem)?\b)/g;

const CLASS = ['text-soft italic', 'text-sage-ink', 'text-terra-ink', 'text-indigo-ink font-medium', 'text-brass-ink'];

/** Splits code into coloured spans. Plain text stays ink. */
function highlight(code: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(code.slice(last, at));
    const group = m.slice(1).findIndex((g) => g !== undefined);
    out.push(
      <span key={key++} className={CLASS[group]}>
        {m[0]}
      </span>,
    );
    last = at + m[0].length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

export function CopyButton({ text, className, label = 'Copy code' }: { text: string; className?: string; label?: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <Button
      size="icon-sm"
      variant="quiet"
      className={cn('hover:translate-y-0', className)}
      aria-label={copied ? 'Copied' : label}
      onClick={() => {
        void navigator.clipboard?.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      }}
    >
      {copied ? <CheckIcon weight="bold" /> : <CopyIcon weight="bold" />}
    </Button>
  );
}

export function CodeBlock({
  code,
  title,
  language = 'tsx',
  collapsible = false,
  className,
}: {
  code: string;
  title?: string;
  language?: 'tsx' | 'bash' | 'css';
  /** Long files start folded with an "Expand" button. */
  collapsible?: boolean;
  className?: string;
}) {
  const [open, setOpen] = React.useState(!collapsible);
  const text = code.replace(/\s+$/, '');
  return (
    <div className={cn('relative overflow-hidden rounded-card bg-panel shadow-[inset_0_0_0_1px_var(--line)]', className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line py-1.5 pr-1.5 pl-4">
          <span className="truncate font-mono text-[13px] text-soft">{title}</span>
          <CopyButton text={text} />
        </div>
      )}
      {!title && <CopyButton text={text} className="absolute top-2 right-2 z-10" />}
      <pre
        className={cn('docs-code overflow-x-auto p-4 pr-14 text-ink', !open && 'max-h-[300px] overflow-hidden')}
        tabIndex={0}
        aria-label={title ? `${title} source` : 'Code'}
      >
        <code>{language === 'bash' ? text : highlight(text)}</code>
      </pre>
      {!open && (
        <div className="absolute inset-x-0 bottom-0 flex h-28 items-end justify-center bg-gradient-to-t from-panel via-panel/90 to-transparent pb-4">
          <Button size="sm" variant="ink" onClick={() => setOpen(true)}>
            Expand
          </Button>
        </div>
      )}
    </div>
  );
}

type Pm = 'npm' | 'pnpm' | 'yarn' | 'bun';
const MANAGERS: Record<string, (c: string) => [Pm, string][]> = {
  run: (c) => [['npm', `npx ${c}`], ['pnpm', `pnpm dlx ${c}`], ['yarn', `yarn dlx ${c}`], ['bun', `bunx --bun ${c}`]],
  install: (c) => [['npm', `npm install ${c}`], ['pnpm', `pnpm add ${c}`], ['yarn', `yarn add ${c}`], ['bun', `bun add ${c}`]],
  create: (c) => [['npm', `npm create ${c}`], ['pnpm', `pnpm create ${c}`], ['yarn', `yarn create ${c}`], ['bun', `bun create ${c}`]],
  sunroom: (c) => [['npm', `npx ${CLI} ${c}`], ['pnpm', `pnpm dlx ${CLI} ${c}`]],
};

/** One command, shown for each package manager that can run it. */
export function CommandTabs({ command, kind = 'run' }: { command: string; kind?: 'run' | 'install' | 'create' | 'sunroom' }) {
  const managers = MANAGERS[kind]!(command);
  const [pm, setPm] = React.useState<string>('npm');
  const current = (managers.find(([m]) => m === pm) ?? managers[0]!)[1];
  return (
    <div className="overflow-hidden rounded-card bg-ink text-on-ink">
      <div className="flex items-center gap-1 border-b border-white/10 px-2 py-1.5" role="group" aria-label="Package manager">
        {managers.map(([m]) => (
          <button
            key={m}
            type="button"
            aria-pressed={pm === m}
            onClick={() => setPm(m)}
            className={cn(
              'cursor-pointer rounded-small px-2.5 py-1 font-mono text-[13px] text-on-ink/70 transition-colors hover:text-on-ink',
              pm === m && 'bg-white/12 text-on-ink',
            )}
          >
            {m}
          </button>
        ))}
        <CopyButton text={current} label={`Copy "${current}"`} className="ml-auto bg-white/10 text-on-ink hover:bg-white/20" />
      </div>
      <pre className="docs-code overflow-x-auto px-4 py-3.5" tabIndex={0} aria-label="Command">
        <code>{current}</code>
      </pre>
    </div>
  );
}
