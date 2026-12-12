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

export function authErrorMessage(code: string): string {
  const key = code.replace("auth/", "");
  return MESSAGES[key] ?? "Ocorreu um erro. Tente novamente.";
}
