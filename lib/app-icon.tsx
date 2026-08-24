import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Logo real de Servix (reemplaza el placeholder con la "S" generada). El
// favicon de la pestaña (32px) queda ilegible con el wordmark completo, así
// que ahí se usa solo el isotipo recortado (logo-mark.png, generado una vez
// a partir de public/logo.png); el resto de los tamaños (apple-touch-icon,
// manifest 192/512) sí muestran el logo completo con "SERVIX" debajo, que a
// ese tamaño se lee bien.
const MARK_ONLY_MAX_SIZE = 64;

async function loadLogoAsDataUrl(fileName: string): Promise<string> {
  const data = await readFile(join(process.cwd(), "public", fileName));
  return `data:image/png;base64,${data.toString("base64")}`;
}

// Promise cacheada (no el resultado ya resuelto): así, si dos requests caen
// en simultáneo antes de que termine la primera lectura del archivo, ambas
// esperan la misma promesa en vez de disparar dos lecturas de disco.
let fullLogoPromise: Promise<string> | null = null;
let markLogoPromise: Promise<string> | null = null;

export async function renderAppIcon(size: number) {
  const useMarkOnly = size <= MARK_ONLY_MAX_SIZE;
  let src: string;

  if (useMarkOnly) {
    markLogoPromise ??= loadLogoAsDataUrl("logo-mark.png");
    src = await markLogoPromise;
  } else {
    fullLogoPromise ??= loadLogoAsDataUrl("logo.png");
    src = await fullLogoPromise;
  }

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={size} height={size} alt="Servix" />
      </div>
    ),
    { width: size, height: size },
  );
}
