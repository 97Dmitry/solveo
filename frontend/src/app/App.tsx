import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  AudioLines,
  CircleDot,
  CircleHelp,
  History,
  Image,
  Mic,
  Pin,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import {
  actions,
  client,
  defaultHotkeys,
  onAudioInsert,
  loadAccount,
  loadModels,
  mainRecovery,
  searchHistory,
  suspendHotkeys,
} from "../bridge/wails";
import { RecoveryScreen } from "../diagnostics/Boundary";
import { ChatView } from "../chat/ChatView";
import { AnswerReference } from "../chat/AnswerReference";
import { Composer } from "../chat/Composer";
import { AttachmentStrip } from "../chat/AttachmentStrip";
import { ChatSettings } from "../settings/ChatSettings";
import { AppSettings } from "../settings/AppSettings";
import { HelpPanel } from "../help/HelpPanel";
import { HistoryDrawer } from "../history/HistoryDrawer";
import { Button, IconButton } from "../ui/Button";
import { Drawer } from "../ui/Drawer";
import { CaptureToolbar } from "./CaptureToolbar";
import { Notifications } from "./Notifications";
import "./theme.css";

const speechButtons = {
  idle: { icon: Mic, text: "Речь", label: "Речь: открыть окно распознавания" },
  listening: { icon: AudioLines, text: "Слушаю", label: "Слушаю: открыть окно распознавания" },
  recording: { icon: CircleDot, text: "Запись", label: "Запись встречи: открыть окно речи" },
};

type Panel = "closed" | "configuration" | "settings" | "history" | "images" | "queue" | "help";
export default function App() {
  const state = useSyncExternalStore(client.subscribe, client.getState);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const [panel, setPanel] = useState<Panel>("closed");
  // The help panel opens settings directly on the shortcuts tab.
  const [settingsTab, setSettingsTab] = useState<"general" | "hotkeys">("general");
  const [notice, setNotice] = useState("");
  // 0 hides conversation search; every Ctrl+F increments it to refocus the field.
  const [chatSearch, setChatSearch] = useState(0);
  const copy = useCallback(async (text: string) => {
    const ok = await actions.copy(text);
    if (!ok) setNotice("Не удалось скопировать в буфер обмена");
    return ok;
  }, []);
  // Stable callbacks let the memoized ChatView skip rendering while typing.
  const activeChatID = state.status === "ready" ? state.snapshot.active_chat_id : "";
  useEffect(() => {
    if (activeChatID && !document.querySelector("dialog[open]")) composerRef.current?.focus();
  }, [activeChatID]);
  const followup = useCallback((id: string, kind: string, text: string) => {
    if (client.prepareFollowup(id, kind, text)) composerRef.current?.focus();
  }, []);
  const reuseQuestion = useCallback((id: string) => {
    if (client.reuseQuestion(id)) composerRef.current?.focus();
  }, []);
  const configure = useCallback(() => setPanel("configuration"), []);
  const reuseImage = useCallback(
    (id: string) => {
      void actions.reuseImage(activeChatID, id);
    },
    [activeChatID],
  );
  const openImage = useCallback(
    (id: string) => {
      void actions.image(activeChatID, id);
    },
    [activeChatID],
  );
  const retry = useCallback((id: string) => {
    void client.submit("", id);
  }, []);
  const closeSearch = useCallback(() => {
    setChatSearch(0);
    composerRef.current?.focus();
  }, []);
  useEffect(() => client.connect(), []);
  useEffect(
    () =>
      onAudioInsert((chatID, text) => {
        const current = client.getState();
        if (current.status !== "ready" || current.snapshot.active_chat_id !== chatID) return false;
        const ok = client.insertTranscript(text);
        if (ok) composerRef.current?.focus();
        return ok;
      }),
    [],
  );

  // Ctrl+F searches the open conversation; e.code keeps it layout-independent.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyF") {
        if (document.querySelector("dialog[open]")) return;
        e.preventDefault();
        setChatSearch((n) => n + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const settings = state.status === "ready" ? state.snapshot.settings : null;
  useEffect(() => {
    if (settings) {
      document.documentElement.dataset["theme"] = settings.theme;
      document.documentElement.style.setProperty("--ui-scale", String(settings.ui_scale / 100));
      document.documentElement.style.setProperty("--chat-size", `${settings.font_size}px`);
    }
  }, [settings]);
  if (state.status === "loading")
    return (
      <main className="boot-state">
        <span className="brand-name">Solveo</span>
        <p>Подключаю чат…</p>
      </main>
    );
  if (state.status === "error")
    return (
      <RecoveryScreen
        title="Не удалось открыть чат"
        message={state.error}
        exit={mainRecovery.exit}
      />
    );
  const s = state.snapshot;
  const busy = state.working;
  const close = () => setPanel("closed");
  const openSettings = () => {
    setSettingsTab("general");
    setPanel("settings");
  };
  const error = state.error || s.error;
  const editorDisabled = (busy && !state.submitting) || s.operation.phase === "save-pending";
  const canAddImage = !busy && s.controls.can_submit && s.queue.length < 20;
  const canPrepareFollowup =
    !busy &&
    !state.editor.composing &&
    s.controls.can_submit &&
    state.editor.text === "" &&
    !state.editor.replyToID;
  const receiving =
    s.operation.phase === "requesting" &&
    state.stream.blocks.some(
      (b) => b.chat_id === s.active_chat_id && b.operation_id === s.operation.id && b.text !== "",
    );
  const operationLabel =
    state.submitting && s.operation.phase === "idle"
      ? "Подготавливаю запрос…"
      : receiving
        ? "Получаю ответ…"
        : s.operation.message ||
          (error || s.work_error
            ? "Проверьте уведомления"
            : s.provider_id === s.provider.id
              ? "Готов к работе"
              : "Архив доступен для чтения");
  const panelTitle = {
    configuration: "Преднастройка чата",
    settings: "Настройки Solveo",
    history: "История чатов",
    images: "Снимки чата",
    queue: "Вложения к вопросу",
    help: "Справка и горячие клавиши",
    closed: "",
  } satisfies Record<Panel, string>;
  const queue = (
    <AttachmentStrip
      items={s.queue}
      disabled={busy || !s.controls.can_switch}
      onReorder={(ids) => void actions.reorder(s.active_chat_id, ids)}
      onOpen={openImage}
      onRemove={(id) => void actions.remove(s.active_chat_id, id)}
    />
  );
  const speechMode = s.meeting_recording_id
    ? "recording"
    : state.audio.listening
      ? "listening"
      : "idle";
  const { icon: SpeechIcon, label: audioLabel, text: speechText } = speechButtons[speechMode];
  const toggle = !s.hotkey_errors.toggle && s.settings.hotkeys.toggle;
  const hasContext =
    s.config.context || s.config.position || s.config.instructions || s.context_files.length > 0;
  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand">
          <svg width="26" height="28" viewBox="0 0 26 28" fill="none" aria-hidden="true">
            <path
              d="M20 4H9a5 5 0 0 0 0 10h8a5 5 0 0 1 0 10H6"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="m17 1 4 3-4 3M9 21l-4 3 4 3"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <h1 className="chat-title" title={s.title}>
              {s.title}
            </h1>
            <span className="provider-label">
              Solveo ·{" "}
              {s.provider_id === s.provider.id ? s.provider.label : `${s.provider_id} недоступен`}
            </span>
          </div>
        </div>
        <nav className="header-actions" aria-label="Чат и приложение">
          <Button
            className={`config-chip${hasContext ? " configured" : ""}`}
            title={
              hasContext
                ? "Преднастройка чата: контекст сохранён"
                : "Преднастройка чата: профиль, файлы и инструкции"
            }
            aria-label="Преднастройка"
            onClick={configure}
            disabled={busy || !s.controls.can_switch}
          >
            <SlidersHorizontal size={16} />
            <span>Преднастройка</span>
          </Button>
          {s.images.length > 0 && (
            <Button
              className="images-chip"
              aria-label={`Снимки чата: ${s.images.length}`}
              title={`Все снимки этого чата (${s.images.length})`}
              onClick={() => setPanel("images")}
            >
              <Image size={17} />
              <span>{s.images.length}</span>
            </Button>
          )}
          <IconButton
            label="Поиск в разговоре (Ctrl+F)"
            className={chatSearch ? "selected" : ""}
            aria-pressed={chatSearch > 0}
            onClick={() => (chatSearch ? closeSearch() : setChatSearch(1))}
          >
            <Search size={17} />
          </IconButton>
          <Button
            title={audioLabel}
            aria-label={audioLabel}
            className={`audio-toggle ${speechMode}`}
            onClick={() => void actions.showAudioWindow()}
          >
            <SpeechIcon size={17} />
            <span>{speechText}</span>
          </Button>
          <Button
            className="history-toggle"
            title="История чатов"
            aria-label="История чатов"
            onClick={() => setPanel("history")}
          >
            <History size={18} />
            <span>История</span>
          </Button>
          <Button
            className="new-chat"
            title="Новый чат"
            aria-label="Новый чат"
            disabled={busy || !s.controls.can_switch}
            onClick={() => void actions.newChat()}
          >
            <Plus size={18} />
            <span>Новый чат</span>
          </Button>
          <IconButton
            label={s.settings.always_on_top ? "Открепить окно" : "Поверх всех окон"}
            aria-pressed={s.settings.always_on_top}
            className={s.settings.always_on_top ? "selected" : ""}
            disabled={busy}
            onClick={() => void actions.pin(!s.settings.always_on_top)}
          >
            <Pin size={17} />
          </IconButton>
          <IconButton label="Справка и горячие клавиши" onClick={() => setPanel("help")}>
            <CircleHelp size={18} />
          </IconButton>
          <IconButton label="Настройки Solveo" onClick={openSettings}>
            <Settings size={18} />
          </IconButton>
        </nav>
      </header>
      {(error || s.work_error || s.diagnostics.crash_notice || notice) && (
        <Notifications
          error={error}
          workError={s.work_error}
          crash={s.diagnostics.crash_notice}
          notice={notice}
          dismissNotice={() => setNotice("")}
          {...(s.controls.can_discard ? { onRecover: openSettings } : {})}
        />
      )}
      <ChatView
        key={s.active_chat_id}
        snapshot={s}
        stream={state.stream}
        searchFocus={chatSearch}
        onSearchClose={closeSearch}
        canPrepareFollowup={canPrepareFollowup}
        onFollowup={followup}
        onReuse={reuseQuestion}
        onConfigure={configure}
        onShowAudio={actions.showAudioWindow}
        canReuseImage={canAddImage}
        onReuseImage={reuseImage}
        onOpenImage={openImage}
        onRetry={retry}
        onCopy={copy}
        onOpenLink={actions.openLink}
      />
      <section className="input-area" aria-label="Вопрос и вложения">
        <CaptureToolbar snapshot={s} busy={busy} onQueue={() => setPanel("queue")} onCopy={copy} />
        <p className="visually-hidden" aria-live="polite">
          {s.queue.length ? `К вопросу: ${s.queue.length} из 20 изображений` : "Изображений нет"}
        </p>
        {queue}
        {state.editor.replyToID && (
          <AnswerReference
            messages={s.messages}
            messageID={state.editor.replyToID}
            kind={state.editor.replyToKind}
            {...(!editorDisabled ? { onClear: () => client.clearReference() } : {})}
          />
        )}
        <Composer
          textareaRef={composerRef}
          canAddImage={canAddImage}
          onAddImage={(file) => {
            void actions.importImage(s.active_chat_id, file);
          }}
          onImageError={(message) => {
            void actions.imageError(message);
          }}
          text={state.editor.text}
          disabled={editorDisabled}
          canSend={
            !busy &&
            s.controls.can_submit &&
            (state.editor.text.trim().length > 0 || s.queue.length > 0)
          }
          busy={s.controls.can_cancel}
          onChange={(text) => client.edit(text)}
          onSend={() => {
            void client.submit();
          }}
          onCancel={() => {
            void actions.cancel(s.operation.id);
          }}
          onComposition={(v) => client.setComposing(v)}
        />
        <footer
          className={`status-bar ${s.operation.phase !== "idle" || state.submitting ? "working" : ""}`}
        >
          <span className={`status-dot ${s.operation.phase !== "idle" ? "active" : ""}`} />
          <span className="status-message" title={operationLabel} aria-live="polite">
            {operationLabel}
          </span>
          <span className="hide-hint">
            Shift+Enter — новая строка
            {toggle && ` · ${toggle} — скрыть`}
          </span>
        </footer>
      </section>
      {panel !== "closed" && (
        <Drawer
          key={panel}
          title={panelTitle[panel]}
          onClose={close}
          error={panel === "settings" || panel === "history" ? state.error : ""}
        >
          {panel === "configuration" && (
            <ChatSettings
              loadModels={loadModels}
              saveError={error}
              busy={state.working}
              profileActions={{
                save: actions.saveProfile,
                remove: actions.deleteProfile,
                reload: actions.reloadProfiles,
                create: actions.newChatFromProfile,
              }}
              key={`${s.active_chat_id}:${s.config_revision}`}
              snapshot={s}
              onClose={close}
              onSave={(title, config, files) =>
                actions.saveConfig(s.active_chat_id, title, config, s.config_revision, files)
              }
            />
          )}
          {panel === "help" && (
            <HelpPanel
              hotkeys={s.settings.hotkeys}
              errors={s.hotkey_errors}
              onEditHotkeys={() => {
                setSettingsTab("hotkeys");
                setPanel("settings");
              }}
            />
          )}
          {panel === "settings" && (
            <AppSettings
              initialTab={settingsTab}
              busy={busy}
              hotkeyActions={{ loadDefaults: defaultHotkeys, suspend: suspendHotkeys }}
              connection={{
                loadAccount,
                onLogin: () => {
                  void actions.startLogin();
                },
                onCancelLogin: () => {
                  void actions.cancelLogin();
                },
                onCancelCheck: (id) => {
                  void actions.cancel(id);
                },
                onOpenLink: actions.openLink,
              }}
              onExit={() => {
                void actions.exit();
              }}
              snapshot={s}
              onSettings={(cfg) => {
                void actions.settings(cfg);
              }}
              onCheck={() => {
                void actions.check();
              }}
              onLog={() => {
                void actions.log();
              }}
              diagnostics={{
                onOpenLogs: () => {
                  void actions.openLogs();
                },
                onArchive: () => {
                  void actions.diagnosticsArchive();
                },
              }}
              onRetrySave={() => {
                void actions.retrySave();
              }}
              onDiscard={() => {
                void actions.discard().then((ok) => {
                  if (ok) close();
                });
              }}
            />
          )}
          {panel === "history" && (
            <HistoryDrawer
              snapshot={s}
              busy={busy}
              search={searchHistory}
              onPin={(id, pinned) => {
                void actions.pinChat(id, pinned);
              }}
              onExport={actions.exportChat}
              onReveal={(name) => {
                void actions.revealExport(name);
              }}
              onNew={() => {
                void actions.newChat().then((ok) => {
                  if (ok) close();
                });
              }}
              onOpen={(id) => {
                void actions.openChat(id).then((ok) => {
                  if (ok) close();
                });
              }}
              onDelete={actions.deleteChats}
            />
          )}
          {panel === "images" && (
            <div className="chat-images">
              <p>Все сохранённые снимки этого чата</p>
              <AttachmentStrip
                items={s.images}
                disabled={!canAddImage}
                onReuse={(id) => {
                  void actions.reuseImage(s.active_chat_id, id);
                }}
                onOpen={(id) => {
                  void actions.image(s.active_chat_id, id);
                }}
              />
              {s.images.length === 0 && <p>Снимков пока нет</p>}
            </div>
          )}
          {panel === "queue" && (
            <div className="chat-images">
              <p role="status">
                {s.queue.length
                  ? `Будут отправлены с вопросом: ${s.queue.length} из 20. Стрелки меняют порядок.`
                  : "Вложений нет"}
              </p>
              {queue}
            </div>
          )}
        </Drawer>
      )}
    </main>
  );
}
