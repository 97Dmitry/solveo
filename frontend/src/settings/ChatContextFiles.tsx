import { useEffect, useRef, useState } from "react";
import type { ContextFile, Snapshot } from "../bridge/state";
import { errorText } from "../bridge/state";
import { Button } from "../ui/Button";
import {
  contextFileAccept,
  maxContextBytes,
  maxContextFiles,
  readContextFile,
} from "./contextFiles";

export type ContextFileEntry =
  | Snapshot["context_files"][number]
  | (ContextFile & { bytes: number });

export function ChatContextFiles({
  files,
  locked,
  disabled,
  onChange,
  onBusy,
}: {
  files: ContextFileEntry[];
  locked: boolean;
  disabled: boolean;
  onChange: (files: ContextFileEntry[]) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [failure, setFailure] = useState("");
  const reading = useRef<AbortController | null>(null);
  const [isReading, setReading] = useState(false);
  useEffect(() => () => reading.current?.abort(), []);

  async function addFiles(selected: File[]) {
    if (reading.current || locked || disabled || selected.length === 0) return;
    const controller = new AbortController();
    reading.current = controller;
    setReading(true);
    setFailure("");
    onBusy(true);
    const next = [...files];
    let remaining = maxContextBytes - files.reduce((bytes, file) => bytes + file.bytes, 0);
    const failures: string[] = [];
    try {
      for (const file of selected) {
        if (next.length === maxContextFiles) {
          failures.push("Достигнут лимит в 12 файлов");
          break;
        }
        if (next.some((entry) => entry.name === file.name)) {
          failures.push(`${file.name} — файл с таким именем уже добавлен`);
          continue;
        }
        try {
          const context = await readContextFile(file, remaining, controller.signal);
          next.push(context);
          remaining -= context.bytes;
        } catch (cause) {
          if (controller.signal.aborted) return;
          failures.push(`${file.name} — ${errorText(cause)}`);
        }
      }
      onChange(next);
      setFailure(failures.join("\n"));
    } finally {
      reading.current = null;
      if (!controller.signal.aborted) {
        setReading(false);
        onBusy(false);
      }
    }
  }

  return (
    <section className="chat-context-files" aria-label="Файлы контекста">
      <h3>Файлы контекста</h3>
      <p className="form-intro">
        {locked
          ? "Список материалов фиксируется с первым вопросом."
          : "До первого вопроса можно добавить PDF с текстом, DOCX, TXT, Markdown и другие текстовые файлы UTF-8. Codex получит извлечённый текст при отправке вопроса."}
      </p>
      {!locked && (
        <label>
          Добавить файлы
          <input
            type="file"
            accept={contextFileAccept}
            multiple
            disabled={disabled || isReading || files.length >= maxContextFiles}
            onChange={(event) => {
              const selected = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              void addFiles(selected);
            }}
          />
        </label>
      )}
      {isReading && (
        <p className="form-intro" role="status">
          Извлекаю текст…
        </p>
      )}
      {failure && (
        <p className="context-file-error" role="alert">
          {failure}
        </p>
      )}
      {files.length > 0 && (
        <ul>
          {files.map((file) => (
            <li key={file.name}>
              <span title={file.name}>{file.name}</span>
              <small>{Math.max(1, Math.round(file.bytes / 1024))} КиБ</small>
              {!locked && (
                <Button
                  className="small"
                  disabled={disabled || isReading}
                  aria-label={`Убрать ${file.name}`}
                  onClick={() => onChange(files.filter((entry) => entry.name !== file.name))}
                >
                  Убрать
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
