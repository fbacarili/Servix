// Service worker mínimo: solo existe para cumplir el criterio de
// instalabilidad de PWA (Chrome/Android exige un handler de "fetch"
// registrado). No cachea nada ni ofrece funcionamiento offline — eso queda
// fuera de alcance por ahora (ver README).
self.addEventListener("fetch", () => {});
