import { FirebaseError } from "firebase/app";

const MESSAGES: Record<string, string> = {
  // Firebase's e-mail enumeration protection answers every bad login with
  // invalid-credential, so the message can't say which of the two is wrong.
  "user-not-found": "E-mail ou senha incorretos.",
  "wrong-password": "E-mail ou senha incorretos.",
  "invalid-credential": "E-mail ou senha incorretos.",
  "invalid-email": "E-mail inválido.",
  "missing-password": "Digite sua senha.",
  "user-disabled": "Conta desativada.",
  "too-many-requests": "Muitas tentativas. Espere alguns minutos e tente de novo.",
  "network-request-failed": "Sem conexão. Verifique sua internet.",
  "email-already-in-use": "Este e-mail já tem conta. Entre com ele ou recupere a senha.",
  "weak-password": "Senha fraca. Use ao menos 6 caracteres.",
  "operation-not-allowed": "Esse tipo de login não está disponível.",
  "missing-google-id-token": "Falha ao obter token do Google.",
  "popup-blocked": "O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.",
  "cancelled-popup-request": "Já existe uma janela de login aberta.",
  "account-exists-with-different-credential":
    "Este e-mail já entra de outro jeito (e-mail e senha ou Apple). Use a mesma forma do app.",
  "unauthorized-domain": "Login com Google indisponível neste endereço.",
};

/** Firebase Auth error code ("auth/…") of a thrown value, or "" for anything else. */
export function authErrorCode(err: unknown): string {
  return err instanceof FirebaseError ? err.code : "";
}

/** What the person was doing: account actions get the app's own wording (AuthAction in the app). */
export type AuthAction = "signIn" | "updatePassword" | "deleteAccount";

/** Account-screen codes and fallbacks (lib/utils/firebase_auth_errors.dart). */
const ACCOUNT_MESSAGES: Record<Exclude<AuthAction, "signIn">, { messages: Record<string, string>; fallback: string }> = {
  updatePassword: {
    messages: {
      "user-not-found": "E-mail não encontrado.",
      "wrong-password": "A senha atual informada está incorreta.",
      "invalid-credential": "A senha atual informada está incorreta.",
      "weak-password": "A nova senha precisa ser mais forte.",
      "requires-recent-login": "Confirme sua senha novamente para concluir a alteração.",
      "missing-email": "Não foi possível identificar o email da conta atual.",
    },
    fallback: "Não foi possível atualizar sua senha agora.",
  },
  deleteAccount: {
    messages: {
      "user-not-found": "E-mail não encontrado.",
      "wrong-password": "A senha atual informada está incorreta.",
      "invalid-credential": "A senha atual informada está incorreta.",
      "requires-recent-login": "Confirme sua identidade novamente antes de excluir a conta.",
      "user-mismatch": "A conta escolhida não corresponde à sessão atual.",
      "missing-email": "Não foi possível identificar os dados da conta atual.",
      "popup-blocked":
        "O navegador bloqueou a janela de confirmação. Permita pop-ups para este site e tente de novo.",
    },
    fallback: "Não foi possível excluir sua conta agora.",
  },
};

export function authErrorMessage(code: string, action: AuthAction = "signIn"): string {
  const key = code.replace("auth/", "");
  if (action === "signIn") return MESSAGES[key] ?? "Ocorreu um erro. Tente novamente.";
  const account = ACCOUNT_MESSAGES[action];
  return account.messages[key] ?? MESSAGES[key] ?? account.fallback;
}
