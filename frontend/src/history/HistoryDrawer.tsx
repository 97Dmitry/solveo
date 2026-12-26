import { useEffect, useRef, useState } from "react";
import { Download, MessageSquare, Pin, PinOff, Plus, Search, Trash2, X } from "lucide-react";
import {
  errorText,
  type DeleteResult,
  type ExportResult,
  type SearchHit,
  type Snapshot,
} from "../bridge/state";
import { Button, IconButton } from "../ui/Button";

const plural = new Intl.PluralRules("ru-RU");
const chatWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "чат",
  few: "чата",
  many: "чатов",
};
function chatsCount(n: number) {
  return `${n} ${chatWords[plural.select(n)] ?? "чата"}`;
}
type Row = {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: string;
  detail: string;
};
export function HistoryDrawer({
  snapshot,
  busy,
  onOpen,
  onNew,
  onDelete,
  onPin,
  onExport,
  onReveal,
  search,
}: {
  snapshot: Snapshot;
  busy: boolean;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDelete: (ids: string[]) => Promise<DeleteResult | undefined>;
  onPin: (id: string, pinned: boolean) => void;
  onExport: (id: string) => Promise<ExportResult | undefined>;
  onReveal: (name: string) => void;
  search: (query: string) => Promise<SearchHit[]>;
}) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{
    query: string;
    historyKey: string;
    hits: SearchHit[];
    error: string;
  } | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<{
    ids: string[];
    title: string;
    historyKey: string;
  } | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const [report, setReport] = useState<DeleteResult | null>(null);
  const [exported, setExported] = useState<ExportResult | null>(null);
  const canChange = snapshot.controls.can_switch && !busy;
  // Results are refreshed when the history changes (deletion, rename, new answers).
  const historyKey = JSON.stringify(snapshot.history);
  const trimmed = query.trim();
  const fresh = found?.query === trimmed && found.historyKey === historyKey;
  const searching = trimmed !== "" && !fresh;
  const hits = trimmed === "" ? null : fresh ? found.hits : [];
  const searchError = fresh ? found.error : "";
  useEffect(() => {
    if (trimmed === "") return;
    let live = true;
    const timer = setTimeout(() => {
      search(trimmed).then(
        (result) => {
          if (live) setFound({ query: trimmed, historyKey, hits: result, error: "" });
        },
        (error: unknown) => {
          if (live) setFound({ query: trimmed, historyKey, hits: [], error: errorText(error) });
        },
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [trimmed, historyKey, search]);
  useEffect(() => {
    if (confirmation) {
      cancelButton.current?.focus();
    } else if (returnFocus.current) {
      const target = returnFocus.current;
      returnFocus.current = null;
      if (target.isConnected && !target.disabled) target.focus();
      else searchInput.current?.focus();
    }
  }, [confirmation]);
  const known = new Set(snapshot.history.map((h) => h.id));
  const rows: Row[] =
    hits === null
      ? snapshot.history.map((h) => ({
          id: h.id,
          title: h.title,
          pinned: h.pinned,
          updatedAt: h.updated_at,
          detail: h.prepared ? "Подготовлен" : "",
        }))
      : hits
          .filter((h) => known.has(h.chat_id))
          .map((h) => ({
            id: h.chat_id,
            title: h.title,
            pinned: h.pinned,
            updatedAt: h.updated_at,
            detail: h.snippet,
          }));
  const visible = new Set(rows.map((row) => row.id));
  const selected = picked.filter((id) => visible.has(id));
  const selectedSet = new Set(selected);
  const allSelected = rows.length > 0 && selected.length === rows.length;
  const toggle = (id: string) =>
    setPicked((ids) => (ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id]));
  const finishSelection = () => {
    setSelecting(false);
    setPicked([]);
  };
  const confirm = (ids: string[], trigger: HTMLButtonElement) => {
    returnFocus.current = trigger;
    const title = ids.length === 1 ? rows.find((row) => row.id === ids[0])?.title : "";
    setConfirmation({ ids, title: title ?? "", historyKey });
  };
  const remove = async () => {
    if (!confirmation || !canChange || confirmation.historyKey !== historyKey) return;
    const result = await onDelete(confirmation.ids);
    setConfirmation(null);
    if (result) {
      setReport(result);
      setExported(null);
      finishSelection();
    }
  };
  return (
    <div className="history-body">
      <div hidden={!!confirmation}>
        <div className="history-toolbar">
          <Button className="new-chat-button" disabled={!canChange} onClick={onNew}>
            <Plus size={16} />
            Новый чат
          </Button>
          <Button
            className={selecting ? "selected" : ""}
            aria-pressed={selecting}
            disabled={!selecting && snapshot.history.length === 0}
            onClick={() => (selecting ? finishSelection() : setSelecting(true))}
          >
            {selecting ? "Готово" : "Выбрать"}
          </Button>
        </div>
        <label className="history-search">
          <Search size={15} aria-hidden="true" />
          <input
            ref={searchInput}
            data-initial-focus
            type="search"
            aria-label="Поиск по чатам"
            placeholder="Название или текст"
            maxLength={200}
            value={query}
            onChange={(e) => {
              const value = e.target.value;
              if (value.trim() !== trimmed) {
                setFound(null);
                setPicked([]);
              }
              setQuery(value);
            }}
          />
        </label>
        {searchError && (
          <p className="history-note" role="alert">
            {searchError}
          </p>
        )}
        {selecting && (
          <div className="history-selection">
            <span aria-live="polite">Выбрано: {selected.length}</span>
            <Button
              disabled={rows.length === 0}
              onClick={() => setPicked(allSelected ? [] : rows.map((row) => row.id))}
            >
              {allSelected ? "Снять выбор" : "Выбрать все"}
            </Button>
            <Button
              className="danger"
              disabled={!canChange || selected.length === 0}
              onClick={(e) => confirm(selected, e.currentTarget)}
            >
              <Trash2 size={14} />
              Удалить
            </Button>
          </div>
        )}
      </div>
      {confirmation && (
        <div
          className="history-confirm"
          role="alertdialog"
          aria-label="Подтверждение удаления"
          aria-describedby="history-confirm-description"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              setConfirmation(null);
            }
          }}
        >
          <p id="history-confirm-description">
            Удалить {chatsCount(confirmation.ids.length)}
            {confirmation.title && ` «${confirmation.title}»`} вместе со снимками, черновиками и
            очередью?
            {confirmation.ids.includes(snapshot.active_chat_id) &&
              " Текущий чат будет закрыт, откроется другой."}{" "}
            Действие необратимо.
          </p>
          {historyKey !== confirmation.historyKey && !busy && (
            <p role="alert">История изменилась. Проверьте выбор ещё раз.</p>
          )}
          <div>
            <Button ref={cancelButton} onClick={() => setConfirmation(null)}>
              Отмена
            </Button>
            <Button
              className="danger"
              disabled={!canChange || historyKey !== confirmation.historyKey}
              onClick={() => void remove()}
            >
              Удалить
            </Button>
          </div>
        </div>
      )}
      {!confirmation && report && (
        <div className="history-report" role="status">
          <div>
            <span>Удалено: {chatsCount(report.deleted.length)}.</span>
            <IconButton label="Скрыть отчёт" onClick={() => setReport(null)}>
              <X size={14} />
            </IconButton>
          </div>
          {report.failed.length > 0 && (
            <ul role="alert">
              {report.failed.map((f) => (
                <li key={f.id}>
                  Не удалось удалить «{f.title}»: {f.error}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {!confirmation && exported && (
        <div className="history-report" role="status">
          <div>
            <span>Экспортировано в {exported.path}</span>
            <IconButton label="Скрыть отчёт" onClick={() => setExported(null)}>
              <X size={14} />
            </IconButton>
          </div>
          {exported.missing > 0 && (
            <p>Недоступных снимков: {exported.missing}; в файле оставлена отметка.</p>
          )}
          <Button disabled={busy} onClick={() => onReveal(exported.name)}>
            Открыть папку
          </Button>
        </div>
      )}
      <div className="history-list" inert={!!confirmation}>
        {searching ? (
          <p className="history-note" role="status">
            Ищу по чатам…
          </p>
        ) : (
          !searchError &&
          rows.length === 0 && (
            <p className="history-note" role="status">
              {hits ? "Ничего не найдено" : "Чатов пока нет"}
            </p>
          )
        )}
        {rows.map((row) => (
          <div
            className={`history-item ${row.id === snapshot.active_chat_id ? "active" : ""}`}
            key={row.id}
          >
            {selecting && (
              <input
                type="checkbox"
                aria-label={`Выбрать чат ${row.title}`}
                checked={selectedSet.has(row.id)}
                onChange={() => toggle(row.id)}
              />
            )}
            <button
              type="button"
              aria-current={row.id === snapshot.active_chat_id ? "true" : undefined}
              title={row.title}
              disabled={!selecting && !canChange}
              onClick={() => (selecting ? toggle(row.id) : onOpen(row.id))}
            >
              {row.pinned ? <Pin size={17} /> : <MessageSquare size={17} />}
              <span>
                <strong>{row.title}</strong>
                <small>
                  {row.detail && hits === null ? `${row.detail} · ` : ""}
                  {new Date(row.updatedAt).toLocaleDateString("ru-RU", {
                    day: "numeric",
                    month: "short",
                  })}
                </small>
                {hits !== null && <small className="history-snippet">{row.detail}</small>}
              </span>
            </button>
            {!selecting && (
              <div className="history-actions">
                <IconButton
                  label={row.pinned ? `Открепить чат ${row.title}` : `Закрепить чат ${row.title}`}
                  className={row.pinned ? "selected" : ""}
                  disabled={busy}
                  onClick={() => onPin(row.id, !row.pinned)}
                >
                  {row.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                </IconButton>
                <IconButton
                  label={`Экспортировать чат ${row.title}`}
                  disabled={!canChange}
                  onClick={() => {
                    void onExport(row.id).then((result) => {
                      if (result) {
                        setExported(result);
                        setReport(null);
                      }
                    });
                  }}
                >
                  <Download size={14} />
                </IconButton>
                <IconButton
                  label={`Удалить чат ${row.title}`}
                  disabled={!canChange}
                  onClick={(e) => confirm([row.id], e.currentTarget)}
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
