import Link from "next/link";
import { MULTIPLAYER_CREATE_HREF, MULTIPLAYER_JOIN_HREF } from "@/src/modules/multiplayer/model/multiplayer-routes";
import { BackGlyph, MultiplayerAppBar } from "@/src/modules/multiplayer/view/components/multiplayer-room-widgets";
import { ButtonLink, CoverCard } from "@/src/shared/view/components/cognix-ui";

/** Rules mirror the API: 10 questions, 60 s each, 100 points per hit. */
const STEPS = [
  { title: "Crie uma sala", body: "Você recebe um PIN de 6 números para mandar aos amigos." },
  { title: "Seus amigos entram", body: 'Eles tocam em "Entrar com PIN" e digitam o código.' },
  { title: "Respondam juntos", body: "10 questões, 1 minuto cada. Cada acerto vale 100 pontos." },
];

/** Web twin of `TrainingMultiplayerScreen`: poster, how a match works, create or join. */
export function MultiplayerIntroScreen() {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <MultiplayerAppBar
        leading={
          <Link
            href="/treino"
            aria-label="Voltar"
            title="Voltar"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
          >
            <BackGlyph />
          </Link>
        }
      />

      {/* Sofonisba Anguissola, A Partida de Xadrez (1555), domínio público. */}
      <CoverCard
        src="/covers/multiplayer.jpg"
        title="Multiplayer"
        caption="Questões ao vivo com seus amigos"
        titleSize={28}
        className="h-[190px] w-full rounded-[20px]! sm:h-[230px]"
      />

      <section className="mt-6 border-t border-surface-high pt-6">
        <h2 className="text-[22px] font-semibold text-foreground">Como funciona</h2>
        <ol className="mt-2">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex items-start gap-4 py-3">
              <span
                aria-hidden
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-foreground text-[15px] font-bold text-foreground"
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold text-foreground">{step.title}</span>
                <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">{step.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 grid gap-2">
        <ButtonLink href={MULTIPLAYER_CREATE_HREF} block>
          Criar sala
        </ButtonLink>
        <ButtonLink href={MULTIPLAYER_JOIN_HREF} variant="outline" block>
          Entrar com PIN
        </ButtonLink>
      </div>
    </div>
  );
}
