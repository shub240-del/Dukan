import { NextResponse, connection } from "next/server";
import { describeIntegrations, isDemoMode } from "@/providers";

export async function GET() {
  await connection();

  const integrations = describeIntegrations().map(({ key, name, status }) => ({
    key,
    name,
    status,
  }));

  return NextResponse.json(
    {
      status: "ok",
      mode: isDemoMode() ? "demo" : "configured",
      timestamp: new Date().toISOString(),
      integrations,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}
