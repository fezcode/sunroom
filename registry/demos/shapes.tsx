import { Shapes, type ShapesKind } from '@/components/ui/shapes';

// Tile-like markup: a tint background, `isolate` so the shapes sit behind the
// text, and `--tile-tone` for the shapes' colour.
const tiles: { kind: ShapesKind; tone: string; host: string; title: string; text: string }[] = [
  {
    kind: 'orbit',
    tone: 'bg-terra-tint [--tile-tone:var(--terra)]',
    host: 'tasks.fezcode.studio',
    title: 'Urban Tasks',
    text: "Projects, dashboards and burndown charts for one person's work.",
  },
  {
    kind: 'drops',
    tone: 'bg-sage-tint [--tile-tone:var(--sage)]',
    host: 'drops.fezcode.studio',
    title: 'Drops',
    text: 'Send a file to your other device. It deletes itself after an hour.',
  },
  {
    kind: 'branch',
    tone: 'bg-brass-tint [--tile-tone:var(--brass-deep)] sm:col-span-2',
    host: 'daybranch.fezcode.studio',
    title: 'Daybranch',
    text: 'Life is the main branch. Open a branch for a new direction, commit the small steps, and see how your days add up.',
  },
];

export default function ShapesDemo() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {tiles.map((t) => (
        <article
          key={t.kind}
          className={`relative isolate flex min-h-64 flex-col gap-3 overflow-hidden rounded-tile p-8 ${t.tone}`}
        >
          <Shapes kind={t.kind} />
          <span className="self-start rounded-full bg-panel/70 px-3 py-1.5 text-[13px] font-semibold">{t.host}</span>
          <h3 className="mt-1 text-[40px] leading-none">{t.title}</h3>
          <p className="max-w-[36ch] text-ink/80">{t.text}</p>
        </article>
      ))}
      <article className="relative isolate flex min-h-40 flex-col justify-end gap-2 overflow-hidden rounded-tile bg-wash p-8 sm:col-span-2">
        <Shapes kind="blobs" />
        <h3 className="text-[32px] leading-none">More soon</h3>
        <p className="text-soft">Blobs for anything that has no shape of its own yet.</p>
      </article>
      <article className="relative isolate flex min-h-64 flex-col items-center justify-center gap-2 overflow-hidden rounded-tile bg-blue-tint p-8 text-center [--tile-tone:var(--blue)] sm:col-span-2">
        <Shapes kind="rings" />
        <h3 className="text-[40px] leading-none">Put files here</h3>
        <p className="text-ink/80">Rings go around words in the middle.</p>
      </article>
    </div>
  );
}
