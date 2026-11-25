/**
 * Speech provider contracts (spec §9, §57).
 *
 * The application talks to THESE interfaces, never to a vendor SDK directly.
 * That is what lets the Wispr adapter stay a stub until the real API contract
 * is known, without a single line of business logic depending on the answer.
 *
 * Rule from the spec, restated because it is the one that gets broken:
 * never invent a working provider connection. An adapter that cannot reach a
 * real service reports `not_configured` and the UI says so.
 */

import type { IntegrationStatus, LanguageCode } from "@/types";

/** Why a provider call did not produce a result. */
export type ProviderErrorCode =
  | "not_configured"
  | "contract_unknown"
  | "auth_failed"
  | "rate_limited"
  | "network"
  | "unsupported_language"
  | "audio_too_short"
  | "provider_error";

export interface ProviderFailure {
  ok: false;
  code: ProviderErrorCode;
  message: string;
  /** True when a mock stood in for a real provider. Never hide this. */
  simulated: boolean;
}

export interface TranscriptionSuccess {
  ok: true;
  text: string;
  /** Language the provider detected, when it reports one. */
  detectedLanguage?: LanguageCode;
  /** 0..1 when the provider reports confidence. Absent is not 1. */
  confidence?: number;
  simulated: boolean;
}

export type TranscriptionResult = TranscriptionSuccess | ProviderFailure;

export interface SynthesisSuccess {
  ok: true;
  /** Raw audio bytes. */
  audio: ArrayBuffer;
  mimeType: string;
  simulated: boolean;
}

export type SynthesisResult = SynthesisSuccess | ProviderFailure;

export interface TranscribeInput {
  audio: ArrayBuffer;
  mimeType: string;
  /** Hint only. The provider may detect something else. */
  languageHint?: LanguageCode;
  /** Product names to bias the recogniser toward, where supported. */
  vocabularyHints?: string[];
}

export interface SynthesizeInput {
  text: string;
  language: LanguageCode;
  voiceId?: string;
}

/**
 * Speech-to-text. Turns a caller's audio into text the cart engine can act on.
 */
export interface SpeechToTextProvider {
  readonly key: string;
  readonly name: string;
  /** Honest status. Never returns "live" without a verified credential path. */
  status(): IntegrationStatus;
  transcribe(input: TranscribeInput): Promise<TranscriptionResult>;
}

/**
 * Text-to-speech. Speaks the agent's reply, including rupee totals, which is
 * why the TTS layer receives already-formatted strings and never numbers to
 * interpret on its own.
 */
export interface TextToSpeechProvider {
  readonly key: string;
  readonly name: string;
  status(): IntegrationStatus;
  synthesize(input: SynthesizeInput): Promise<SynthesisResult>;
}

export interface SpeechProviderBundle {
  stt: SpeechToTextProvider;
  tts: TextToSpeechProvider;
}
