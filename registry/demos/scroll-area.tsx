import * as React from 'react';

import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

const activity = [
  { time: '08:05', text: 'Water the plants', state: 'Done' },
  { time: '08:40', text: 'Pay the electricity bill', state: 'Done' },
  { time: '09:15', text: 'Call the dentist about Thursday', state: 'Snoozed' },
  { time: '10:00', text: 'Review the flat contract', state: 'Done' },
  { time: '11:30', text: 'Book train tickets to Izmir', state: 'Added' },
  { time: '12:10', text: 'Pick up the parcel', state: 'Done' },
  { time: '13:45', text: 'Reply to Ayşe about the weekend', state: 'Added' },
  { time: '15:20', text: 'Return library books', state: 'Snoozed' },
  { time: '16:00', text: 'Buy coffee beans', state: 'Done' },
  { time: '17:30', text: 'Plan next week', state: 'Added' },
];

const drops = [
  { name: 'Receipt.jpg', tone: 'bg-terra-tint text-terra-ink' },
  { name: 'Whiteboard.jpg', tone: 'bg-sage-tint text-sage-ink' },
  { name: 'Quarterly plan.pdf', tone: 'bg-indigo-tint text-indigo-ink' },
  { name: 'Site photos.zip', tone: 'bg-brass-tint text-brass-ink' },
  { name: 'Voice memo.m4a', tone: 'bg-terra-tint text-terra-ink' },
  { name: 'Floor plan.png', tone: 'bg-sage-tint text-sage-ink' },
  { name: 'Contract.pdf', tone: 'bg-indigo-tint text-indigo-ink' },
  { name: 'Slides.key', tone: 'bg-brass-tint text-brass-ink' },
];

export default function ScrollAreaDemo() {
  const activityId = React.useId();
  const dropsId = React.useId();
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-6">
      <section aria-labelledby={activityId} className="rounded-card bg-panel p-2 shadow-pop">
        <h2 id={activityId} className="px-4 pt-3 pb-2 text-[20px] leading-tight">
          Today in Urban Tasks
        </h2>
        <ScrollArea className="h-64 rounded-control">
          <ol className="grid gap-0.5 px-2 pb-2">
            {activity.map(({ time, text, state }) => (
              <li key={time} className="flex items-baseline gap-3 rounded-small px-2 py-2.5 text-[15px]">
                <span className="w-11 shrink-0 text-sm text-soft tabular-nums">{time}</span>
                <span className="min-w-0 flex-1">{text}</span>
                <span className="text-sm text-soft">{state}</span>
              </li>
            ))}
          </ol>
        </ScrollArea>
      </section>

      <section aria-labelledby={dropsId} className="rounded-card bg-panel p-2 shadow-pop">
        <h2 id={dropsId} className="px-4 pt-3 pb-2 text-[20px] leading-tight">
          Recent drops
        </h2>
        <ScrollArea orientation="horizontal" className="w-full rounded-control">
          <ul className="flex w-max gap-3 p-2 pb-4">
            {drops.map(({ name, tone }) => (
              <li
                key={name}
                className={cn('flex h-24 w-32 shrink-0 items-end rounded-card p-3 text-[13px] font-semibold', tone)}
              >
                {name}
              </li>
            ))}
          </ul>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </section>
    </div>
  );
}
