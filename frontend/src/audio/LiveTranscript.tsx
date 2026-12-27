import { useRef, useState } from "react";
import { CornerDownLeft, Eraser, Send, X } from "lucide-react";
import type { AudioState } from "../bridge/state";
import { Button, IconButton } from "../ui/Button";
import { unsentCount, type AudioActions } from "./actions";
import { TranscriptList } from "./TranscriptList";

// LiveTranscript keeps only the phrase selection locally; selections of vanished or still-changing
// phrases are dropped on every render. Nothing is sent automatically.
export function LiveTranscript({
  audio,
  recording = false,
  disabled,
  canSend,
  sendHotkey,
  actions,
}: {
  audio: AudioState;
  recording?: boolean;
  disabled: boolean;
  canSend: boolean;
  sendHotkey: string;
  actions: AudioActions;
}) {
  const unsent = unsentCount(audio.segments);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const selectable = new Set(
    audio.segments.filter((s) => s.final || s.incomplete).map((s) => s.id),
  );
  const selected = new Set([...picked].filter((id) => selectable.has(id)));
  const chosen = audio.segments.filter((s) => selected.has(s.id));
  const requiresReview = chosen.some((s) => !s.final || s.incomplete || s.gap);
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  const submit = async (action: "send" | "insert") => {
    const ok =
      action === "send"
        ? await actions.send(chosen.map((s) => s.id))
        : await actions.insert(chosen.map((s) => s.text).join("\n"));
    // A failed send can be retried. Preserve any extra rows picked while waiting for the parent.
    if (ok) setPicked((current) => new Set([...current].filter((id) => !selected.has(id))));
  };
  return (
    <section className="live-transcript" aria-label="Расшифровка">
      <TranscriptList
        segments={audio.segments}
        selected={selected}
        onToggle={toggle}
        empty={
          recording
            ? "После остановки запись можно расшифровать на вкладке «Встречи»."
            : audio.listening
              ? "Жду речь…"
              : audio.model === "ready"
                ? "Нажмите «Слушать», чтобы начать. Выбранные фразы можно отправить в чат."
                : "Фразы появятся здесь во время прослушивания."
        }
      />
      {audio.segments.length > 0 && (
        <div className="transcript-actions">
          {chosen.length > 0 ? (
            <>
              <span className="selection-count" aria-live="polite">
                Выбрано: {chosen.length}
                <IconButton label="Снять выбор" onClick={() => setPicked(new Set())}>
                  <X size={14} />
                </IconButton>
              </span>
              <Button
                className="insert-phrases"
                aria-label="В поле ввода"
                title="Вставить в поле ввода без отправки"
                disabled={disabled}
                onClick={() => void submit("insert")}
              >
                <CornerDownLeft size={15} />
                <span>В поле ввода</span>
              </Button>
              {!requiresReview && (
                <Button
                  className="primary"
                  disabled={!canSend || audio.sending_unsent}
                  title="Отправить выбранные фразы в чат"
                  onClick={() => void submit("send")}
                >
                  <Send size={14} />
                  Отправить
                </Button>
              )}
            </>
          ) : (
            <TranscriptCommands disabled={disabled} onClear={actions.clear}>
              <Button
                className="primary"
                disabled={unsent === 0 || !canSend || audio.sending_unsent}
                title={`Отправить все реплики собеседника после последней отправленной${sendHotkey ? ` (${sendHotkey})` : ""}`}
                onClick={actions.sendUnsent}
              >
                <Send size={14} />
                {audio.sending_unsent
                  ? "Жду конец фразы…"
                  : `Отправить новые реплики${unsent ? ` (${unsent})` : ""}`}
              </Button>
            </TranscriptCommands>
          )}
        </div>
      )}
    </section>
  );
}

function TranscriptCommands({
  children,
  onClear,
  disabled,
}: {
  children: React.ReactNode;
  onClear: () => void;
  disabled: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <div
      className="transcript-commands"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setConfirm(false);
      }}
      onKeyDown={(e) => {
        if (confirm && e.key === "Escape") {
          setConfirm(false);
          toggle.current?.focus();
        }
      }}
    >
      {confirm && <span role="status">Очистить эфир?</span>}
      <Button
        ref={toggle}
        className={confirm ? "" : "icon-button"}
        title={confirm ? "Отмена" : "Очистить расшифровку"}
        aria-label={confirm ? "Отмена" : "Очистить расшифровку"}
        disabled={!confirm && disabled}
        onClick={() => setConfirm(!confirm)}
      >
        {confirm ? "Отмена" : <Eraser size={17} />}
      </Button>
      {confirm ? (
        <Button
          className="danger"
          disabled={disabled}
          onClick={() => {
            setConfirm(false);
            onClear();
          }}
        >
          Очистить
        </Button>
      ) : (
        children
      )}
    </div>
  );
}
