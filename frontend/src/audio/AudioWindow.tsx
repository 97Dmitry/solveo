import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { BookOpen, PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import { audioWindow, type AudioWindowView } from "../bridge/wails";
import { errorText, type QuestionCommand, type QuestionState } from "../bridge/state";
import { autoAnswersStatus } from "../ui/autoAnswersStatus";
import { Button, IconButton } from "../ui/Button";
import type { AudioActions } from "./actions";
import { AudioAlerts } from "./AudioAlerts";
import { AudioHistory } from "./AudioHistory";
import { DictionarySettings } from "./DictionarySettings";
import { LiveTranscript } from "./LiveTranscript";
import { questionCommand } from "./question";
import { QuestionCard, QuestionToggle } from "./QuestionCard";
import { QuestionSettings } from "./QuestionSettings";
import { RecognitionSettings } from "./RecognitionSettings";
import { needsSetup } from "./readiness";
import { RecordingControls, SessionControls } from "./SessionControls";

import { Meetings } from "./Meetings";
import { emptyMeetingState } from "../bridge/meeting-state";

type Tab = "live" | "history" | "dictionary" | "settings" | "meetings";
const isTab = (value: string): value is Tab =>
  value === "meetings" ||
  value === "live" ||
  value === "history" ||
  value === "dictionary" ||
  value === "settings";

export function AudioWindow() {
  const [tab, setTab] = useState<Tab>("live");
  const [view, setView] = useState<AudioWindowView | null>(null);
  const [pollError, setPollError] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const settingsTab = useRef<HTMLButtonElement>(null);
  const focusSettings = useRef(false);
  const question = useCallback(async (command: QuestionCommand) => {
    setPending(true);
    try {
      await audioWindow.execute({ name: "question", question: command });
    } finally {
      setPending(false);
    }
  }, []);
  const requestCatalog = useCallback(
    (view: QuestionState) => {
      if (view.available && view.models.length === 0)
        void question(questionCommand(view, "models")).catch((error: unknown) =>
          setError(errorText(error)),
        );
    },
    [question],
  );
  useEffect(() => {
    let stopped = false;
    let ready = false;
    let settingsVersion = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      try {
        const next = await audioWindow.state();
        if (stopped) return;
        setView(next);
        const version = next.settings_version ?? 0;
        if (version > settingsVersion) {
          settingsVersion = version;
          focusSettings.current = true;
          setTab("settings");
          requestCatalog(next.question);
        }
        document.documentElement.dataset["theme"] = next.theme;
        document.documentElement.style.setProperty("--ui-scale", String(next.ui_scale / 100));
        if (!ready) {
          await audioWindow.ready();
          ready = true;
        }
        if (!stopped) setPollError("");
      } catch (e) {
        if (!stopped) setPollError(errorText(e));
      } finally {
        if (!stopped)
          timer = setTimeout(() => {
            void poll();
          }, 200);
      }
    };
    void poll();
    return () => {
      stopped = true;
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [requestCatalog]);
  useLayoutEffect(() => {
    if (tab === "settings" && focusSettings.current) {
      focusSettings.current = false;
      settingsTab.current?.focus({ preventScroll: true });
    }
  }, [tab, view?.settings_version]);
  const execute = useCallback(
    async (
      name: string,
      extra: {
        provider?: string;
        key?: string;
        ids?: string[];
        text?: string;
        chat_id?: string;
        phrases?: string[];
      } = {},
    ) => {
      setPending(true);
      setError("");
      try {
        await audioWindow.execute({ name, ...extra });
        return true;
      } catch (e) {
        setError(errorText(e));
        return false;
      } finally {
        setPending(false);
      }
    },
    [],
  );
  const refresh = useCallback(() => void execute("refresh"), [execute]);
  if (!view)
    return (
      <main className="boot-state">
        <p role="status">Подключаю аудио…</p>
        {pollError && <p role="alert">{pollError}</p>}
      </main>
    );
  const chatID = view.chat_id;
  const actions: AudioActions = {
    refresh,
    prepare: () => void execute("prepare"),
    startModel: () => void execute("startModel"),
    stopModel: () => void execute("stopModel"),
    startListening: () => void execute("startListening"),
    stopListening: () => void execute("stopListening"),
    clear: () => void execute("clear"),
    send: (ids) => execute("send", { ids, chat_id: chatID }),
    sendUnsent: () => void execute("sendUnsent", { chat_id: chatID }),
    insert: (text) => execute("insert", { text, chat_id: chatID }),
    selectProvider: (provider) => void execute("selectProvider", { provider }),
    setKey: (provider, key) => void execute("setKey", { provider, key }),
    deleteKey: (provider) => void execute("deleteKey", { provider }),
    setDictionary: (phrases) => void execute("setDictionary", { phrases }),
  };
  const disabled = pending || view.disabled;
  const meetings = view.meetings ?? emptyMeetingState;
  const recording = meetings.recording_id;
  const history = view.audio.history_enabled;
  const active = tab === "history" && !history ? "live" : tab;
  const chatTitle = view.chat_title || "Новый чат";
  const answersStatus = view.auto_answers_state && autoAnswersStatus[view.auto_answers_state];
  // Opening settings is the explicit action that requests the builder's model catalog.
  const open = (next: Tab) => {
    setTab(next);
    if (next === "settings" && active !== "settings") requestCatalog(view.question);
  };
  return (
    <main className="audio-window">
      <header className="audio-window-header">
        <div className="audio-window-top">
          <h1 className="audio-window-chat" title={chatTitle}>
            Чат: {chatTitle}
          </h1>
          <div className="audio-answers-entry" data-status={view.auto_answers_state}>
            <Button
              className="small"
              title={answersStatus ? `Автоответы: ${answersStatus}` : "Автоответы"}
              aria-describedby={answersStatus ? "auto-answers-status" : undefined}
              disabled={pending}
              onClick={() => void execute("showAnswers")}
            >
              Автоответы
            </Button>
            {answersStatus && (
              <span className="audio-answers-state" id="auto-answers-status" role="status">
                {answersStatus}
              </span>
            )}
          </div>
          <IconButton
            label={view.docked ? "Открепить" : "Прикрепить слева"}
            disabled={pending}
            aria-pressed={view.docked}
            className={view.docked ? "selected" : ""}
            onClick={() => void execute(view.docked ? "float" : "dockLeft")}
          >
            {view.docked ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
          </IconButton>
        </div>
        {recording ? (
          <RecordingControls key={recording} id={recording} onError={setError} />
        ) : (
          <SessionControls
            audio={view.audio}
            disabled={pending || (!view.audio.listening && view.disabled)}
            actions={actions}
            onSetup={() => open("settings")}
          />
        )}
      </header>
      <AudioAlerts audio={view.audio} window={pollError || error || view.window_error} />
      <Tabs.Root
        className="audio-tabs"
        value={active}
        onValueChange={(value) => {
          if (isTab(value)) open(value);
        }}
      >
        <Tabs.List className="audio-tab-list" aria-label="Разделы окна распознавания">
          <Tabs.Trigger className="audio-tab" value="live">
            Эфир
            {view.audio.listening && <span className="tab-dot listening" aria-hidden="true" />}
          </Tabs.Trigger>
          <Tabs.Trigger
            className="audio-tab"
            value="meetings"
            aria-label={recording ? "Встречи: идёт запись" : undefined}
          >
            Встречи
            {recording && <span className="tab-dot recording" aria-hidden="true" />}
          </Tabs.Trigger>
          {history && (
            <Tabs.Trigger className="audio-tab" value="history">
              История
            </Tabs.Trigger>
          )}
          <Tabs.Trigger
            className="audio-tab"
            value="dictionary"
            aria-label="Словарь"
            title="Словарь"
          >
            <BookOpen size={16} aria-hidden="true" />
            <span>Словарь</span>
          </Tabs.Trigger>
          <Tabs.Trigger
            className="audio-tab"
            value="settings"
            ref={settingsTab}
            aria-label="Настройки"
            title="Настройки"
          >
            <Settings size={16} aria-hidden="true" />
            <span>Настройки</span>
            {needsSetup(view.audio) && (
              <span className="tab-dot attention" aria-label="требуется настройка" />
            )}
          </Tabs.Trigger>
        </Tabs.List>
        {/* Live, dictionary and settings stay mounted so local selection, edits and form input survive tab
            switches; history loads only while its tab is open. */}
        <Tabs.Content
          key={chatID}
          className="audio-tab-panel live"
          value="live"
          forceMount
          hidden={active !== "live"}
        >
          <QuestionToggle view={view.question} />
          <QuestionCard
            view={view.question}
            busy={pending}
            canSend={view.can_send}
            execute={question}
            onOpenSettings={() => open("settings")}
          />
          <LiveTranscript
            audio={view.audio}
            recording={Boolean(recording)}
            disabled={disabled}
            canSend={!disabled && view.can_send}
            sendHotkey={view.send_hotkey}
            actions={actions}
          />
        </Tabs.Content>
        <Tabs.Content
          className="audio-tab-panel settings"
          value="meetings"
          forceMount
          hidden={active !== "meetings"}
        >
          <Meetings
            state={meetings}
            listening={view.audio.listening}
            active={active === "meetings"}
          />
        </Tabs.Content>
        {history && (
          <Tabs.Content className="audio-tab-panel history" value="history">
            <AudioHistory chatID={chatID} />
          </Tabs.Content>
        )}
        <Tabs.Content
          className="audio-tab-panel settings"
          value="dictionary"
          forceMount
          hidden={active !== "dictionary"}
        >
          <DictionarySettings
            dictionary={view.dictionary}
            audio={view.audio}
            disabled={pending}
            onSave={actions.setDictionary}
          />
        </Tabs.Content>
        <Tabs.Content
          className="audio-tab-panel settings"
          value="settings"
          forceMount
          hidden={active !== "settings"}
        >
          <RecognitionSettings audio={view.audio} disabled={disabled} actions={actions} />
          <QuestionSettings key={chatID} view={view.question} busy={pending} execute={question} />
          <section className="settings-section" aria-label="Окно">
            <h2>Окно</h2>
            <p className="audio-note">
              {view.docked
                ? "Прикреплено слева: следует за основным окном и скрывается вместе с ним."
                : "Плавающее окно. Кнопка в правом верхнем углу прикрепляет его слева от основного."}
            </p>
            <p className="audio-note">Закрытие окна не останавливает прослушивание.</p>
          </section>
        </Tabs.Content>
      </Tabs.Root>
    </main>
  );
}
