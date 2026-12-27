import { useEffect, useRef, useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import {
  errorText,
  settingsSchema,
  globalInstructionsSchema,
  type Account as AccountState,
  type AppSettings as Config,
  type Hotkeys,
  type Snapshot,
} from "../bridge/state";
import { Button } from "../ui/Button";
import { HotkeySettings } from "./HotkeySettings";
export type ConnectionActions = {
  loadAccount: () => Promise<AccountState>;
  onLogin: () => void;
  onCancelLogin: () => void;
  onCancelCheck: (id: string) => void;
  onOpenLink: (url: string) => void;
};
export type DiagnosticsActions = {
  onOpenLogs: () => void;
  onArchive: () => void;
};
export type HotkeyBridge = {
  loadDefaults: () => Promise<Hotkeys>;
  suspend: (on: boolean) => Promise<void>;
};
type Tab = "general" | "answers" | "connection" | "hotkeys";
const tabs: [Tab, string][] = [
  ["general", "Общие"],
  ["answers", "Ответы"],
  ["connection", "Подключение"],
  ["hotkeys", "Клавиши"],
];
const isTab = (value: string): value is Tab => tabs.some(([id]) => id === value);

export function AppSettings({
  snapshot,
  initialTab = "general",
  busy = false,
  hotkeyActions,
  connection,
  onSettings,
  onCheck,
  onLog,
  diagnostics,
  onRetrySave,
  onDiscard,
  onExit,
}: {
  snapshot: Snapshot;
  initialTab?: Tab;
  busy?: boolean;
  hotkeyActions: HotkeyBridge;
  connection: ConnectionActions;
  onSettings: (config: Config) => void;
  onCheck: () => void;
  onLog: () => void;
  diagnostics: DiagnosticsActions;
  onRetrySave: () => void;
  onDiscard: () => void;
  onExit: () => void;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const body = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const fontSize = preview ?? snapshot.settings.font_size;
  const commitFont = () => {
    setPreview(null);
    if (!busy && fontSize !== snapshot.settings.font_size) {
      onSettings({ ...snapshot.settings, font_size: fontSize });
    }
  };
  const { operation } = snapshot;
  const checking = operation.kind === "check" && operation.phase === "requesting";
  return (
    <div className="settings-body" ref={body}>
      {snapshot.controls.can_discard && (
        <SaveRecovery
          key={`${snapshot.active_chat_id}:${operation.id}:${operation.phase}`}
          disabled={busy || operation.phase !== "save-pending"}
          onRetry={onRetrySave}
          onDiscard={onDiscard}
        />
      )}
      <Tabs.Root
        className="settings-tabs"
        value={tab}
        onValueChange={(value) => {
          if (isTab(value)) {
            setTab(value);
            if (body.current) body.current.scrollTop = 0;
          }
        }}
      >
        <Tabs.List className="settings-tab-list" aria-label="Разделы настроек">
          {tabs.map(([id, label]) => (
            <Tabs.Trigger key={id} className="settings-tab" value={id}>
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {/* Every panel stays mounted so unsaved instructions and shortcut drafts survive
            tab switches. */}
        <Tabs.Content
          className="settings-form"
          value="general"
          forceMount
          hidden={tab !== "general"}
        >
          <label>
            Тема
            <select
              disabled={busy}
              value={snapshot.settings.theme}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "dark" || value === "light")
                  onSettings({ ...snapshot.settings, theme: value });
              }}
            >
              <option value="dark">Тёмная</option>
              <option value="light">Светлая</option>
            </select>
          </label>
          <label>
            Масштаб интерфейса
            <select
              aria-label="Масштаб интерфейса"
              disabled={busy}
              aria-describedby="ui-scale-help"
              value={snapshot.settings.ui_scale}
              onChange={(event) => {
                const parsed = settingsSchema.shape.ui_scale.safeParse(Number(event.target.value));
                if (parsed.success) onSettings({ ...snapshot.settings, ui_scale: parsed.data });
              }}
            >
              {Array.from({ length: 15 }, (_, index) => 80 + index * 5).map((scale) => (
                <option key={scale} value={scale}>
                  {scale}%{scale === 100 ? " — обычный" : ""}
                </option>
              ))}
              {snapshot.settings.ui_scale % 5 !== 0 && (
                <option value={snapshot.settings.ui_scale}>{snapshot.settings.ui_scale}%</option>
              )}
            </select>
            <span id="ui-scale-help" className="field-help">
              Кнопки, панели, поля и текст целиком
            </span>
          </label>
          <label>
            <span className="label-row">
              Размер текста чата <span className="range-value">{fontSize} px</span>
            </span>
            <input
              type="range"
              min={14}
              max={30}
              disabled={busy}
              value={fontSize}
              onChange={(e) => setPreview(Number(e.target.value))}
              onPointerUp={commitFont}
              onKeyUp={commitFont}
              onBlur={commitFont}
            />
          </label>
          <label className="switch-row">
            <span>Поверх всех окон</span>
            <input
              type="checkbox"
              disabled={busy}
              checked={snapshot.settings.always_on_top}
              onChange={(e) =>
                onSettings({ ...snapshot.settings, always_on_top: e.target.checked })
              }
            />
          </label>
          <p className="form-intro">
            Изменения применяются сразу и сохраняются в solveo-data/settings.json рядом с чатами и
            снимками.
          </p>
          <div className="form-divider" />
          <div className="exit-row">
            <p className="form-intro">
              Закрытие окна только скрывает Solveo в трей. Выход полностью закрывает приложение.
            </p>
            <Button className="danger" onClick={onExit}>
              Выйти из Solveo
            </Button>
          </div>
        </Tabs.Content>
        <Tabs.Content
          className="settings-form"
          value="answers"
          forceMount
          hidden={tab !== "answers"}
        >
          <GlobalInstructions busy={busy} settings={snapshot.settings} onSettings={onSettings} />
        </Tabs.Content>
        <Tabs.Content
          className="settings-form"
          value="connection"
          forceMount
          hidden={tab !== "connection"}
        >
          <h3>{snapshot.provider.label}</h3>
          {tab === "connection" && (
            <Account login={snapshot.login} actions={connection} busy={busy} />
          )}
          <p className="form-intro">
            У Solveo отдельный вход в Codex. Проверка отправит короткий запрос без истории чата.
          </p>
          <div className="button-row">
            {checking ? (
              <Button
                disabled={busy || !snapshot.controls.can_cancel}
                onClick={() => connection.onCancelCheck(operation.id)}
              >
                Отменить проверку
              </Button>
            ) : (
              <Button disabled={busy || !snapshot.controls.can_submit} onClick={onCheck}>
                Проверить соединение
              </Button>
            )}
            <Button disabled={busy} onClick={onLog}>
              Журнал запроса
            </Button>
          </div>
          {operation.kind === "check" && (
            <p className="check-result" role={operation.error ? "alert" : "status"}>
              {operation.error || operation.message}
            </p>
          )}
          <div className="form-divider" />
          <Diagnostics
            snapshot={snapshot}
            actions={diagnostics}
            onSettings={onSettings}
            busy={busy}
          />
        </Tabs.Content>
        <Tabs.Content
          className="settings-form"
          value="hotkeys"
          forceMount
          hidden={tab !== "hotkeys"}
        >
          <HotkeySettings
            hotkeys={snapshot.settings.hotkeys}
            errors={snapshot.hotkey_errors}
            disabled={busy}
            onSave={(hotkeys) => onSettings({ ...snapshot.settings, hotkeys })}
            loadDefaults={hotkeyActions.loadDefaults}
            suspend={hotkeyActions.suspend}
          />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}

function SaveRecovery({
  disabled,
  onRetry,
  onDiscard,
}: {
  disabled: boolean;
  onRetry: () => void;
  onDiscard: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  useEffect(() => {
    if (confirm) cancel.current?.focus();
    else if (returnFocus.current) start.current?.focus();
  }, [confirm]);
  return (
    <div
      className="recovery"
      role="alert"
      onKeyDown={(event) => {
        if (confirm && event.key === "Escape") {
          event.preventDefault();
          setConfirm(false);
        }
      }}
    >
      {confirm ? (
        <>
          <h3>Начать новый чат без ответа?</h3>
          <p>Несохранённый ответ будет потерян. Черновик и снимки перейдут в новый чат.</p>
          <div className="button-row">
            <Button ref={cancel} onClick={() => setConfirm(false)}>
              Отмена
            </Button>
            <Button className="danger" disabled={disabled} onClick={onDiscard}>
              Отбросить ответ
            </Button>
          </div>
        </>
      ) : (
        <>
          <h3>Ответ не сохранён</h3>
          <p>Повторное сохранение не отправит вопрос модели ещё раз.</p>
          <div className="button-row">
            <Button className="primary" disabled={disabled} onClick={onRetry}>
              Повторить сохранение
            </Button>
            <Button
              ref={start}
              disabled={disabled}
              onClick={() => {
                returnFocus.current = true;
                setConfirm(true);
              }}
            >
              Новый чат…
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

// Account shows the sign-in state of Solveo's own Codex profile and runs the
// device-code login. Go owns the login state.
function Account({
  login,
  actions,
  busy,
}: {
  login: Snapshot["login"];
  actions: ConnectionActions;
  busy: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  const [account, setAccount] = useState<{ key: string; value: AccountState | string } | null>(
    null,
  );
  // Re-read the account whenever the login outcome changes.
  const key = `${login.state}:${login.id}:${attempt}`;
  const load = actions.loadAccount;
  useEffect(() => {
    let live = true;
    load().then(
      (value) => {
        if (live) setAccount({ key, value });
      },
      (error: unknown) => {
        if (live) setAccount({ key, value: errorText(error) });
      },
    );
    return () => {
      live = false;
    };
  }, [key, load]);
  const status = account?.key === key ? account.value : "";
  return (
    <>
      <div className="connection-account" role="status">
        {status === ""
          ? "Проверяю вход…"
          : typeof status === "string"
            ? status
            : status.signed_in
              ? `Вход выполнен${status.kind ? ` (${status.kind})` : ""}`
              : "Вход не выполнен"}
      </div>
      {typeof status === "string" && status !== "" && (
        <Button className="align-start" onClick={() => setAttempt((value) => value + 1)}>
          Проверить вход ещё раз
        </Button>
      )}
      {login.state === "pending" && (
        <div className="login-prompt">
          <p>Откройте страницу входа и введите код:</p>
          <p className="login-code">{login.code}</p>
          <div className="button-row">
            <Button className="primary" onClick={() => actions.onOpenLink(login.url)}>
              Открыть страницу входа
            </Button>
            <Button disabled={busy} onClick={actions.onCancelLogin}>
              Отменить вход
            </Button>
          </div>
        </div>
      )}
      {login.state === "failed" && (
        <div className="login-prompt">
          <p>{login.error || "Вход не выполнен"}</p>
          <Button disabled={busy} onClick={actions.onCancelLogin}>
            Закрыть
          </Button>
        </div>
      )}
      {login.state !== "pending" && typeof status !== "string" && !status.signed_in && (
        <Button className="primary" disabled={busy} onClick={actions.onLogin}>
          Войти в Codex
        </Button>
      )}
    </>
  );
}

function GlobalInstructions({
  settings,
  busy,
  onSettings,
}: {
  settings: Config;
  busy: boolean;
  onSettings: (config: Config) => void;
}) {
  const [draft, setDraft] = useState({
    base: settings.global_instructions,
    text: settings.global_instructions,
  });
  if (draft.base !== settings.global_instructions) {
    setDraft({
      base: settings.global_instructions,
      text: draft.text === draft.base ? settings.global_instructions : draft.text,
    });
  }
  const text = draft.text;
  const parsed = globalInstructionsSchema.safeParse(text);
  return (
    <>
      <label>
        Общие инструкции
        <textarea
          rows={10}
          value={text}
          aria-describedby="global-instructions-help"
          onChange={(event) => setDraft({ ...draft, text: event.target.value })}
        />
      </label>
      <p id="global-instructions-help" className="form-intro">
        Применяется к новым чатам. Общие сведения о вас и пожелания к ответам; преднастройка чата
        дополняет их и имеет приоритет. До 16384 символов.
      </p>
      {!parsed.success && <p role="alert">Не более 16384 символов Unicode</p>}
      <Button
        className="primary align-start"
        disabled={busy || !parsed.success || text === settings.global_instructions}
        onClick={() => {
          const value = globalInstructionsSchema.safeParse(text);
          if (value.success) onSettings({ ...settings, global_instructions: value.data });
        }}
      >
        Сохранить общие инструкции
      </Button>
    </>
  );
}

// Diagnostics controls the local session log; Go writes it, the renderer only toggles and opens it.
function Diagnostics({
  snapshot,
  actions,
  busy,
  onSettings,
}: {
  snapshot: Snapshot;
  actions: DiagnosticsActions;
  busy: boolean;
  onSettings: (config: Config) => void;
}) {
  const available = snapshot.diagnostics.available;
  return (
    <>
      <h3>Диагностика</h3>
      <p className="form-intro">
        Каждый запуск пишет журнал в solveo-data/logs: этапы запуска, запросы и их длительность,
        ошибки, сбои распознавания и окон. Хранятся последние 20 запусков. Журналы никуда не
        отправляются; ключи и токены в них не записываются.
      </p>
      {!available && (
        <p role="alert">Журнал этого запуска открыть не удалось: записи не сохраняются.</p>
      )}
      <label className="switch-row">
        <span>Записывать тексты вопросов, ответов и расшифровок</span>
        <input
          type="checkbox"
          disabled={busy}
          aria-describedby="log-content-help"
          checked={snapshot.settings.diagnostics.include_content}
          onChange={(e) =>
            onSettings({
              ...snapshot.settings,
              diagnostics: { ...snapshot.settings.diagnostics, include_content: e.target.checked },
            })
          }
        />
      </label>
      <p id="log-content-help" className="form-intro">
        Помогает разобрать неверный ответ или распознавание. Без этого в журнал попадают только
        длины текстов. Уже записанные журналы не меняются.
      </p>
      <div className="button-row">
        <Button disabled={busy || !available} onClick={actions.onOpenLogs}>
          Открыть папку журналов
        </Button>
        <Button disabled={busy || !available} onClick={actions.onArchive}>
          Собрать архив диагностики
        </Button>
      </div>
      <p className="form-intro">
        Архив с журналами последних 5 запусков появится в solveo-data/exports. Чаты, снимки,
        инструкции и ключи в него не входят.
      </p>
    </>
  );
}
