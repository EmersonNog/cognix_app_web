import { GoogleAuthProvider, OAuthProvider, type AuthProvider } from "firebase/auth";

export type SocialProvider = "google" | "apple";

export const googleProvider = new GoogleAuthProvider();

/** Sign in with Apple through Firebase's web (code) flow: needs the Services ID set in Firebase. */
export const appleProvider = new OAuthProvider("apple.com");
appleProvider.addScope("email");
appleProvider.addScope("name");
appleProvider.setCustomParameters({ locale: "pt_BR" });

export function authProviderFor(provider: SocialProvider): AuthProvider {
  return provider === "apple" ? appleProvider : googleProvider;
}
