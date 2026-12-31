// Vercel nimmt standardmaessig hoechstens 4,5 MB pro Anfrage an. 4 MB lassen Platz fuer das Formular.
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 100 * 1024;
export const FILE_TOO_LARGE_MESSAGE = "Die Datei ist zu gross. Erlaubt sind hoechstens 4 MB.";

export type PresentationType = { extension: "pdf" | "pptx"; mimeType: string };

/** Erkennt das Format am Inhalt. Dateiname und gemeldeter Typ kommen vom Absender und zaehlen nicht. */
export function detectPresentationType(bytes: Uint8Array): PresentationType | null {
  const content = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (content.subarray(0, 1024).includes("%PDF-")) {
    return { extension: "pdf", mimeType: "application/pdf" };
  }

  // PPTX ist ein ZIP-Archiv, dessen Dateinamen unkomprimiert lesbar sind.
  const isZip = content.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));

  if (isZip && content.includes("ppt/presentation.xml")) {
    return {
      extension: "pptx",
      mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    };
  }

  return null;
}

/** Kuerzt den Namen und gibt ihm die Endung, die zum Inhalt passt. */
export function cleanFileName(name: string, extension: PresentationType["extension"]) {
  const base = name.replace(/\.(pdf|pptx)$/i, "").trim().slice(0, 150) || "Praesentation";
  return `${base}.${extension}`;
}
