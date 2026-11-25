import { ImageResponse } from "next/og";

export const alt =
  "DukaanLine AI — Never Miss a Customer. Never Miss an Order.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#f7f3ea",
          color: "#17211b",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              backgroundColor: "#16382c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderBottom: "6px solid #e86932",
              color: "#fcfaf5",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            DL
          </div>
          <div style={{ display: "flex", fontSize: "34px", fontWeight: 700 }}>
            <span style={{ color: "#16382c" }}>Dukaan</span>
            <span style={{ color: "#e86932" }}>Line</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "20px",
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#c75b39",
            }}
          >
            Your shop&apos;s AI phone assistant
          </div>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              color: "#17211b",
              maxWidth: "960px",
            }}
          >
            Never Miss a Customer. Never Miss an Order.
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.35,
              color: "#667168",
              maxWidth: "900px",
            }}
          >
            Answers busy calls in regional languages, verifies catalogue prices in
            code, and delivers ready-to-accept orders.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            fontSize: "20px",
            fontWeight: 600,
            color: "#16382c",
          }}
        >
          <span
            style={{
              padding: "10px 18px",
              borderRadius: "999px",
              backgroundColor: "#e9e1d3",
            }}
          >
            Regional-language voice
          </span>
          <span
            style={{
              padding: "10px 18px",
              borderRadius: "999px",
              backgroundColor: "#e9e1d3",
            }}
          >
            Deterministic totals
          </span>
          <span
            style={{
              padding: "10px 18px",
              borderRadius: "999px",
              backgroundColor: "#fbe6db",
              color: "#c75b39",
            }}
          >
            Owner-controlled acceptance
          </span>
        </div>
      </div>
    ),
    size,
  );
}
