// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";
import type { AudioActions } from "./actions";
import { AudioAlerts } from "./AudioAlerts";
import { LiveTranscript } from "./LiveTranscript";
import { RecognitionSettings } from "./RecognitionSettings";
import { SessionControls } from "./SessionControls";
import { audioFixture } from "../bridge/test-fixture";
import type { AudioState } from "../bridge/state";
afterEach(cleanup);
function actions(): AudioActions {
  return {
    refresh: vi.fn(),
    prepare: vi.fn(),
    startModel: vi.fn(),
    stopModel: vi.fn(),
    startListening: vi.fn(),
    stopListening: vi.fn(),
    clear: vi.fn(),
    send: vi.fn().mockResolvedValue(true),
    sendUnsent: vi.fn(),
    insert: vi.fn().mockResolvedValue(true),
    selectProvider: vi.fn(),
    setKey: vi.fn(),
    deleteKey: vi.fn(),
    setDictionary: vi.fn(),
  };
}
const ok = (id: string) => ({
  id,
  label: id,
  state: "ok" as const,
  message: `${id} готов`,
});
const allOk = (["docker", "engine", "image", "gpu", "model"] as const).map(ok);
function audio(patch: Partial<AudioState>): AudioState {
  return { ...audioFixture(), ...patch };
}
function seg(id: string, text: string, final = true, track: "system" | "mic" = "system") {
  return { id, track, started_at: "2026-10-23T10:00:00Z", text, final };
}
const header = () => within(screen.getByRole("banner"));
const settings = () => within(screen.getByRole("region", { name: "Распознаватель" }));
// The same composition as the window: header controls, alerts, live tab and settings tab.
function renderPanel(state: AudioState, a = actions(), canSend = true, onSetup = vi.fn()) {
  render(
    <>
      <header>
        <SessionControls audio={state} disabled={false} actions={a} onSetup={onSetup} />
      </header>
      <AudioAlerts audio={state} window="" />
      <LiveTranscript
        audio={state}
        disabled={false}
        canSend={canSend}
        sendHotkey="Ctrl+Alt+Space"
        actions={a}
      />
      <RecognitionSettings audio={state} disabled={false} actions={a} />
    </>,
  );
  return a;
}

it("checks readiness when opened without status and offers preparation for missing parts", async () => {
  const a = renderPanel(audio({ checks: [] }));
  expect(a.refresh).toHaveBeenCalledTimes(1);
  cleanup();
  const onSetup = vi.fn();
  const b = renderPanel(
    audio({
      checks: [
        ...allOk.slice(0, 2),
        { id: "image", label: "Образ", state: "missing" as const, message: "Образ не собран" },
      ],
    }),
    actions(),
    true,
    onSetup,
  );
  expect(screen.getByText("Образ не собран")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Запустить модель" })).toBeNull();
  await userEvent.click(header().getByRole("button", { name: "Настроить" }));
  expect(onSetup).toHaveBeenCalled();
  await userEvent.click(settings().getByRole("button", { name: "Подготовить" }));
  expect(b.prepare).toHaveBeenCalled();
});

it("starts the model from the header only when all checks are ok", async () => {
  const a = renderPanel(audio({ checks: allOk }));
  expect(screen.queryByRole("button", { name: "Подготовить" })).toBeNull();
  expect(screen.getAllByRole("button", { name: "Запустить модель" })).toHaveLength(1);
  await userEvent.click(header().getByRole("button", { name: "Запустить модель" }));
  expect(a.startModel).toHaveBeenCalled();
});

it("shows progress while busy and hides commands", () => {
  renderPanel(
    audio({
      checks: allOk,
      busy: "starting",
      model: "starting",
      progress: "Загрузка модели в видеопамять",
    }),
  );
  expect(header().getByText("Загрузка модели в видеопамять")).toBeTruthy();
  expect(header().getByText("Подключаю…")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Запустить модель" })).toBeNull();
});

it("toggles listening and unloads the model only when not listening", async () => {
  const a = renderPanel(audio({ checks: allOk, model: "ready" }));
  await userEvent.click(header().getByRole("button", { name: "Слушать" }));
  expect(a.startListening).toHaveBeenCalled();
  await userEvent.click(settings().getByRole("button", { name: "Выгрузить модель" }));
  expect(a.stopModel).toHaveBeenCalled();
  cleanup();
  const b = renderPanel(audio({ checks: allOk, model: "ready", listening: true }));
  expect(screen.queryByRole("button", { name: "Выгрузить модель" })).toBeNull();
  expect(header().getByText("Слушаю")).toBeTruthy();
  await userEvent.click(header().getByRole("button", { name: "Остановить" }));
  expect(b.stopListening).toHaveBeenCalled();
});

it("indicates microphone-only capture and keeps the stop action available", async () => {
  const actions = renderPanel(
    audio({
      model: "ready",
      listening: true,
      sources: [
        { track: "system", device: "Наушники", active: false, error: "" },
        { track: "mic", device: "Микрофон", active: true, error: "" },
      ],
    }),
  );
  expect(header().getByText("Только микрофон")).toBeTruthy();
  await userEvent.click(header().getByRole("button", { name: "Остановить" }));
  expect(actions.stopListening).toHaveBeenCalled();
});

it("labels sources and lets only final phrases be selected", async () => {
  renderPanel(
    audio({
      model: "ready",
      listening: true,
      sources: [
        { track: "system", device: "Наушники", active: true, error: "" },
        { track: "mic", device: "", active: false, error: "устройство звука не найдено" },
      ],
      segments: [seg("a:1", "Готовая фраза"), seg("b:1", "Говорю сейчас", false, "mic")],
    }),
  );
  expect(header().getByText("Только системный звук")).toBeTruthy();
  expect(screen.getByText(/Наушники/)).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain("устройство звука не найдено");
  const partial = screen.getByRole("button", { name: /Говорю сейчас/ });
  expect(partial.hasAttribute("disabled")).toBe(true);
  const final = screen.getByRole("button", { name: /Готовая фраза/ });
  await userEvent.click(final);
  expect(final.getAttribute("aria-pressed")).toBe("true");
  expect(within(final).getByText("Собеседник")).toBeTruthy();
  expect(screen.getByText("Выбрано: 1")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Снять выбор" }));
  expect(final.getAttribute("aria-pressed")).toBe("false");
});

it("offers interrupted speech for manual review only, outside send-new and send-selected", async () => {
  const a = renderPanel(
    audio({ segments: [{ ...seg("a:1", "неполный текст", false), incomplete: true }] }),
  );
  expect(
    screen.getByRole("button", { name: "Отправить новые реплики" }).hasAttribute("disabled"),
  ).toBe(true);
  const row = screen.getByRole("button", { name: /неполный текст/ });
  expect(row.textContent).toContain("Неполная фраза");
  await userEvent.click(row);
  expect(screen.queryByRole("button", { name: "Отправить" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "В поле ввода" }));
  expect(a.insert).toHaveBeenCalledWith("неполный текст");
  expect(a.send).not.toHaveBeenCalled();
});

it("keeps a final with missing audio out of both submission actions", async () => {
  const a = renderPanel(
    audio({
      segments: [
        {
          ...seg("a:1", "с пропуском"),
          gap: { track: "system", from: "2026-10-25T10:00:00Z", to: "2026-10-25T10:00:01Z" },
        },
      ],
    }),
  );
  expect(
    screen.getByRole("button", { name: "Отправить новые реплики" }).hasAttribute("disabled"),
  ).toBe(true);
  const row = screen.getByRole("button", { name: /с пропуском/ });
  expect(row.textContent).toContain("Пропуск звука");
  await userEvent.click(row);
  expect(screen.queryByRole("button", { name: "Отправить" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "В поле ввода" }));
  expect(a.insert).toHaveBeenCalledWith("с пропуском");
});

it("sends selected ids in transcript order and clears the selection", async () => {
  const a = renderPanel(
    audio({
      model: "ready",
      segments: [seg("a:1", "Первая"), seg("a:2", "Вторая"), seg("a:3", "Третья")],
    }),
  );
  expect(screen.queryByRole("button", { name: "В поле ввода" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: /Третья/ }));
  await userEvent.click(screen.getByRole("button", { name: /Первая/ }));
  expect(screen.queryByRole("button", { name: /Отправить новые реплики/ })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Отправить" }));
  expect(a.send).toHaveBeenCalledWith(["a:1", "a:3"]);
  expect(screen.getByRole("button", { name: /Первая/ }).getAttribute("aria-pressed")).toBe("false");
});

it("inserts selected text into the composer and clears only the live list", async () => {
  const a = renderPanel(audio({ segments: [seg("a:1", "Первая"), seg("a:2", "Вторая")] }));
  await userEvent.click(screen.getByRole("button", { name: /Вторая/ }));
  await userEvent.click(screen.getByRole("button", { name: /Первая/ }));
  await userEvent.click(screen.getByRole("button", { name: "В поле ввода" }));
  expect(a.insert).toHaveBeenCalledWith("Первая\nВторая");
  await userEvent.click(screen.getByRole("button", { name: "Очистить расшифровку" }));
  expect(a.clear).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Отмена" }));
  await userEvent.keyboard("{Escape}");
  const clear = screen.getByRole("button", { name: "Очистить расшифровку" });
  expect(document.activeElement).toBe(clear);
  await userEvent.click(clear);
  await userEvent.click(screen.getByRole("button", { name: "Очистить" }));
  expect(a.clear).toHaveBeenCalled();
});

it.each(["Отправить", "В поле ввода"])("keeps selection after a failed «%s»", async (action) => {
  const a = actions();
  a.insert = vi.fn().mockResolvedValue(false);
  a.send = vi.fn().mockResolvedValue(false);
  renderPanel(audio({ segments: [seg("a:1", "Первая")] }), a);
  const phrase = screen.getByRole("button", { name: /Первая/ });
  await userEvent.click(phrase);
  await userEvent.click(screen.getByRole("button", { name: action }));
  expect(phrase.getAttribute("aria-pressed")).toBe("true");
});

it("offers a retry even when the first readiness check failed without any rows", async () => {
  const a = renderPanel(audio({ error: "Нет ответа", checks: [] }));
  await userEvent.click(settings().getByRole("button", { name: "Проверить снова" }));
  expect(a.refresh).toHaveBeenCalledTimes(2);
});

it("disables sending while the chat cannot submit", async () => {
  renderPanel(audio({ segments: [seg("a:1", "Первая")] }), actions(), false);
  await userEvent.click(screen.getByRole("button", { name: /Первая/ }));
  expect((screen.getByRole("button", { name: "Отправить" }) as HTMLButtonElement).disabled).toBe(
    true,
  );
  expect((screen.getByRole("button", { name: "В поле ввода" }) as HTMLButtonElement).disabled).toBe(
    false,
  );
});

it("sends every interviewer phrase after the last sent one", async () => {
  const a = renderPanel(
    audio({
      segments: [
        { ...seg("a:1", "Старый вопрос"), sent: true },
        seg("b:1", "кандидат", true, "mic"),
        seg("a:2", "Новый вопрос"),
        seg("a:3", "договаривает", false),
      ],
    }),
  );
  const button = screen.getByRole("button", { name: "Отправить новые реплики (2)" });
  expect(button.getAttribute("title")).toContain("Ctrl+Alt+Space");
  await userEvent.click(button);
  expect(a.sendUnsent).toHaveBeenCalledTimes(1);
  expect(
    within(screen.getByRole("button", { name: /Старый вопрос/ })).getByText(/отправлено/),
  ).toBeTruthy();
  expect(
    within(screen.getByRole("button", { name: /Новый вопрос/ })).queryByText(/отправлено/),
  ).toBeNull();
});

it("shows a pending send, nothing new to send and send failures", () => {
  renderPanel(
    audio({ segments: [seg("a:1", "вопрос", false)], sending_unsent: true, send_error: "" }),
  );
  expect(
    (screen.getByRole("button", { name: "Жду конец фразы…" }) as HTMLButtonElement).disabled,
  ).toBe(true);
  cleanup();
  renderPanel(
    audio({
      segments: [{ ...seg("a:1", "вопрос"), sent: true }],
      send_error: "Реплика собеседника ещё распознаётся",
    }),
  );
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Отправить новые реплики" }).disabled,
  ).toBe(true);
  expect(screen.getByRole("alert").textContent).toContain(
    "Отправка новых реплик: Реплика собеседника ещё распознаётся",
  );
  cleanup();
  renderPanel(audio({ segments: [seg("a:1", "вопрос")] }), actions(), false);
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Отправить новые реплики (1)" }).disabled,
  ).toBe(true);
});

it("explains when recognition is unavailable", () => {
  renderPanel(audio({ available: false }));
  expect(header().getByText(/Распознавание речи недоступно/)).toBeTruthy();
});

const grok = {
  id: "grok",
  label: "Grok STT (облако xAI)",
  local: false,
  preparable: false,
  needs_key: true,
  key_label: "API-ключ xAI",
  vendor: "xAI",
  start_label: "Подключить",
  stop_label: "Отключить",
  max_phrases: 100,
  max_phrase_runes: 50,
};
const providers = [
  { id: "qwen", label: "Qwen3-ASR (локально)", local: true },
  { id: "grok", label: "Grok STT (облако xAI)", local: false },
];

it("switches the provider only while recognition is stopped", async () => {
  const a = renderPanel(audio({ providers }));
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Распознаватель" }), "grok");
  expect(a.selectProvider).toHaveBeenCalledWith("grok");
  expect(screen.getByText(/Локально: звук не покидает компьютер/)).toBeTruthy();
  cleanup();
  renderPanel(audio({ providers, model: "ready", listening: true }));
  expect(screen.getByRole("combobox", { name: "Распознаватель" }).hasAttribute("disabled")).toBe(
    true,
  );
  expect(screen.getByText(/меняется только после отключения/)).toBeTruthy();
});

it("marks a cloud provider and takes button wording from it", () => {
  renderPanel(
    audio({
      provider: grok,
      providers,
      key_configured: true,
      checks: [{ id: "key", label: "Ключ xAI", state: "ok", message: "Ключ задан" }],
    }),
  );
  expect(screen.getByText("Облако: звук отправляется в xAI")).toBeTruthy();
  expect(header().getByRole("button", { name: "Подключить" })).toBeTruthy();
  expect(header().getByText("Grok STT (облако xAI)")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Запустить модель" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Подготовить" })).toBeNull();
});

it("stores the key without ever showing the saved one", async () => {
  const a = renderPanel(audio({ provider: grok, providers, key_configured: true }));
  expect(settings().getAllByText("Ключ сохранён").length).toBeGreaterThan(0);
  const field = screen.getByLabelText<HTMLInputElement>("API-ключ xAI");
  expect(field.value).toBe("");
  expect(field.type).toBe("password");
  await userEvent.type(field, "xai-new-key");
  await userEvent.click(screen.getByRole("button", { name: "Сохранить ключ" }));
  expect(a.setKey).toHaveBeenCalledWith("grok", "xai-new-key");
  expect(field.value).toBe("");
  await userEvent.click(screen.getByRole("button", { name: "Удалить ключ" }));
  expect(a.deleteKey).toHaveBeenCalledWith("grok");
});

it("never carries an unsaved key to a different provider", async () => {
  const a = actions();
  const form = (provider: AudioState["provider"]) => (
    <RecognitionSettings audio={audio({ provider })} disabled={false} actions={a} />
  );
  const panel = render(form(grok));
  await userEvent.type(screen.getByLabelText("API-ключ xAI"), "placeholder");
  panel.rerender(form({ ...grok, id: "gemini", key_label: "API-ключ Google" }));
  expect(screen.getByLabelText<HTMLInputElement>("API-ключ Google").value).toBe("");
  await userEvent.click(screen.getByRole("button", { name: "Сохранить ключ" }));
  expect(a.setKey).not.toHaveBeenCalled();
});

it("reports lag per live source and clears the warning after recovery", () => {
  const view = (lag: number) => (
    <AudioAlerts
      audio={audio({
        sources: [
          { track: "system", device: "System", active: true, error: "", lag_seconds: lag },
          { track: "mic", device: "Mic", active: false, error: "Обрыв", lag_seconds: 10 },
        ],
      })}
      window=""
    />
  );
  const panel = render(view(7));
  expect(screen.getByText(/Собеседник: распознавание отстаёт/).textContent).toBe(
    "Собеседник: распознавание отстаёт на 7 с",
  );
  expect(screen.getByRole("alert").textContent).toBe("Микрофон: Обрыв");
  panel.rerender(view(0));
  expect(screen.queryByText(/отстаёт/)).toBeNull();
});

it("keeps stop and current failures outside the settings section", () => {
  renderPanel(
    audio({
      model: "ready",
      listening: true,
      checks: allOk,
      error: "Сеанс потерян",
      history_error: "Диск заполнен",
      sources: [{ track: "mic", device: "Микрофон", active: false, error: "Потерян микрофон" }],
    }),
  );
  const section = screen.getByRole("region", { name: "Распознаватель" });
  for (const text of [/Потерян микрофон/, /Сеанс потерян/, /История: Диск заполнен/]) {
    const alert = screen.getByText(text);
    expect(alert.getAttribute("role")).toBe("alert");
    expect(section.contains(alert)).toBe(false);
  }
  expect(section.contains(header().getByRole("button", { name: "Остановить" }))).toBe(false);
});
