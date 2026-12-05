import { ImageResponse } from "next/og";

export const alt = "Amigo Secreto Los Torres Lustosa";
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
          alignItems: "center",
          justifyContent: "center",
          background: "#fbf8f3",
          borderTop: "24px solid #7f1d1d",
          borderBottom: "24px solid #1f5132",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 36,
            letterSpacing: 8,
            color: "#7a5d22",
            textTransform: "uppercase",
          }}
        >
          Amigo Secreto
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 108,
            fontWeight: 700,
            color: "#7f1d1d",
          }}
        >
          Los Torres Lustosa
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 32,
            fontSize: 40,
            color: "#1f1a17",
            opacity: 0.8,
          }}
        >
          Escolha o seu nome e descubra quem você tirou
        </div>
      </div>
    ),
    size,
  );
}
