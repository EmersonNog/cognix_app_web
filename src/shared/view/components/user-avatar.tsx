import multiavatar from "@multiavatar/multiavatar";

/**
 * Avatar drawn from its seed with Multiavatar, the same art the app draws with
 * random_avatar (RandomAvatar(seed)): one seed, one face on both. Generated
 * locally, no image service.
 */
export function avatarDataUrl(seed: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(multiavatar(seed))}`;
}

export function UserAvatar({ seed, size, className }: { seed: string; size: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL, nothing to optimize
    <img src={avatarDataUrl(seed)} alt="" width={size} height={size} className={className} />
  );
}
