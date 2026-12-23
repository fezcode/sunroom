import * as React from 'react';

import { cn } from '@/lib/utils';

/*
 * Shapes: the abstract SVG layer that drifts behind a tile's text. Rings orbit
 * for tasks, shapes fall into ripples for drops, a branch leaves the trunk and
 * merges back for Daybranch, and soft blobs float for anything else.
 *
 * Purely decorative: aria-hidden, no pointer events, behind the content
 * (-z-10, so give the tile `isolate`). The colour is `--tile-tone` when a tile
 * sets it, otherwise ink; pass a text colour class to override. Loops run 5 to
 * 64 seconds, and prefers-reduced-motion leaves a still picture. The motion
 * lives in the theme (sunroom.css), so it works under a strict CSP.
 */

type ShapesKind = 'orbit' | 'drops' | 'branch' | 'blobs' | 'rings';

/** Each kind's picture, drawn for the top-right of a tile. */
const KINDS: Record<ShapesKind, { viewBox: string; align?: string; body: React.ReactNode }> = {
  orbit: {
    viewBox: '0 0 640 460',
    body: (
      <>
        <circle className="s-blob" cx="560" cy="70" r="150" />
        <circle className="s-blob s-b2" cx="90" cy="420" r="110" />
        <circle className="s-ring s-spin" cx="540" cy="90" r="118" />
        <circle className="s-ring s-spin s-back" cx="540" cy="90" r="176" />
      </>
    ),
  },
  drops: {
    viewBox: '0 0 460 460',
    body: (
      <>
        <circle className="s-blob" cx="400" cy="60" r="130" />
        <circle className="s-fall" cx="372" cy="70" r="9" />
        <rect className="s-fall s-f2" x="318" y="58" width="18" height="18" rx="5" />
        <circle className="s-fall s-f3" cx="418" cy="64" r="6" />
        <ellipse className="s-ripple s-r1" cx="372" cy="228" rx="84" ry="20" />
        <ellipse className="s-ripple s-r2" cx="327" cy="228" rx="64" ry="15" />
        <ellipse className="s-ripple s-r3" cx="418" cy="228" rx="46" ry="11" />
      </>
    ),
  },
  branch: {
    viewBox: '0 0 640 460',
    body: (
      <>
        <circle className="s-blob" cx="590" cy="40" r="140" />
        <path className="s-trunk" d="M200 150 H640" />
        <path className="s-fork" d="M260 150 C320 150 320 70 380 70 H480 C540 70 540 150 600 150" />
        <circle className="s-node" cx="226" cy="150" r="9" />
        <circle className="s-node s-n2" cx="414" cy="70" r="9" />
        <circle className="s-node s-n3" cx="462" cy="70" r="9" />
        <g transform="rotate(45 600 150)">
          <rect className="s-node s-n4" x="590" y="140" width="20" height="20" rx="4" />
        </g>
      </>
    ),
  },
  blobs: {
    viewBox: '0 0 640 460',
    body: (
      <>
        <circle className="s-blob" cx="560" cy="70" r="150" />
        <circle className="s-blob s-b3" cx="380" cy="250" r="70" />
        <circle className="s-blob s-b2" cx="90" cy="420" r="110" />
      </>
    ),
  },
  rings: {
    viewBox: '0 0 640 300',
    align: 'xMidYMid',
    body: (
      <>
        <circle className="s-ring s-spin" cx="320" cy="150" r="128" />
        <circle className="s-ring s-spin s-back" cx="320" cy="150" r="196" />
      </>
    ),
  },
};

function Shapes({
  kind = 'blobs',
  className,
  ...props
}: Omit<React.ComponentProps<'svg'>, 'children'> & {
  /** orbit (tasks), drops (files), branch (Daybranch), rings (around centred text) or blobs (anything). */
  kind?: ShapesKind;
}) {
  const { viewBox, align = 'xMaxYMin', body } = KINDS[kind];
  return (
    <svg
      data-slot="shapes"
      data-kind={kind}
      viewBox={viewBox}
      preserveAspectRatio={`${align} slice`}
      aria-hidden="true"
      focusable="false"
      className={cn(
        'pointer-events-none absolute inset-0 -z-10 size-full text-[color:var(--tile-tone,var(--ink))]',
        className,
      )}
      {...props}
    >
      {body}
    </svg>
  );
}

export { Shapes, type ShapesKind };
