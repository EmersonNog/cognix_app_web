"use client";

import { useState } from "react";
import { useChangePassword } from "@/src/modules/account/controller/use-change-password";
import type { AccountProviders } from "@/src/modules/account/model/account-security";
import { PasswordInput } from "@/src/modules/auth/view/components/password-input";
import { Button, MessageBox } from "@/src/shared/view/components/cognix-ui";

/** _PasswordSection: change form for e-mail accounts, an explanation for Google/Apple ones. */
export function PasswordSection({ providers }: { providers: AccountProviders }) {
  if (!providers.password) {
    return (
      <section>
        <h2 className="text-[22px] font-semibold text-foreground">Senha</h2>
        <p className="mt-2 text-[15px] leading-[1.45] text-muted">
          Você entra com {providers.label}, então a senha é gerenciada por lá. Para trocar, altere a senha na sua
          conta {providers.label}.
        </p>
      </section>
    );
  }
  return <ChangePasswordForm />;
}

function ChangePasswordForm() {
  const form = useChangePassword();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <section>
      <h2 className="text-[22px] font-semibold text-foreground">Alterar senha</h2>
      <p className="mt-1.5 text-[15px] leading-[1.45] text-muted">
        Confirme a senha atual e escolha uma nova, com pelo menos 6 caracteres.
      </p>
      <form
        noValidate
        className="mt-[18px] grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void form.submit();
        }}
      >
        <PasswordInput
          label="Senha atual"
          value={form.currentPassword}
          onChange={(e) => form.setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          visible={showCurrent}
          onToggle={() => setShowCurrent((v) => !v)}
        />
        <PasswordInput
          label="Nova senha"
          value={form.newPassword}
          onChange={(e) => form.setNewPassword(e.target.value)}
          autoComplete="new-password"
          visible={showNew}
          onToggle={() => setShowNew((v) => !v)}
        />
        <PasswordInput
          label="Repita a nova senha"
          value={form.confirmPassword}
          onChange={(e) => form.setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          visible={showConfirm}
          onToggle={() => setShowConfirm((v) => !v)}
        />
        {form.message && <MessageBox type={form.message.type}>{form.message.text}</MessageBox>}
        <div className="mt-1">
          <Button type="submit" block loading={form.updating}>
            Atualizar senha
          </Button>
        </div>
      </form>
    </section>
  );
}
