import type { SocialProvider } from "@/src/modules/auth/model/auth-providers";
import { Button } from "@/src/shared/view/components/cognix-ui";

/**
 * Social sign-in, as in the app's AuthSocialSection: Google as a hairline
 * button, Apple filled ink-on-white / white-on-ink per Apple's guidelines.
 */
export function SocialButtons({
  onSelect,
  disabled,
}: {
  onSelect: (provider: SocialProvider) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-3 short:gap-2.5 tiny:gap-2">
      <Button variant="outline" block onClick={() => onSelect("google")} disabled={disabled} className="text-[16px]">
        <GoogleIcon />
        Continuar com Google
      </Button>
      <Button variant="ink" block onClick={() => onSelect("apple")} disabled={disabled} className="text-[16px]">
        <AppleIcon />
        Continuar com Apple
      </Button>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.37 12.56c-.02-2.24 1.83-3.32 1.91-3.37-1.04-1.52-2.66-1.73-3.24-1.75-1.38-.14-2.69.81-3.39.81-.7 0-1.78-.79-2.93-.77-1.5.02-2.89.88-3.66 2.22-1.56 2.71-.4 6.72 1.12 8.92.75 1.08 1.63 2.29 2.79 2.24 1.12-.04 1.54-.72 2.9-.72 1.35 0 1.73.72 2.92.7 1.21-.02 1.97-1.09 2.71-2.18.85-1.25 1.2-2.47 1.22-2.53-.03-.01-2.33-.9-2.35-3.57zM14.14 5.98c.62-.75 1.04-1.79.92-2.83-.89.04-1.97.59-2.61 1.34-.57.66-1.07 1.72-.94 2.74.99.08 2.01-.5 2.63-1.25z" />
    </svg>
  );
}
