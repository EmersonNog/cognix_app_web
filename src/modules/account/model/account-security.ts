import { FirebaseError } from "firebase/app";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  updatePassword,
  type User,
} from "firebase/auth";
import { auth } from "@/src/lib/firebase";
import { authProviderFor } from "@/src/modules/auth/model/auth-providers";
import { isPopupDismissed } from "@/src/modules/auth/model/social-sign-in";
import { deleteAccountOnServer } from "@/src/modules/account/model/account-api";

/** What the person types to unlock the permanent deletion. */
export const DELETE_CONFIRMATION_TEXT = "EXCLUIR";

/** How the account signs in (the app's _providerIds / _providerLabel). */
export type AccountProviders = {
  password: boolean;
  google: boolean;
  apple: boolean;
  label: string;
};

export function accountProviders(user: User | null): AccountProviders {
  const ids = new Set((user?.providerData ?? []).map((p) => p.providerId).filter(Boolean));
  // An account with no linked provider is treated as e-mail and password, like the app.
  if (ids.size === 0 && user) ids.add("password");
  const password = ids.has("password");
  const google = ids.has("google.com");
  const apple = ids.has("apple.com");
  let label = "Conta autenticada";
  if (password && google) label = "Email e Google";
  else if (password && apple) label = "Email e Apple";
  else if (password) label = "Email e senha";
  else if (google) label = "Google";
  else if (apple) label = "Apple";
  return { password, google, apple, label };
}

async function reauthenticateWithPassword(user: User, password: string): Promise<void> {
  if (!user.email) throw new FirebaseError("auth/missing-email", "missing-email");
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  await user.getIdToken(true);
}

export async function changePassword(user: User, currentPassword: string, newPassword: string): Promise<void> {
  await reauthenticateWithPassword(user, currentPassword);
  await updatePassword(user, newPassword);
}

/** Thrown when the person closes the Google/Apple window: shown as a notice, not an error. */
export class ReauthCancelled extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReauthCancelled";
  }
}

/**
 * The app's _handleDeleteAccount after the confirmations: proves identity
 * again (password, or the Google/Apple window), asks the API to erase the
 * account, then signs out of this browser.
 */
export async function deleteAccount(user: User, providers: AccountProviders, password: string): Promise<void> {
  if (providers.password) {
    await reauthenticateWithPassword(user, password);
  } else if (providers.google || providers.apple) {
    const provider = providers.google ? "google" : "apple";
    try {
      await reauthenticateWithPopup(user, authProviderFor(provider));
    } catch (err) {
      if (err instanceof FirebaseError && isPopupDismissed(err.code)) {
        throw new ReauthCancelled(
          provider === "google" ? "Confirmação com Google cancelada." : "Confirmação com Apple cancelada.",
        );
      }
      throw err;
    }
    await user.getIdToken(true);
  } else {
    await user.getIdToken(true);
  }

  await deleteAccountOnServer();
  await signOut(auth);
}
