import { signInWithPopup, updateProfile } from "firebase/auth";
import { auth } from "@/src/lib/firebase";
import { syncUser } from "@/src/modules/auth/model/auth-api";
import { authProviderFor, type SocialProvider } from "@/src/modules/auth/model/auth-providers";

/** Apple's "hide my e-mail" addresses make a meaningless name. */
const APPLE_RELAY_DOMAIN = "privaterelay.appleid.com";

/**
 * Google/Apple popup sign-in (also creates the account on first use), then
 * registers the user in the API. Apple's web flow never returns the person's
 * name to Firebase, so a missing display name falls back to the e-mail's
 * local part, like the app does for Google.
 */
export async function socialSignIn(provider: SocialProvider): Promise<void> {
  const cred = await signInWithPopup(auth, authProviderFor(provider));
  if (!cred.user.displayName) {
    const email = cred.user.email ?? "";
    const fallback = email && !email.endsWith(APPLE_RELAY_DOMAIN) ? email.split("@")[0] : "Usuário";
    await updateProfile(cred.user, { displayName: fallback });
  }
  await syncUser(await cred.user.getIdToken(true));
}

/** Closing the popup is the user's choice, not an error to show. */
export function isPopupDismissed(code: string): boolean {
  return code.includes("popup-closed-by-user") || code.includes("cancelled-popup-request");
}
