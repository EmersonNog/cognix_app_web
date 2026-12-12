"use client";

import { useSignIn, type SignInController } from "@/src/modules/auth/controller/use-sign-in";
import { AUTH_ROUTES } from "@/src/modules/auth/model/auth-routes";
import { AuthHeader, InlinePrompt, OrDivider } from "@/src/modules/auth/view/components/auth-parts";
import { SocialButtons } from "@/src/modules/auth/view/components/social-buttons";
import { PasswordInput } from "@/src/modules/auth/view/components/password-input";
import { Button, MessageBox, TextAction, TextField } from "@/src/shared/view/components/cognix-ui";

export function LoginScreen() {
  const ctrl = useSignIn();
  return ctrl.mode === "reset" ? <ResetView ctrl={ctrl} /> : <LoginView ctrl={ctrl} />;
}

function LoginView({ ctrl }: { ctrl: SignInController }) {
  return (
    <>
      <AuthHeader title="Entrar" subtitle="Que bom te ver de novo. Continue de onde parou." />

      <form onSubmit={ctrl.handleLogin} className="grid gap-[18px] short:gap-3.5 tiny:gap-3" noValidate>
        <TextField
          label="E-mail"
          type="email"
          placeholder="seu@email.com"
          value={ctrl.email}
          onChange={(e) => ctrl.setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <div>
          <PasswordInput
            label="Senha"
            value={ctrl.password}
            onChange={(e) => ctrl.setPassword(e.target.value)}
            autoComplete="current-password"
            visible={ctrl.showPassword}
            onToggle={ctrl.togglePasswordVisibility}
          />
          <div className="flex justify-end">
            <TextAction onClick={ctrl.enterResetMode} className="py-3 short:py-2 tiny:py-1.5">
              Esqueci minha senha
            </TextAction>
          </div>
        </div>

        {ctrl.error && <MessageBox type="error">{ctrl.error}</MessageBox>}

        <Button type="submit" block loading={ctrl.loading}>
          Entrar
        </Button>
      </form>

      <OrDivider />

      <SocialButtons onSelect={ctrl.handleSocial} disabled={ctrl.loading} />

      <InlinePrompt prefix="Não tem conta?" href={AUTH_ROUTES.cadastro}>
        Criar conta
      </InlinePrompt>
    </>
  );
}

function ResetView({ ctrl }: { ctrl: SignInController }) {
  return (
    <>
      <button
        type="button"
        onClick={ctrl.backToLogin}
        aria-label="Voltar ao login"
        className="-ml-2 mb-4 flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-surface-container short:mb-2"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      </button>

      <AuthHeader
        title="Recuperar senha"
        subtitle="Digite o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha."
      />

      <form onSubmit={ctrl.handleReset} className="grid gap-[18px] short:gap-3.5 tiny:gap-3" noValidate>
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
        {ctrl.success && <MessageBox type="success">{ctrl.success}</MessageBox>}

        <Button type="submit" block loading={ctrl.loading} disabled={!!ctrl.success}>
          Enviar link
        </Button>
      </form>

      <p className="mt-7 text-center">
        <TextAction onClick={ctrl.backToLogin} className="underline">
          Voltar ao login
        </TextAction>
      </p>
    </>
  );
}
