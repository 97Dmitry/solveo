// Resolve PDF.js character maps and fonts from the packaged assets. The
// worker can extract text offline even when the PDF omits these resources.
const assets = import.meta.glob<string>(
  [
    "../../node_modules/pdfjs-dist/cmaps/*.bcmap",
    "../../node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}",
  ],
  { eager: true, query: "?url", import: "default" },
);

export class PDFAssets {
  async fetch({ kind, filename }: { kind: string; filename: string }) {
    const folder =
      kind === "cMapUrl" ? "cmaps" : kind === "standardFontDataUrl" ? "standard_fonts" : "";
    const url = folder && assets[`../../node_modules/pdfjs-dist/${folder}/${filename}`];
    if (!url) throw new Error("Не удалось открыть вспомогательные данные PDF");
    const response = await fetch(url);
    if (!response.ok) throw new Error("Не удалось загрузить вспомогательные данные PDF");
    return new Uint8Array(await response.arrayBuffer());
  }
}
