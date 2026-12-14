import { auth } from "@/src/lib/firebase";
import { api } from "@/src/lib/api-client";
import { parseAiUsageSummary, type AiUsageSummary } from "@/src/modules/account/model/ai-usage";

/** Same wait as the app's apiTimeout. */
const DELETE_TIMEOUT_MS = 15_000;

/** Server refusal with the message the app shows for it (AccountApiException). */
export class AccountApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountApiError";
  }
}

export async function fetchAiUsage(): Promise<AiUsageSummary> {
  return parseAiUsageSummary(await api.get<unknown>("/ai/usage"));
}

/**
 * `DELETE /users/account` (deleteCurrentAccountFromBackend in the app): the
 * API wipes the user's data and the Firebase user. It refuses with 403 unless
 * the token comes from a sign-in in the last 5 minutes, so the token is
 * always refreshed right after reauthentication.
 */
export async function deleteAccountOnServer(): Promise<void> {
  const token = await auth.currentUser?.getIdToken(true);
  if (!token) throw new Error("Usuário não autenticado.");

  let response: Response;
  try {
    response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/users/account`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(DELETE_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new AccountApiError("A exclusão demorou demais para responder. Tente novamente.");
    }
    throw new AccountApiError("Sem conexão. Verifique sua internet e tente novamente.");
  }

  if (response.status === 200) return;
  if (response.status === 403) {
    throw new AccountApiError("Confirme sua identidade novamente para concluir a exclusão da conta.");
  }
  throw new AccountApiError(`Não foi possível excluir sua conta agora (${response.status}).`);
}
