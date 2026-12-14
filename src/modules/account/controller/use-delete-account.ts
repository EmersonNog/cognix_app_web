"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import { auth } from "@/src/lib/firebase";
import { authErrorMessage } from "@/src/modules/auth/model/auth-errors";
import { AUTH_ROUTES } from "@/src/modules/auth/model/auth-routes";
import { AccountApiError } from "@/src/modules/account/model/account-api";
import {
  DELETE_CONFIRMATION_TEXT,
  ReauthCancelled,
  accountProviders,
  deleteAccount,
} from "@/src/modules/account/model/account-security";
import type { AccountMessage } from "@/src/modules/account/controller/account-message";

/**
 * The app's danger zone: opens on "Quero excluir minha conta", checks the
 * typed EXCLUIR and the password, asks for a final confirmation, then deletes
 * and goes to the login screen.
 */
export function useDeleteAccount() {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<AccountMessage | null>(null);

  function request() {
    if (!auth.currentUser) {
      setMessage({ type: "error", text: "Sua sessão expirou. Entre novamente para excluir a conta." });
      return;
    }
    if (confirmation.trim().toUpperCase() !== DELETE_CONFIRMATION_TEXT) {
      setMessage({ type: "info", text: `Digite ${DELETE_CONFIRMATION_TEXT} para liberar a exclusão definitiva.` });
      return;
    }
    if (accountProviders(auth.currentUser).password && password.trim().length < 6) {
      setMessage({ type: "info", text: "Confirme sua senha atual para continuar." });
      return;
    }
    setMessage(null);
    setConfirming(true);
  }

  async function confirm() {
    setConfirming(false);
    const user = auth.currentUser;
    if (!user) return;
    setDeleting(true);
    try {
      await deleteAccount(user, accountProviders(user), password);
      router.replace(AUTH_ROUTES.login);
    } catch (err) {
      setDeleting(false);
      if (err instanceof ReauthCancelled) {
        setMessage({ type: "info", text: err.message });
      } else if (err instanceof AccountApiError) {
        setMessage({ type: "error", text: err.message });
      } else if (err instanceof FirebaseError) {
        setMessage({ type: "error", text: authErrorMessage(err.code, "deleteAccount") });
      } else {
        setMessage({ type: "error", text: "Não foi possível excluir sua conta agora. Tente novamente." });
      }
    }
  }

  function collapse() {
    setExpanded(false);
    setMessage(null);
  }

  return {
    expanded,
    expand: () => setExpanded(true),
    collapse,
    confirmation,
    setConfirmation,
    password,
    setPassword,
    confirming,
    cancelConfirm: () => setConfirming(false),
    request,
    confirm,
    deleting,
    message,
  };
}
