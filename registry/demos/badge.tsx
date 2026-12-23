import { CheckIcon } from '@phosphor-icons/react';

import { Badge } from '@/components/ui/badge';

export default function BadgeDemo() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>Draft</Badge>
        <Badge variant="accent">
          <CheckIcon weight="bold" /> Done
        </Badge>
        <Badge variant="terra">Urban Tasks</Badge>
        <Badge variant="sage">Drops</Badge>
        <Badge variant="brass">Daybranch</Badge>
        <Badge variant="indigo">Cogas</Badge>
        <Badge variant="blue">CDN</Badge>
        <Badge variant="danger">Upload failed</Badge>
        <Badge variant="ink">New</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-tile bg-sage-tint p-6">
        <Badge variant="light">drops.fezcode.studio</Badge>
        <Badge variant="light">Deletes in 52 min</Badge>
        <Badge asChild>
          <a href="/tags/files">files</a>
        </Badge>
      </div>
    </div>
  );
}
