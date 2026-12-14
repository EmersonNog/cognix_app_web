"use client";

import { useState } from "react";
import { useDeleteAccount } from "@/src/modules/account/controller/use-delete-account";
import { DELETE_CONFIRMATION_TEXT, type AccountProviders } from "@/src/modules/account/model/account-security";
import { PasswordInput } from "@/src/modules/auth/view/components/password-input";
import { Button, MessageBox, TextField } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

/**
 * _DeleteSection: the confirmation form only appears after an explicit first
 * tap, to avoid accidents; the last step is the "Excluir conta?" dialog.
 */
export function DeleteAccountSection({ providers }: { providers: AccountProviders }) {
  const flow = useDeleteAccount();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <section>
      <h2 className="text-[22px] font-semibold text-foreground">Excluir conta</h2>
      <p className="mt-1.5 text-[15px] leading-[1.45] text-muted">
        Encerra seu acesso de forma permanente, apaga seu histórico e desconecta você deste aparelho. Não dá para
        desfazer.
      </p>

      {!flow.expanded ? (
        <button
          type="button"
          onClick={flow.expand}
          className="mt-[18px] flex h-[52px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-danger px-4 text-[16px] font-semibold text-danger transition hover:bg-surface-low"
        >
          Quero excluir minha conta
        </button>
      ) : (
        <form
          noValidate
          className="mt-[18px] grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            flow.request();
          }}
        >
          <TextField
            label={`Digite ${DELETE_CONFIRMATION_TEXT} para confirmar`}
            id="delete-account-confirmation"
            value={flow.confirmation}
            onChange={(e) => flow.setConfirmation(e.target.value)}
            placeholder={DELETE_CONFIRMATION_TEXT}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="font-semibold uppercase tracking-[1.2px]"
          />
          {providers.password ? (
            <PasswordInput
              label="Sua senha"
              value={flow.password}
              onChange={(e) => flow.setPassword(e.target.value)}
              autoComplete="current-password"
              visible={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
            />
          ) : (
            (providers.google || providers.apple) && (
              <p className="text-[15px] leading-[1.45] text-muted">
                Ao confirmar, você vai entrar de novo com {providers.google ? "o Google" : "a Apple"} para concluir a
                exclusão.
              </p>
            )
          )}
          {flow.message && <MessageBox type={flow.message.type}>{flow.message.text}</MessageBox>}
          <Button type="submit" variant="danger" block loading={flow.deleting} className="dark:text-background!">
            Excluir minha conta
          </Button>
          <div className="-mt-3 flex justify-center">
            <Button variant="ghost" size="md" onClick={flow.collapse} disabled={flow.deleting}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {flow.confirming && (
        <Dialog
          alert
          title="Excluir conta?"
          onClose={flow.cancelConfirm}
          footer={
            <>
              <Button variant="ghost" size="md" onClick={flow.cancelConfirm}>
                Cancelar
              </Button>
              <Button variant="danger" size="md" onClick={() => void flow.confirm()} className="dark:text-background!">
                Excluir
              </Button>
            </>
          }
        >
          <p className="font-[family-name:var(--font-reading)] text-[16px] leading-[1.5] text-foreground">
            Sua conta e todos os dados ligados a ela serão apagados para sempre. Essa ação não pode ser desfeita.
          </p>
        </Dialog>
      )}
    </section>
  );
}
