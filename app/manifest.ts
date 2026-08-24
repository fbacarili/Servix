import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Servix — Gestión de servicios técnicos",
    short_name: "Servix",
    description: "Gestión integral de servicios técnicos",
    start_url: "/",
    display: "standalone",
    // Antes quedaba en blanco — remanente de antes del rediseño grafito
    // (Fase de estética). Se alinea con theme_color para que el splash
    // screen de Android no haga un flash blanco antes de cargar la app.
    background_color: "#171717",
    theme_color: "#171717",
    lang: "es-AR",
    icons: [
      { src: "/icon-192", sizes: "192x192", type: "image/png" },
      { src: "/icon-512", sizes: "512x512", type: "image/png" },
    ],
  };
}
