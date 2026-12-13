import * as React from 'react';
import {
  ArchiveIcon,
  ArrowBendUpLeftIcon,
  CaretLeftIcon,
  EnvelopeSimpleIcon,
  MagnifyingGlassIcon,
  PaperPlaneRightIcon,
  PaperPlaneTiltIcon,
  StarIcon,
  TrayIcon,
} from '@phosphor-icons/react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/ui/mark';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Prose } from '@/components/ui/typography';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ data */

type FolderId = 'inbox' | 'starred' | 'sent' | 'archive';
type Pane = 'folders' | 'list' | 'message';
type Filter = 'all' | 'unread';

type Message = {
  id: string;
  /** Where the message lives; Starred is a view across folders. */
  folder: 'inbox' | 'sent' | 'archive';
  /** The other person: the sender, or the recipient for sent messages. */
  person: string;
  email: string;
  subject: string;
  preview: string;
  body: string[];
  time: string;
  unread: boolean;
  starred: boolean;
};

const initialMessages: Message[] = [
  {
    id: 'm1',
    folder: 'inbox',
    person: 'Selin Kaya',
    email: 'selin@fezcode.studio',
    subject: 'Photos from the site visit',
    preview: 'I dropped all 48 photos from this morning. The ones of the north wall are the useful ones.',
    body: [
      'Hi Ayşe,',
      'I dropped all 48 photos from this morning. The ones of the north wall are the useful ones; the rest are mostly for the record.',
      'The drop expires tomorrow at noon, so save anything you want to keep before then.',
      'Thanks, Selin',
    ],
    time: '09:42',
    unread: false,
    starred: true,
  },
  {
    id: 'm2',
    folder: 'inbox',
    person: 'Emre Yıldız',
    email: 'emre@fezcode.studio',
    subject: 'Beta build is ready for testing',
    preview: 'Build 2.4 beta 3 is up. Recurring tasks are in, and the week view should feel faster.',
    body: [
      'Morning,',
      'Build 2.4 beta 3 is up. Recurring tasks are in, and the week view should feel faster on older phones.',
      'Could you try signing in on a slow connection? That is the one thing I could not test properly.',
      'Emre',
    ],
    time: '08:15',
    unread: true,
    starred: false,
  },
  {
    id: 'm3',
    folder: 'inbox',
    person: 'Drops',
    email: 'hello@drops.fezcode.studio',
    subject: 'Your drop expires in one hour',
    preview: 'Quarterly plan.pdf was opened twice. It will be deleted at 10:30 unless you keep it.',
    body: [
      'Quarterly plan.pdf was opened twice. It will be deleted at 10:30 unless you keep it.',
      'Open Drops on any of your devices to keep it for another day.',
    ],
    time: '07:30',
    unread: true,
    starred: false,
  },
  {
    id: 'm4',
    folder: 'inbox',
    person: 'Mert Aydın',
    email: 'mert@fezcode.studio',
    subject: 'Interview notes for Thursday',
    preview: 'Here are my notes on the three designers. Two of them stood out, for different reasons.',
    body: [
      'Hi both,',
      'Here are my notes on the three designers we met. Two of them stood out, for different reasons: one for her type work, one for how he talked about trade-offs.',
      'Can we pick who comes back for a second interview by Thursday?',
      'Mert',
    ],
    time: 'Yesterday',
    unread: true,
    starred: false,
  },
  {
    id: 'm5',
    folder: 'inbox',
    person: 'Zeynep Arslan',
    email: 'zeynep@arslan-muhasebe.com',
    subject: 'Invoice for November',
    preview: 'The November invoice is attached. Payment is due on the 20th, as usual.',
    body: ['Hello Ayşe,', 'The November invoice is attached. Payment is due on the 20th, as usual.', 'Best wishes, Zeynep'],
    time: 'Yesterday',
    unread: false,
    starred: false,
  },
  {
    id: 'm6',
    folder: 'inbox',
    person: 'Can Öztürk',
    email: 'can@fezcode.studio',
    subject: 'Fonts for the landing page',
    preview: 'I put the licensed font files in a drop. Use the variable versions; the static ones are a fallback.',
    body: [
      'Hey,',
      'I put the licensed font files in a drop. Use the variable versions; the static ones are only a fallback for old browsers.',
      'Can',
    ],
    time: 'Mon',
    unread: false,
    starred: true,
  },
  {
    id: 'm7',
    folder: 'sent',
    person: 'Selin Kaya',
    email: 'selin@fezcode.studio',
    subject: 'Re: Flat contract',
    preview: 'Signed and dropped back to you. Let me know when the landlord has it.',
    body: ['Signed and dropped back to you. Let me know when the landlord has it.', 'Ayşe'],
    time: 'Mon',
    unread: false,
    starred: false,
  },
  {
    id: 'm8',
    folder: 'archive',
    person: 'Deniz Şahin',
    email: 'deniz@fezcode.studio',
    subject: 'Moving the studio day to Friday',
    preview: 'Thursday clashes with the client visit, so the studio day moves to Friday this week.',
    body: ['Hi all,', 'Thursday clashes with the client visit, so the studio day moves to Friday this week.', 'Deniz'],
    time: '2 Dec',
    unread: false,
    starred: false,
  },
];

const folders: { id: FolderId; label: string; Icon: typeof TrayIcon }[] = [
  { id: 'inbox', label: 'Inbox', Icon: TrayIcon },
  { id: 'starred', label: 'Starred', Icon: StarIcon },
  { id: 'sent', label: 'Sent', Icon: PaperPlaneTiltIcon },
  { id: 'archive', label: 'Archive', Icon: ArchiveIcon },
];

function inFolder(messages: Message[], folder: FolderId) {
  return folder === 'starred' ? messages.filter((m) => m.starred) : messages.filter((m) => m.folder === folder);
}

/* ------------------------------------------------------- phone detection */

const PHONE_QUERY = '(max-width: 767px)';

function subscribePhone(onChange: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const isPhoneNow = () => typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches;
const isPhoneOnServer = () => false;

function useIsPhone() {
  return React.useSyncExternalStore(subscribePhone, isPhoneNow, isPhoneOnServer);
}

/* ---------------------------------------------------------------- block */

export default function InboxBlock() {
  const isPhone = useIsPhone();
  const [messages, setMessages] = React.useState(initialMessages);
  const [folder, setFolder] = React.useState<FolderId>('inbox');
  const [filter, setFilter] = React.useState<Filter>('all');
  const [query, setQuery] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>('m1');
  const [pane, setPane] = React.useState<Pane>('list');
  const [reply, setReply] = React.useState('');
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const replyRef = React.useRef<HTMLTextAreaElement>(null);
  const listHeadingId = React.useId();
  const subjectId = React.useId();
  const replyId = React.useId();

  const folderLabel = folders.find((f) => f.id === folder)?.label ?? 'Inbox';
  const needle = query.trim().toLocaleLowerCase();
  const visible = inFolder(messages, folder).filter(
    (m) =>
      (filter === 'all' || m.unread) &&
      (!needle || `${m.person} ${m.subject} ${m.preview}`.toLocaleLowerCase().includes(needle)),
  );
  const selected = messages.find((m) => m.id === selectedId) ?? null;

  function counts(id: FolderId) {
    const list = inFolder(messages, id);
    return id === 'inbox' ? list.filter((m) => m.unread).length : list.length;
  }

  function openFolder(id: FolderId) {
    setFolder(id);
    setSelectedId(inFolder(messages, id)[0]?.id ?? null);
    setPane('list');
  }

  function openMessage(id: string) {
    setSelectedId(id);
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, unread: false } : m)));
    setReply('');
    setSentTo(null);
    setPane('message');
  }

  function patchSelected(patch: Partial<Message>) {
    if (!selected) return;
    setMessages((list) => list.map((m) => (m.id === selected.id ? { ...m, ...patch } : m)));
  }

  function archiveSelected() {
    if (!selected) return;
    const index = visible.findIndex((m) => m.id === selected.id);
    const next = visible[index + 1] ?? visible[index - 1];
    patchSelected({ folder: 'archive', unread: false });
    setSelectedId(next && next.id !== selected.id ? next.id : null);
    if (isPhone) setPane('list');
  }

  /* Folders */
  const foldersPane = (
    <nav aria-label="Folders" className="flex h-full flex-col gap-1 overflow-y-auto bg-sunken p-3">
      <p className="px-3 pt-2 pb-1.5 text-[14px] text-soft">Folders</p>
      <ul className="grid gap-1">
        {folders.map(({ id, label, Icon }) => {
          const count = counts(id);
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={folder === id ? 'true' : undefined}
                onClick={() => openFolder(id)}
                className={cn(
                  'flex h-11 w-full min-w-0 cursor-pointer items-center gap-3 rounded-full px-3 text-left text-[15px] font-medium',
                  'transition-colors duration-200 ease-day hover:bg-wash',
                  'aria-[current]:bg-accent-tint aria-[current]:text-accent-ink',
                )}
              >
                <Icon weight="bold" aria-hidden className="size-5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{label}</span>{' '}
                {count > 0 ? (
                  <span className="shrink-0 text-[13px] font-semibold tabular-nums">
                    {count}
                    {/* The space must sit outside the hidden span, or the name reads "3unread". */}{' '}
                    <span className="sr-only">{id === 'inbox' ? 'unread' : count === 1 ? 'message' : 'messages'}</span>
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  /* Message list */
  const listPane = (
    <section aria-labelledby={listHeadingId} className="flex h-full min-w-0 flex-col bg-paper">
      <div className="grid shrink-0 gap-3 border-b border-line p-4">
        <div className="flex min-w-0 items-center gap-2">
          {isPhone ? (
            <Button variant="quiet" size="sm" className="rounded-full pl-2.5" onClick={() => setPane('folders')}>
              <CaretLeftIcon weight="bold" aria-hidden />
              Folders
            </Button>
          ) : null}
          <h2 id={listHeadingId} className="min-w-0 flex-1 truncate text-[24px] leading-tight">
            {folderLabel}
          </h2>
        </div>
        <div className="relative">
          <MagnifyingGlassIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-soft"
          />
          <Input
            type="search"
            aria-label="Search messages"
            placeholder="Search messages"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-11"
          />
        </div>
        <ToggleGroup
          type="single"
          size="sm"
          aria-label="Show"
          value={filter}
          onValueChange={(value) => {
            if (value) setFilter(value as Filter);
          }}
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="unread">Unread</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        {visible.length ? (
          <ul aria-label="Messages" className="grid gap-1 p-2">
            {visible.map((m) => (
              <li key={m.id} className="min-w-0">
                <button
                  type="button"
                  aria-current={m.id === selectedId ? 'true' : undefined}
                  onClick={() => openMessage(m.id)}
                  className={cn(
                    'grid w-full min-w-0 cursor-pointer gap-1 rounded-card px-4 py-3 text-left',
                    'transition-colors duration-200 ease-day hover:bg-wash',
                    'aria-[current]:bg-accent-tint aria-[current]:hover:bg-accent-tint',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {m.unread ? (
                      <>
                        <span aria-hidden className="size-2 shrink-0 rounded-full bg-accent" />
                        <span className="sr-only">Unread, </span>
                      </>
                    ) : null}
                    <span className={cn('min-w-0 flex-1 truncate text-[15px]', m.unread ? 'font-semibold' : 'font-medium')}>
                      {m.folder === 'sent' ? `To ${m.person}` : m.person}
                    </span>
                    <span className="shrink-0 text-[13px] text-soft">{m.time}</span>
                  </span>
                  <span className={cn('truncate text-[15px]', m.unread && 'font-semibold')}>{m.subject}</span>
                  <span className="line-clamp-2 text-sm text-soft">{m.preview}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-6 py-10 text-center text-[15px] text-soft">
            {needle || filter === 'unread' ? 'No messages match.' : 'Nothing here yet.'}
          </p>
        )}
      </ScrollArea>
    </section>
  );

  /* Reading pane */
  const readingPane = selected ? (
    <article aria-labelledby={subjectId} className="flex h-full min-w-0 flex-col bg-panel">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        {isPhone ? (
          <Button variant="quiet" size="sm" className="rounded-full pl-2.5" onClick={() => setPane('list')}>
            <CaretLeftIcon weight="bold" aria-hidden />
            {folderLabel}
          </Button>
        ) : (
          <span />
        )}
        <ButtonGroup aria-label="Message actions">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon-sm" aria-label="Reply" onClick={() => replyRef.current?.focus()}>
                <ArrowBendUpLeftIcon weight="bold" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Reply</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Star"
                aria-pressed={selected.starred}
                onClick={() => patchSelected({ starred: !selected.starred })}
              >
                <StarIcon
                  weight={selected.starred ? 'fill' : 'bold'}
                  aria-hidden
                  className={selected.starred ? 'text-brass-deep' : undefined}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{selected.starred ? 'Remove star' : 'Star'}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon-sm" aria-label="Mark as unread" onClick={() => patchSelected({ unread: true })}>
                <EnvelopeSimpleIcon weight="bold" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Mark as unread</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Archive"
                disabled={selected.folder === 'archive'}
                onClick={archiveSelected}
              >
                <ArchiveIcon weight="bold" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Archive</TooltipContent>
          </Tooltip>
        </ButtonGroup>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="grid gap-5 p-5 sm:p-7">
          <h2 id={subjectId} className="text-[clamp(24px,3vw,30px)] leading-tight break-words">
            {selected.subject}
          </h2>
          <div className="flex min-w-0 items-center gap-3">
            <Avatar>
              <AvatarFallback name={selected.folder === 'sent' ? 'Ayşe Demir' : selected.person} />
            </Avatar>
            <div className="grid min-w-0 flex-1 gap-0.5">
              <p className="truncate text-[15px] font-semibold">
                {selected.folder === 'sent' ? 'Ayşe Demir' : selected.person}
              </p>
              <p className="truncate text-sm text-soft">
                {selected.folder === 'sent' ? `To ${selected.person}, ${selected.email}` : selected.email}
              </p>
            </div>
            <p className="shrink-0 text-sm text-soft">{selected.time}</p>
          </div>
          <Prose className="text-[16px] break-words">
            {selected.body.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </Prose>
        </div>
      </ScrollArea>

      <form
        className="grid shrink-0 gap-3 border-t border-line p-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reply.trim()) return;
          setSentTo(selected.person);
          setReply('');
        }}
      >
        <Label htmlFor={replyId} className="sr-only">
          {`Reply to ${selected.person}`}
        </Label>
        <Textarea
          ref={replyRef}
          id={replyId}
          value={reply}
          placeholder={`Reply to ${selected.person}`}
          onChange={(event) => {
            setReply(event.target.value);
            setSentTo(null);
          }}
          className="min-h-20"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="min-h-5 text-sm font-medium text-accent-ink">
            {sentTo ? `Reply sent to ${sentTo}.` : ''}
          </p>
          <Button type="submit" size="sm" disabled={!reply.trim()}>
            <PaperPlaneRightIcon weight="bold" aria-hidden />
            Send
          </Button>
        </div>
      </form>
    </article>
  ) : (
    <div className="flex h-full items-center justify-center bg-panel p-8">
      <p className="text-center text-[15px] text-soft">Pick a message to read it here.</p>
    </div>
  );

  return (
    <div data-accent="sage" className="flex h-svh min-h-svh flex-col bg-paper text-ink">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line px-4 sm:px-5">
        <Logo markSize={26}>Drops</Logo>
        <Avatar size="sm">
          <AvatarFallback name="Ayşe Demir" />
        </Avatar>
      </header>
      <main className="min-h-0 flex-1">
        <h1 className="sr-only">Drops messages</h1>
        {isPhone ? (
          <div className="h-full">
            {pane === 'folders' ? foldersPane : pane === 'message' ? readingPane : listPane}
          </div>
        ) : (
          <ResizablePanelGroup orientation="horizontal">
            <ResizablePanel id="folders" defaultSize="22" minSize="16" maxSize="32">
              {foldersPane}
            </ResizablePanel>
            <ResizableHandle withHandle aria-label="Resize folders" />
            <ResizablePanel id="messages" defaultSize="36" minSize="26">
              {listPane}
            </ResizablePanel>
            <ResizableHandle withHandle aria-label="Resize message list" />
            <ResizablePanel id="reading" minSize="30">
              {readingPane}
            </ResizablePanel>
          </ResizablePanelGroup>
        )}
      </main>
    </div>
  );
}
