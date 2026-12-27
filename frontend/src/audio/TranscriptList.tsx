import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import type { TranscriptSegment } from "../bridge/state";
import { IconButton } from "../ui/Button";
import { sourceLabel } from "./actions";
const time = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
// Final phrases can be sent; interrupted phrases are selectable for manual review.
// Follow new phrases unless the user scrolled up to read.
export function TranscriptList({
  segments,
  selected,
  onToggle,
  empty,
}: {
  segments: TranscriptSegment[];
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
  empty: string;
}) {
  const ref = useRef<HTMLOListElement>(null);
  const [away, setAway] = useState(false);
  const last = segments.at(-1);
  useEffect(() => {
    const list = ref.current;
    if (!list) setAway(false);
    else if (!away) list.scrollTop = list.scrollHeight;
  }, [segments.length, last?.id, last?.text, away]);
  const emptyList = !last;
  useEffect(() => {
    const list = ref.current;
    if (away || !list || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      list.scrollTop = list.scrollHeight;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [away, emptyList]);
  if (segments.length === 0) return <p className="transcript-empty">{empty}</p>;
  return (
    <div className="transcript-viewport">
      <ol
        ref={ref}
        className="transcript"
        onScroll={(e) => {
          const list = e.currentTarget;
          if (list.clientHeight > 0)
            setAway(
              list.scrollHeight - list.scrollTop - list.clientHeight >
                Math.min(24, list.clientHeight / 3),
            );
        }}
      >
        {segments.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className={`segment ${s.track} ${s.final ? "" : "partial"} ${s.sent === true ? "sent" : ""}`}
              aria-pressed={selected.has(s.id)}
              disabled={!s.final && !s.incomplete}
              title={
                s.incomplete || s.gap
                  ? "Перенесите текст в поле ввода и проверьте его перед отправкой"
                  : s.final
                    ? s.sent === true
                      ? "Уже отправлена в чат"
                      : "Выбрать фразу"
                    : "Фраза ещё распознаётся"
              }
              onClick={() => onToggle(s.id)}
            >
              <span className="segment-meta">
                <span>
                  {sourceLabel[s.track]}
                  {s.provider_label ? ` · ${s.provider_label}` : ""}
                </span>
                <span>
                  {s.sent === true && <span className="segment-sent">отправлено · </span>}
                  <time dateTime={s.started_at}>{time.format(new Date(s.started_at))}</time>
                </span>
              </span>
              {(s.incomplete || s.gap) && (
                <strong className="segment-review">
                  {s.gap ? "Пропуск звука" : "Неполная фраза"} · только в поле ввода
                </strong>
              )}
              <span className="segment-text">{s.text || "…"}</span>
            </button>
          </li>
        ))}
      </ol>
      {away && (
        <IconButton
          className="transcript-down"
          label="К последней реплике"
          onClick={() => setAway(false)}
        >
          <ArrowDown size={17} />
        </IconButton>
      )}
    </div>
  );
}
