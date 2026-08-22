import { ImageResponse } from "next/og";

// Ícono placeholder generado con next/og (sin depender de un archivo de
// diseño): fondo oscuro + "S" de Servix. Reemplazar por el logo real de la
// empresa cuando exista — todos los tamaños (favicon, apple-touch-icon,
// manifest 192/512) se generan a partir de esta misma función.
export function renderAppIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#171717",
          color: "#ffffff",
          fontFamily: "sans-serif",
          fontWeight: 700,
          fontSize: Math.round(size * 0.55),
        }}
      >
        S
      </div>
    ),
    { width: size, height: size },
  );
}
