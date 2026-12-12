import { TextField } from "@/src/shared/view/components/cognix-ui";

type PasswordInputProps = {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoComplete?: string;
  visible: boolean;
  onToggle: () => void;
  autoFocus?: boolean;
};

/** Labeled password field with the show/hide toggle (AuthField with onToggleObscure). */
export function PasswordInput({ visible, onToggle, ...fieldProps }: PasswordInputProps) {
  return (
    <TextField
      type={visible ? "text" : "password"}
      {...fieldProps}
      trailing={
        <button
          type="button"
          onClick={onToggle}
          className="flex h-10 w-10 items-center justify-center rounded-[10px] text-muted transition hover:text-foreground"
          aria-label={visible ? "Esconder senha" : "Mostrar senha"}
          title={visible ? "Esconder senha" : "Mostrar senha"}
        >
          {visible ? <Eye /> : <EyeOff />}
        </button>
      }
    />
  );
}

function Eye() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOff() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}
