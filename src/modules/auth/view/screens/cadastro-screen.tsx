"use client";

import { useSignUp, type SignUpStep } from "@/src/modules/auth/controller/use-sign-up";
import { AUTH_ROUTES } from "@/src/modules/auth/model/auth-routes";
import { AuthHeader, InlinePrompt, OrDivider } from "@/src/modules/auth/view/components/auth-parts";
import { SocialButtons } from "@/src/modules/auth/view/components/social-buttons";
import { PasswordInput } from "@/src/modules/auth/view/components/password-input";
import { Button, MessageBox, TextField } from "@/src/shared/view/components/cognix-ui";

const STEP_LABELS = ["Seus dados", "Senha"] as const;

export function CadastroScreen() {
  const ctrl = useSignUp();

  return (
    <>
      <AuthHeader title="Criar conta" subtitle="Seu progresso fica salvo na sua conta." />

      <StepProgress step={ctrl.step} />

      {ctrl.step === 0 ? (
        <form onSubmit={ctrl.goToPasswordStep} className="grid gap-[18px] short:gap-3.5 tiny:gap-3" noValidate>
          <TextField
            label="Nome"
            type="text"
            placeholder="Seu nome completo"
            value={ctrl.name}
            onChange={(e) => ctrl.setName(e.target.value)}
            autoComplete="name"
            required
          />
          <TextField
            label="E-mail"
            type="email"
            placeholder="seu@email.com"
            value={ctrl.email}
            onChange={(e) => ctrl.setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          {ctrl.error && <MessageBox type="error">{ctrl.error}</MessageBox>}

          <Button type="submit" block className="mt-2 short:mt-0">
            Continuar
          </Button>
        </form>
      ) : (
        <form onSubmit={ctrl.handleSubmit} className="grid gap-[18px] short:gap-3.5 tiny:gap-3" noValidate>
          <PasswordInput
            label="Senha"
            value={ctrl.password}
            onChange={(e) => ctrl.setPassword(e.target.value)}
            autoComplete="new-password"
            visible={ctrl.showPassword}
            onToggle={ctrl.togglePasswordVisibility}
            autoFocus
          />
          <PasswordInput
            label="Confirmar senha"
            value={ctrl.confirm}
            onChange={(e) => ctrl.setConfirm(e.target.value)}
            autoComplete="new-password"
            visible={ctrl.showConfirm}
            onToggle={ctrl.toggleConfirmVisibility}
          />

          {ctrl.error && <MessageBox type="error">{ctrl.error}</MessageBox>}

          <div className="mt-2 grid grid-cols-[auto_1fr] gap-3">
            <Button variant="outline" onClick={ctrl.backToIdentityStep} disabled={ctrl.loading}>
              Voltar
            </Button>
            <Button type="submit" loading={ctrl.loading}>
              Criar conta
            </Button>
          </div>
        </form>
      )}

      <OrDivider />

      <SocialButtons onSelect={ctrl.handleSocial} disabled={ctrl.loading} />

      <InlinePrompt prefix="Já tem conta?" href={AUTH_ROUTES.login}>
        Entrar
      </InlinePrompt>
    </>
  );
}

/** "Etapa 1 de 2 · Seus dados" over two ink/hairline bars, as in the app. */
function StepProgress({ step }: { step: SignUpStep }) {
  return (
    <div className="mb-6 short:mb-4 tiny:mb-3">
      <p className="text-[14px] font-semibold text-muted">
        Etapa {step + 1} de 2 · {STEP_LABELS[step]}
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
        {STEP_LABELS.map((label, i) => (
          <span
            key={label}
            className={`h-1 rounded-sm transition-colors duration-200 ${i <= step ? "bg-foreground" : "bg-surface-high"}`}
          />
        ))}
      </div>
    </div>
  );
}
