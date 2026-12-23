import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Flow, type FlowPalette } from '@/components/ui/flow';

const palettes: FlowPalette[] = ['hero', 'sage', 'terra', 'brass', 'indigo', 'blue', 'ink'];

export default function FlowDemo() {
  const [palette, setPalette] = React.useState<FlowPalette>('hero');
  const [surging, setSurging] = React.useState(false);
  return (
    <div className="flex flex-col gap-4">
      <Flow
        palette={palette}
        surging={surging}
        className="flex min-h-72 flex-col justify-end gap-3 rounded-tile p-8"
        onPointerEnter={() => setSurging(true)}
        onPointerLeave={() => setSurging(false)}
      >
        <h3 className={palette === 'ink' ? 'text-5xl text-on-ink' : 'text-5xl'}>Put a file in.</h3>
        <p className={palette === 'ink' ? 'text-on-ink/80' : 'text-soft'}>Hover to make the field surge.</p>
      </Flow>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Palette">
        {palettes.map((p) => (
          <Button key={p} size="sm" variant={p === palette ? 'ink' : 'quiet'} aria-pressed={p === palette} onClick={() => setPalette(p)}>
            {p}
          </Button>
        ))}
      </div>
    </div>
  );
}
