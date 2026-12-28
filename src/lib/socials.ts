export type SocialIconName =
  'x' | 'instagram' | 'linkedin' | 'github' | 'youtube' | 'tiktok' | 'email' | 'rss';

export type Social = { icon: SocialIconName; label: string; href: string };

export const X_URL = 'https://x.com/ojoaostoll';

// The order here is the order they show up everywhere on the site.
export const SOCIALS: readonly Social[] = [
  { icon: 'x', label: 'x', href: X_URL },
  { icon: 'instagram', label: 'instagram', href: 'https://instagram.com/ojoaostoll' },
  { icon: 'linkedin', label: 'linkedin', href: 'https://linkedin.com/in/joaostoll' },
  { icon: 'github', label: 'github', href: 'https://github.com/joaoantoniocoelho' },
  { icon: 'youtube', label: 'youtube', href: 'https://www.youtube.com/@ojoaostoll' },
  { icon: 'tiktok', label: 'tiktok', href: 'https://www.tiktok.com/@ojoaostoll' },
];

// The networks he publishes on, in the order the calls to follow show them.
export const FOLLOW: readonly Social[] = (
  ['youtube', 'instagram', 'tiktok', 'x', 'linkedin'] as const
).map((icon) => {
  const social = SOCIALS.find((candidate) => candidate.icon === icon);
  if (!social) throw new Error(`no address for ${icon}`);
  return social;
});

// What to type in the search of a network: "@ojoaostoll", or "in/joaostoll" on linkedin.
export function handleOf(social: Social): string {
  return new URL(social.href).pathname.slice(1).replace(/^@?(?!in\/)/, '@');
}
