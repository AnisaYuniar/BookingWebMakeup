import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "68px 76px",
          background:
            "linear-gradient(135deg, #F7F2EC 0%, #EFE7DD 58%, #F2D6D3 100%)",
          color: "#1B1615",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(27,22,21,0.16)",
            paddingBottom: "24px",
          }}
        >
          <span style={{ fontSize: 28, fontStyle: "italic", color: "#9E1F2E" }}>
            Make Up by Nicha
          </span>
          <span
            style={{
              fontSize: 18,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#5E514C",
            }}
          >
            JAKARTA ATELIER
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: 68,
              lineHeight: 1.04,
              letterSpacing: "-0.025em",
              maxWidth: "900px",
            }}
          >
            Riasan terukur di jam pasti Anda.
          </div>
          <div style={{ fontSize: 26, color: "#5E514C", maxWidth: "760px" }}>
            Lookbook editorial, paket harga tetap IDR, dan kunci waktu satu sesi tanpa tumpang tindih.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 20,
            color: "#9E1F2E",
          }}
        >
          <span>BRIDAL &middot; GRADUATION &middot; EDITORIAL &middot; PARTY</span>
          <span>@makeupbynicha.studio</span>
        </div>
      </div>
    ),
    size,
  );
}
