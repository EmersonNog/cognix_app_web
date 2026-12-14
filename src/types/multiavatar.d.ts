declare module "@multiavatar/multiavatar" {
  /** SVG markup of the Multiavatar drawn from `seed` (same art as the app's random_avatar). */
  export default function multiavatar(seed: string, sansEnv?: boolean): string;
}
