/**
 * Provider registry and honest status reporting (spec §26, §68, §91).
 *
 * One rule governs this file: a provider is "live" only when a real adapter
 * exists AND it is configured AND it has been enabled. Anything short of that
 * is "simulated" or "not_configured", and the Integrations page prints
 * whichever it is.
 */

import { mockSttProvider, mockTtsProvider } from "@/providers/mock/speech";
import { wisprSttProvider, wisprTtsProvider } from "@/providers/wispr";
import type {
  SpeechProviderBundle,
  SpeechToTextProvider,
  TextToSpeechProvider,
} from "@/providers/contracts/speech";
import type { IntegrationState } from "@/types";

function flag(name: string): boolean {
  return process.env[name] === "true";
}

/**
 * Resolve the speech providers for this process.
 * Falls back to the mock whenever the real adapter is not usable — and the
 * caller can always tell which it got, because every result carries
 * `simulated`.
 */
export function resolveSpeechProviders(): SpeechProviderBundle {
  const stt: SpeechToTextProvider =
    wisprSttProvider.status() === "live" ? wisprSttProvider : mockSttProvider;
  const tts: TextToSpeechProvider =
    wisprTtsProvider.status() === "live" ? wisprTtsProvider : mockTtsProvider;
  return { stt, tts };
}

/** Everything the Integrations page needs, with nothing overstated. */
export function describeIntegrations(): IntegrationState[] {
  return [
    {
      key: "wispr",
      name: "Wispr Flow",
      purpose: "Speech-to-text and text-to-speech for the order line",
      status: wisprSttProvider.status(),
      lastError:
        wisprSttProvider.status() === "not_configured"
          ? "API contract not supplied. Adapter is a documented placeholder."
          : undefined,
    },
    {
      key: "warp",
      name: "Warp",
      purpose: "Real-time speech-to-speech voice agent",
      status: flag("ENABLE_LIVE_VOICE") ? "not_configured" : "not_configured",
      lastError: "Adapter not implemented in Phase 1.",
    },
    {
      key: "evon",
      name: "Evon",
      purpose: "Language understanding, alias generation, message wording",
      status: "not_configured",
      lastError: "Adapter not implemented in Phase 1.",
    },
    {
      key: "exotel",
      name: "Exotel",
      purpose: "Inbound call routing and unanswered-call forwarding",
      status: "not_configured",
      lastError: "Adapter not implemented in Phase 1 (scheduled Phase 3).",
    },
    {
      key: "google-sheets",
      name: "Google Sheets",
      purpose: "Catalogue source of truth",
      status: flag("ENABLE_GOOGLE_SHEETS") ? "not_configured" : "simulated",
      lastError: undefined,
    },
    {
      key: "supabase",
      name: "Supabase",
      purpose: "Database, auth and row-level shop isolation",
      status: process.env.NEXT_PUBLIC_SUPABASE_URL
        ? "not_configured"
        : "simulated",
      lastError: "Migrations written; client wiring lands in Phase 4.",
    },
    {
      key: "whatsapp",
      name: "WhatsApp Business Cloud",
      purpose: "Owner order notification and acceptance",
      status: "not_configured",
      lastError: "Adapter not implemented in Phase 1 (scheduled Phase 4).",
    },
  ];
}

/** True when nothing live is wired, i.e. the app is a demo end to end. */
export function isDemoMode(): boolean {
  return describeIntegrations().every((i) => i.status !== "live");
}
