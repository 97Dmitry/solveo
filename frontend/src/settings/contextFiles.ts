import type { ContextFile } from "../bridge/state";

const plainExtensions = ["txt", "md", "csv", "tsv", "json", "yaml", "yml", "tex", "log"];
export const contextFileAccept = ["pdf", "docx", ...plainExtensions]
  .map((ext) => `.${ext}`)
  .join(",");
export const maxContextFiles = 12;
export const maxContextBytes = 384 * 1024;
const maxInputBytes = 20 * 1024 * 1024;
const maxDocxXMLBytes = 8 * 1024 * 1024;

const encoder = new TextEncoder();

export async function readContextFile(
  file: File,
  limit: number,
  signal: AbortSignal,
): Promise<ContextFile & { bytes: number }> {
  signal.throwIfAborted();
  if (file.size === 0) throw new Error("Пустой файл");
  if (file.size > maxInputBytes) throw new Error("Файл превышает 20 МиБ");
  const extension = file.name.toLowerCase().split(".").at(-1) ?? "";
  let text: string;
  switch (extension) {
    case "pdf":
      text = await readPDF(file, limit, signal);
      break;
    case "docx":
      text = await readDOCX(file, signal);
      break;
    default:
      if (!plainExtensions.includes(extension)) throw new Error("Неподдерживаемый формат");
      if (file.size > limit + 3) throw contextLimitError();
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      } catch {
        throw new Error("Не удалось прочитать текст в UTF-8");
      }
  }
  signal.throwIfAborted();
  text = text.trim();
  if (!text || text.includes("\0")) throw new Error("В файле нет читаемого текста");
  const bytes = encoder.encode(text).byteLength;
  if (bytes > limit) throw contextLimitError();
  return { name: file.name, text, bytes };
}

function contextLimitError() {
  return new Error("Общий объём текста превышает 384 КиБ");
}

async function readPDF(file: File, limit: number, signal: AbortSignal): Promise<string> {
  const [{ getDocument, GlobalWorkerOptions }, { default: workerURL }, { PDFAssets }] =
    await Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      import("./pdfAssets"),
    ]);
  GlobalWorkerOptions.workerSrc = workerURL;
  const data = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const task = getDocument({
    data,
    useWasm: false,
    useWorkerFetch: false,
    disableFontFace: true,
    stopAtErrors: true,
    BinaryDataFactory: PDFAssets,
  });
  let destroying: Promise<void> | undefined;
  let cancelPage: (() => Promise<void>) | undefined;
  const abort = () => {
    if (cancelPage) {
      void cancelPage();
      return;
    }
    destroying = task.destroy().catch(() => {});
  };
  signal.addEventListener("abort", abort, { once: true });
  const parts: string[] = [];
  let bytes = 0;
  function append(text: string) {
    bytes += encoder.encode(text).byteLength;
    if (bytes > limit) throw contextLimitError();
    parts.push(text);
  }
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 500) throw new Error("PDF содержит более 500 страниц");
    let hasText = false;
    for (let n = 1; n <= pdf.numPages; n++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(n);
      signal.throwIfAborted();
      const reader: ReadableStreamDefaultReader<unknown> = page.streamTextContent().getReader();
      let cancelling: Promise<void> | undefined;
      cancelPage = () =>
        (cancelling ??= reader.cancel(new Error("PDF text extraction stopped")).catch(() => {}));
      let complete = false;
      try {
        let newPage = true;
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) {
            complete = true;
            break;
          }
          const value = chunk.value;
          if (
            !value ||
            typeof value !== "object" ||
            !("items" in value) ||
            !Array.isArray(value.items)
          ) {
            throw new Error("Не удалось прочитать текст PDF");
          }
          const items: unknown[] = value.items;
          for (const item of items) {
            if (
              !item ||
              typeof item !== "object" ||
              !("str" in item) ||
              typeof item.str !== "string"
            )
              continue;
            if (newPage && item.str.trim()) {
              append(`\n\n[Страница ${n}]\n`);
              newPage = false;
              hasText = true;
            }
            if (!newPage) append(item.str + ("hasEOL" in item && item.hasEOL === true ? "\n" : ""));
          }
        }
      } finally {
        // Releasing the reader alone leaves PDF.js waiting on stream backpressure.
        if (!complete || signal.aborted) await cancelPage();
        reader.releaseLock();
        cancelPage = undefined;
        page.cleanup();
      }
    }
    signal.throwIfAborted();
    if (!hasText)
      throw new Error("В PDF нет текстового слоя. Добавьте версию с распознанным текстом");
    return parts.join("");
  } finally {
    signal.removeEventListener("abort", abort);
    await (destroying ?? task.destroy());
  }
}

async function readDOCX(file: File, signal: AbortSignal): Promise<string> {
  const { BlobReader, ZipReader } = await import("@zip.js/zip.js");
  signal.throwIfAborted();
  const zip = new ZipReader(new BlobReader(file));
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const parts: string[] = [];
  let bytes = 0;
  try {
    const body = (await zip.getEntries()).find((entry) => entry.filename === "word/document.xml");
    signal.throwIfAborted();
    if (!body || body.directory || body.encrypted) throw new Error("Не удалось открыть текст DOCX");
    if (body.uncompressedSize > maxDocxXMLBytes)
      throw new Error("Текстовая часть DOCX слишком большая");
    await body.getData(
      new WritableStream<Uint8Array>({
        write(chunk) {
          bytes += chunk.byteLength;
          if (bytes > maxDocxXMLBytes) throw new Error("Текстовая часть DOCX слишком большая");
          parts.push(decoder.decode(chunk, { stream: true }));
        },
      }),
      { checkSignature: true, useWebWorkers: false, signal },
    );
  } finally {
    await zip.close();
  }
  parts.push(decoder.decode());
  const source = parts.join("");
  if (source.includes("<!DOCTYPE")) throw new Error("Некорректная структура DOCX");
  const xml = new DOMParser().parseFromString(source, "application/xml");
  const ns = xml.documentElement.namespaceURI;
  if (
    xml.doctype ||
    xml.documentElement.localName !== "document" ||
    (ns !== "http://schemas.openxmlformats.org/wordprocessingml/2006/main" &&
      ns !== "http://purl.oclc.org/ooxml/wordprocessingml/main")
  ) {
    throw new Error("Некорректная структура DOCX");
  }
  const body = xml.getElementsByTagNameNS(ns, "body").item(0);
  if (!body) throw new Error("В DOCX нет основного текста");
  const compatibility = "http://schemas.openxmlformats.org/markup-compatibility/2006";
  const walker = xml.createTreeWalker(body, NodeFilter.SHOW_ELEMENT, (node) => {
    if (!(node instanceof Element)) return NodeFilter.FILTER_SKIP;
    const parent = node.parentElement;
    if (parent?.namespaceURI === compatibility && parent.localName === "AlternateContent") {
      // A drawing can have an equivalent legacy textbox in Fallback.
      const branches = Array.from(parent.children).filter(
        (branch) => branch.namespaceURI === compatibility,
      );
      const choice =
        branches.find(
          (branch) =>
            branch.localName === "Choice" && branch.getElementsByTagNameNS(ns, "t").length > 0,
        ) ?? branches.find((branch) => branch.localName === "Fallback");
      if (node !== choice) return NodeFilter.FILTER_REJECT;
    }
    if (node.namespaceURI !== ns) return NodeFilter.FILTER_SKIP;
    if (node.localName === "del" || node.localName === "moveFrom") return NodeFilter.FILTER_REJECT;
    if (node.localName === "tr") {
      const properties = Array.from(node.children).find(
        (child) => child.namespaceURI === ns && child.localName === "trPr",
      );
      if (
        properties &&
        Array.from(properties.children).some(
          (child) => child.namespaceURI === ns && child.localName === "del",
        )
      ) {
        return NodeFilter.FILTER_REJECT;
      }
    }
    return NodeFilter.FILTER_ACCEPT;
  });
  const text: string[] = [];
  for (let element = walker.nextNode(); element instanceof Element; element = walker.nextNode()) {
    switch (element.localName) {
      case "t":
        text.push(element.textContent);
        break;
      case "p":
      case "br":
      case "cr":
        text.push("\n");
        break;
      case "tab":
        text.push("\t");
        break;
    }
  }
  return text.join("");
}
