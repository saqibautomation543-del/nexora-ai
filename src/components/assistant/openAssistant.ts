export type AssistantMode = "chat" | "voice";

export const OPEN_ASSISTANT_EVENT = "nexora:open-assistant";

/** Open the global Nexora AI Assistant modal from anywhere in the UI. */
export function openNexoraAssistant(mode: AssistantMode = "chat") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ mode: AssistantMode }>(OPEN_ASSISTANT_EVENT, { detail: { mode } })
  );
}
