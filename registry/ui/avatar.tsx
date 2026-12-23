import * as React from 'react';
import { Avatar as AvatarPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/*
 * A round picture of a person. Until the image loads (or if it never does),
 * their initials show on a tint picked from their name, so the same person
 * always gets the same colour.
 */
const AVATAR_TONES = {
  terra: 'bg-terra-tint text-terra-ink',
  sage: 'bg-sage-tint text-sage-ink',
  brass: 'bg-brass-tint text-brass-ink',
  indigo: 'bg-indigo-tint text-indigo-ink',
  blue: 'bg-blue-tint text-blue-ink',
} as const;

type AvatarTone = keyof typeof AVATAR_TONES;

const TONE_ORDER: AvatarTone[] = ['terra', 'sage', 'brass', 'indigo'];

/** The tint a name always gets. */
function avatarTone(name: string): AvatarTone {
  let hash = 0;
  for (const ch of name.trim().toLocaleLowerCase()) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return TONE_ORDER[hash % TONE_ORDER.length];
}

/** "Ada Lovelace" becomes "AL", "Drops" becomes "D". */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = Array.from(words[0])[0] ?? '';
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? '') : '';
  return (first + last).toLocaleUpperCase();
}

const avatarVariants = cva('relative flex shrink-0 overflow-hidden rounded-full select-none', {
  variants: {
    size: {
      sm: 'size-8 text-xs',
      md: 'size-10 text-sm',
      lg: 'size-14 text-lg',
    },
  },
  defaultVariants: { size: 'md' },
});

function Avatar({
  className,
  size,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Root> & VariantProps<typeof avatarVariants>) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size ?? 'md'}
      className={cn(avatarVariants({ size }), className)}
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn('aspect-square size-full object-cover', className)}
      {...props}
    />
  );
}

function AvatarFallback({
  className,
  name,
  tone,
  children,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Fallback> & {
  /** The person's name: shown as initials and used as the accessible name. */
  name?: string;
  /** Override the tint picked from the name. */
  tone?: AvatarTone;
}) {
  const resolved = tone ?? (name ? avatarTone(name) : undefined);
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      data-tone={resolved}
      role={name ? 'img' : undefined}
      aria-label={name}
      className={cn(
        'flex size-full items-center justify-center rounded-full leading-none font-semibold',
        resolved ? AVATAR_TONES[resolved] : 'bg-wash text-ink',
        className,
      )}
      {...props}
    >
      {children ?? (name ? initials(name) : null)}
    </AvatarPrimitive.Fallback>
  );
}

/** Overlapping avatars, each ringed in the page colour. */
function AvatarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        'flex items-center -space-x-2',
        '*:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-paper',
        className,
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarFallback, AvatarGroup, AvatarImage, avatarTone, initials as avatarInitials, type AvatarTone };
