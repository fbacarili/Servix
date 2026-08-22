import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite probar `next dev` desde otro dispositivo en la misma red local
  // (ej. un celular apuntando a la IP de la compu) — sin esto, Next.js
  // bloquea las requests a los assets de desarrollo por venir de un origen
  // distinto a "localhost", y la app queda sin JS (nada responde al tacto).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
