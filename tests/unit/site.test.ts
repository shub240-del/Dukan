import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getSiteUrl } from "@/lib/site";

describe("getSiteUrl", () => {
  const snapshot = { ...process.env };

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;
    delete process.env.VERCEL;
  });

  afterEach(() => {
    process.env = { ...snapshot };
  });

  it("defaults to localhost when no URL env var is set", () => {
    expect(getSiteUrl().toString()).toBe("http://localhost:3000/");
  });

  it("uses NEXT_PUBLIC_APP_URL when configured", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://dukaanline.example.com";
    expect(getSiteUrl().toString()).toBe("https://dukaanline.example.com/");
  });

  it("resolves VERCEL_PROJECT_PRODUCTION_URL when NEXT_PUBLIC_APP_URL is unset", () => {
    process.env.VERCEL = "1";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "dukaanline-ai.vercel.app";
    expect(getSiteUrl().toString()).toBe("https://dukaanline-ai.vercel.app/");
  });

  it("ignores localhost placeholder on Vercel builds and uses VERCEL_URL", () => {
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.VERCEL_URL = "dukaanline-preview.vercel.app";
    expect(getSiteUrl().toString()).toBe(
      "https://dukaanline-preview.vercel.app/",
    );
  });

  it("falls back safely if an invalid URL is provided", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://[::1";
    expect(getSiteUrl().toString()).toBe("http://localhost:3000/");
  });
});
