"use client";

import { useState } from "react";
import { FirebaseError } from "firebase/app";
import { auth } from "@/src/lib/firebase";
import { authErrorMessage } from "@/src/modules/auth/model/auth-errors";
import { accountProviders, changePassword } from "@/src/modules/account/model/account-security";
import type { AccountMessage } from "@/src/modules/account/controller/account-message";

/** The app's _handlePasswordUpdate: same checks, order and messages. */
export function useChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState<AccountMessage | null>(null);

  async function submit() {
    const user = auth.currentUser;
    if (!user) {
      setMessage({ type: "error", text: "Sua sessão expirou. Entre novamente para atualizar a senha." });
      return;
    }
    if (!accountProviders(user).password) {
      setMessage({
        type: "info",
        text: "Sua conta não usa senha local. O acesso é gerenciado pelo provedor atual.",
      });
      return;
    }
    if (currentPassword.length < 6) {
      setMessage({ type: "info", text: "Informe sua senha atual para confirmar a alteração." });
      return;
    }
    if (newPassword.length < 6) {
      setMessage({ type: "info", text: "A nova senha precisa ter ao menos 6 caracteres." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: "info", text: "A confirmação da nova senha não confere." });
      return;
    }
    if (newPassword === currentPassword) {
      setMessage({ type: "info", text: "Escolha uma senha nova diferente da atual." });
      return;
    }

    setUpdating(true);
    setMessage(null);
    try {
      await changePassword(user, currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage({ type: "success", text: "Senha atualizada com sucesso." });
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err instanceof FirebaseError
            ? authErrorMessage(err.code, "updatePassword")
            : "Não foi possível atualizar sua senha agora. Tente novamente.",
      });
    } finally {
      setUpdating(false);
    }
  }

  return {
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    updating,
    message,
    submit,
  };
}
