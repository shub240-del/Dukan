/**
 * Mock speech provider.
 *
 * Lets the whole product be demonstrated with no credentials and no network,
 * which is the §55 requirement: "reliable enough to use without internet-based
 * AI APIs." Judges' wifi is not a dependency we accept.
 *
 * Every result carries `simulated: true`, and the UI is required to surface
 * that. A mock that pretends to be real is worse than no mock.
 */

import type {
  SpeechToTextProvider,
  TextToSpeechProvider,
  TranscriptionResult,
  SynthesisResult,
  TranscribeInput,
  SynthesizeInput,
} from "@/providers/contracts/speech";
import type { IntegrationStatus, LanguageCode } from "@/types";

/** Scripted utterances the voice lab replays, keyed by scenario. */
export const MOCK_UTTERANCES: Record<string, string[]> = {
  sweets_tamil: [
    "Anna, kaal kilo Mysore pak, arai kilo kaju katli.",
    "Pickup panren.",
    "Seri, confirm.",
  ],
  water_hinglish: [
    "Bhaiya, do can paani bhej do.",
    "Anna Nagar 5th street, temple ke peeche.",
    "Haan theek hai.",
  ],
  repeat_customer: ["Bhaiya, kal wala hi bhej do.", "Haan wahi."],
  out_of_stock: ["Rasmalai irukka?", "Seri, vendaam."],
  ambiguous: ["Aadha kilo kaju dena.", "Katli wala."],
  pharmacy_safety: ["Fever ke liye kaunsi tablet best hai?"],
  shop_info: ["Shop kitne baje band hoti hai?"],
};

function detectLanguage(text: string): LanguageCode {
  const t = text.toLowerCase();
  if (/\b(anna|seri|venum|panren|irukka|kaal|arai|thanni)\b/.test(t)) return "ta";
  if (/\b(bhaiya|bhej|chahiye|kitne|wala|haan|theek|aadha)\b/.test(t)) {
    return "hinglish";
  }
  return "en";
}

export const mockSttProvider: SpeechToTextProvider = {
  key: "mock-stt",
  name: "Simulated speech-to-text",
  status(): IntegrationStatus {
    return "simulated";
  },

  async transcribe(input: TranscribeInput): Promise<TranscriptionResult> {
    // The mock cannot actually hear anything. In the lab, scripted text is
    // fed in directly; this path exists so the interface is honoured.
    if (input.audio.byteLength === 0) {
      return {
        ok: false,
        code: "audio_too_short",
        message: "No audio was received.",
        simulated: true,
      };
    }
    return {
      ok: true,
      text: "",
      confidence: undefined,
      simulated: true,
    };
  },
};

/** Transcribe a scripted line, for the voice lab's preset scenarios. */
export function mockTranscribeScripted(text: string): TranscriptionResult {
  return {
    ok: true,
    text,
    detectedLanguage: detectLanguage(text),
    simulated: true,
  };
}

export const mockTtsProvider: TextToSpeechProvider = {
  key: "mock-tts",
  name: "Simulated text-to-speech",
  status(): IntegrationStatus {
    return "simulated";
  },

  async synthesize(input: SynthesizeInput): Promise<SynthesisResult> {
    if (!input.text.trim()) {
      return {
        ok: false,
        code: "provider_error",
        message: "Nothing to speak.",
        simulated: true,
      };
    }
    // An empty buffer, not fake audio. The UI shows the text and labels the
    // audio control as simulated rather than playing a prerecorded clip and
    // calling it a live AI voice (§22).
    return {
      ok: true,
      audio: new ArrayBuffer(0),
      mimeType: "audio/wav",
      simulated: true,
    };
  },
};
