/**
 * ============================================================================
 * WISPR FLOW ADAPTER — PLACEHOLDER. NOT A WORKING INTEGRATION.
 * ============================================================================
 *
 * This file is deliberately non-functional. Every method returns
 * `code: "contract_unknown"` until the real API documentation is supplied.
 *
 * WHY IT IS A STUB
 * ----------------
 * Spec §9 forbids guessing API URLs, auth headers, request bodies, streaming
 * protocols, model identifiers and audio encodings. None of those are known
 * for this provider yet, so writing a "probably right" HTTP call here would
 * produce an integration that looks finished, fails in the demo, and violates
 * the §91 no-fake-functionality rule on the way.
 *
 * A note worth raising before you send credentials: Wispr Flow is a dictation
 * product that types speech wherever your cursor is. It is the tool you build
 * WITH (the hackathon's hands-free requirement), which is not the same thing
 * as a server-side STT/TTS API you build ON. If a public API does exist, the
 * TODOs below are what it has to answer. If it does not, this same file takes
 * any other provider's credentials without a single change elsewhere in the
 * codebase — that is the point of the adapter boundary.
 *
 * TO ACTIVATE, SUPPLY:
 *   [ ] Base URL and API version
 *   [ ] Authentication scheme (header name, token format, refresh behaviour)
 *   [ ] STT endpoint: path, method, request body shape, audio encoding,
 *       sample rate, max duration, streaming vs batch
 *   [ ] STT response schema, including where the transcript and any
 *       confidence or detected-language field live
 *   [ ] TTS endpoint: path, method, request shape, voice identifiers,
 *       supported languages, returned audio container and MIME type
 *   [ ] Error response shape and rate-limit headers
 *   [ ] Whether Indian-language and code-mixed input is supported, and which
 *       language codes the provider uses (ours are ta / hi / hinglish / en)
 *
 * Until then the voice lab runs on the mock provider and labels itself
 * "Simulated" in the interface.
 */

import type {
  SpeechToTextProvider,
  SynthesisResult,
  TextToSpeechProvider,
  TranscriptionResult,
  TranscribeInput,
  SynthesizeInput,
  ProviderFailure,
} from "@/providers/contracts/speech";
import type { IntegrationStatus } from "@/types";

interface WisprConfig {
  apiKey?: string;
  baseUrl?: string;
  sttModelId?: string;
  ttsModelId?: string;
  ttsVoiceId?: string;
  enabled: boolean;
}

export function readWisprConfig(): WisprConfig {
  return {
    apiKey: process.env.WISPR_API_KEY || undefined,
    baseUrl: process.env.WISPR_BASE_URL || undefined,
    sttModelId: process.env.WISPR_STT_MODEL_ID || undefined,
    ttsModelId: process.env.WISPR_TTS_MODEL_ID || undefined,
    ttsVoiceId: process.env.WISPR_TTS_VOICE_ID || undefined,
    enabled: process.env.ENABLE_WISPR === "true",
  };
}

/**
 * The single blocker, returned by every method.
 * Explicit `contract_unknown` rather than a silent failure, so the
 * Integrations page can say exactly what is missing.
 */
function blocked(what: string): ProviderFailure {
  return {
    ok: false,
    code: "contract_unknown",
    message:
      `Wispr Flow ${what} is not implemented: the API contract has not been ` +
      `supplied. See src/providers/wispr/index.ts for the checklist of what ` +
      `is needed. The voice lab is using the simulated provider instead.`,
    simulated: false,
  };
}

function wisprStatus(): IntegrationStatus {
  const cfg = readWisprConfig();
  // Credentials alone do not make this live. The contract is still unknown,
  // so the honest answer stays "not configured" either way.
  if (!cfg.enabled || !cfg.apiKey || !cfg.baseUrl) return "not_configured";
  return "not_configured";
}

export const wisprSttProvider: SpeechToTextProvider = {
  key: "wispr-stt",
  name: "Wispr Flow (speech-to-text)",
  status: wisprStatus,

  async transcribe(_input: TranscribeInput): Promise<TranscriptionResult> {
    // TODO(wispr): POST audio to the documented STT endpoint.
    //   - encode `_input.audio` per the provider's required container
    //   - pass `_input.languageHint` using the provider's language codes
    //   - pass `_input.vocabularyHints` (shop catalogue terms) if supported,
    //     since "Mysore Pak" and "thanni can" are exactly what a general
    //     recogniser mangles
    //   - map the response onto TranscriptionSuccess
    return blocked("speech-to-text");
  },
};

export const wisprTtsProvider: TextToSpeechProvider = {
  key: "wispr-tts",
  name: "Wispr Flow (text-to-speech)",
  status: wisprStatus,

  async synthesize(_input: SynthesizeInput): Promise<SynthesisResult> {
    // TODO(wispr): POST text to the documented TTS endpoint.
    //   - `_input.text` arrives ALREADY formatted, rupee strings included.
    //     Do not let any provider-side templating reformat a total.
    //   - map `_input.language` onto the provider's voice/locale identifiers
    //   - return the audio bytes and their real MIME type
    return blocked("text-to-speech");
  },
};
