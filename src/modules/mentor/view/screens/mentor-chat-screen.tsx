"use client";

import { AiChatScreen, type AiChatPersona } from "@/src/modules/ai-chat/view/screens/ai-chat-screen";
import { sendMentorChatMessage } from "@/src/modules/mentor/model/mentor-api";
import { MENTOR_NAME, MENTOR_PORTRAIT, MENTORIA_HREF } from "@/src/modules/mentor/model/mentor-types";

const MENTOR_PERSONA: AiChatPersona = {
  name: MENTOR_NAME,
  subtitle: "Seu mentor diário. Conhece seu ritmo e seus números.",
  portrait: MENTOR_PORTRAIT,
  prompt: "Sobre o que você quer conversar hoje?",
  placeholder: "Escreva para o Mestre Pirangi",
  suggestions: [
    { label: "Como estou indo?", prompt: "Como estou indo nos estudos esta semana?" },
    { label: "O que estudar hoje?", prompt: "Por onde eu começo hoje?" },
    { label: "Onde estou errando?", prompt: "Em que assuntos estou errando mais e o que pode estar acontecendo?" },
    { label: "Voltar ao ritmo", prompt: "Fiquei uns dias sem estudar. Como eu volto sem me sobrecarregar?" },
  ],
  lockedTitle: `Converse com o ${MENTOR_NAME}`,
  lockedBody: "A mentoria diária é liberada com um plano ativo.",
  backHref: MENTORIA_HREF,
  send: sendMentorChatMessage,
};

/** "Conversar com o Mestre Pirangi": the AI chat UI talking to `POST /mentor/chat`. */
export function MentorChatScreen() {
  return <AiChatScreen persona={MENTOR_PERSONA} />;
}
