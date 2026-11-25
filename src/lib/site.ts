/**
 * Canonical base URL for metadata, Open Graph tags, robots.txt, and sitemap.xml.
 * Resolves Vercel system env vars automatically when NEXT_PUBLIC_APP_URL is unset
 * or still points at localhost during a Vercel build.
 */
export function getSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();

  const isLocalPlaceholder =
    configured !== undefined &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configured);

  const raw =
    configured && !(process.env.VERCEL === "1" && isLocalPlaceholder)
      ? configured
      : vercelHost || configured;

  if (!raw) {
    return new URL("http://localhost:3000");
  }

  const withProtocol =
    raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `https://${raw}`;

  try {
    return new URL(withProtocol);
  } catch {
    return new URL("http://localhost:3000");
  }
}
