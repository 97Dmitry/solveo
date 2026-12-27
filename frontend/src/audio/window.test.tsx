// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { audioFixture, questionFixture } from "../bridge/test-fixture";
import { emptyMeetingState } from "../bridge/meeting-state";
import { AudioWindow } from "./AudioWindow";
type Command = { name: string; question?: { action: string; chat_id: string } };
const api = vi.hoisted(() => ({
  state: vi.fn(),
  ready: vi.fn(),
  execute: vi.fn<(command: Command) => Promise<void>>(),
}));
const meetings = vi.hoisted(() => ({ list: vi.fn(), command: vi.fn() }));
vi.mock("../bridge/wails", () => ({ audioWindow: api, meetingBridge: meetings }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("shows the target chat and sends selected final IDs with that target", async () => {
  api.state.mockResolvedValue({
    question: questionFixture(),
    audio: {
      ...audioFixture(),
      model: "ready",
      segments: [
        {
          id: "seg",
          track: "system",
          started_at: "2026-10-23T10:00:00Z",
          text: "Вопрос",
          final: true,
        },
      ],
    },
    chat_id: "chat",
    chat_title: "Интервью",
    can_send: true,
    disabled: false,
    theme: "dark",
    ui_scale: 100,
    show_version: 1,
    dictionary: [],
  });
  api.ready.mockResolvedValue(undefined);
  api.execute.mockResolvedValue(undefined);
  render(<AudioWindow />);
  expect(await screen.findByText("Чат: Интервью")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /Собеседник.*Вопрос/ }));
  await userEvent.click(screen.getByRole("button", { name: "Отправить" }));
  await waitFor(() =>
    expect(api.execute).toHaveBeenCalledWith({ name: "send", ids: ["seg"], chat_id: "chat" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Отправить новые реплики (1)" }));
  await waitFor(() =>
    expect(api.execute).toHaveBeenCalledWith({ name: "sendUnsent", chat_id: "chat" }),
  );
  expect(api.ready).toHaveBeenCalled();
});

it("keeps Stop tied to the current recording across tabs while the main chat is busy", async () => {
  api.state.mockResolvedValue({
    question: questionFixture(),
    audio: { ...audioFixture(), available: false },
    disabled: true,
    meetings: { ...emptyMeetingState, recording_id: "meeting" },
    chat_id: "chat",
    chat_title: "Встреча",
    theme: "dark",
    ui_scale: 100,
    dictionary: [],
  });
  api.ready.mockResolvedValue(undefined);
  meetings.list.mockResolvedValue({ items: [], notice: "" });
  meetings.command
    .mockRejectedValueOnce(new Error("Запись изменилась"))
    .mockResolvedValue(undefined);
  render(<AudioWindow />);
  const tab = await screen.findByRole("tab", { name: "Встречи: идёт запись" });
  expect(tab.getAttribute("aria-selected")).toBe("false");
  expect(screen.queryByText("Не подключён")).toBeNull();
  expect(screen.getByText(/После остановки/)).toBeTruthy();
  const stop = screen.getByRole("button", { name: "Остановить запись" });
  await userEvent.click(stop);
  expect((await screen.findByRole("alert")).textContent).toBe("Запись изменилась");
  await userEvent.click(tab);
  expect(screen.getByRole("button", { name: "Остановить запись" })).toBe(stop);
  await userEvent.click(stop);
  expect(meetings.command).toHaveBeenCalledTimes(2);
  expect(meetings.command).toHaveBeenLastCalledWith({
    action: "stop",
    id: "meeting",
    title: "",
    tracks: [],
    partial: false,
  });
  expect(screen.queryByText("Запись изменилась")).toBeNull();
  expect(stop.hasAttribute("disabled")).toBe(true);
});

it("keeps failed sends in the same chat but drops selection when the target changes", async () => {
  const state = {
    question: questionFixture(),
    audio: {
      ...audioFixture(),
      model: "ready",
      segments: [
        {
          id: "seg",
          track: "system",
          started_at: "2026-10-23T10:00:00Z",
          text: "Вопрос",
          final: true,
        },
      ],
    },
    chat_id: "old",
    chat_title: "Интервью",
    can_send: true,
    disabled: false,
    theme: "dark",
    ui_scale: 100,
    dictionary: [],
  };
  api.state.mockResolvedValue(state);
  api.ready.mockResolvedValue(undefined);
  api.execute.mockImplementation(({ name }) =>
    name === "send" ? Promise.reject(new Error("Отправка не удалась")) : Promise.resolve(),
  );
  render(<AudioWindow />);
  const question = await screen.findByRole("button", { name: /Собеседник.*Вопрос/ });
  await userEvent.click(question);
  await userEvent.click(screen.getByRole("button", { name: "Отправить" }));
  expect(await screen.findByText(/Отправка не удалась/)).toBeTruthy();
  expect(question.getAttribute("aria-pressed")).toBe("true");
  api.state.mockResolvedValue({ ...state, chat_id: "new", chat_title: "Другой чат" });
  await screen.findByText("Чат: Другой чат");
  expect(
    screen.getByRole("button", { name: /Собеседник.*Вопрос/ }).getAttribute("aria-pressed"),
  ).toBe("false");
});

it("clears transient state read errors when polling succeeds again", async () => {
  const state = {
    question: questionFixture(),
    audio: { ...audioFixture(), available: false },
    chat_id: "chat",
    chat_title: "Активный чат",
    theme: "dark",
    ui_scale: 100,
    dictionary: [],
  };
  api.state
    .mockResolvedValueOnce(state)
    .mockRejectedValueOnce(new Error("Временный сбой"))
    .mockResolvedValue(state);
  render(<AudioWindow />);
  expect(await screen.findByText(/Временный сбой/)).toBeTruthy();
  await waitFor(() => expect(screen.queryByText(/Временный сбой/)).toBeNull());
});

it("switches between floating and left-attached modes", async () => {
  const base = {
    question: questionFixture(),
    audio: audioFixture(),
    chat_id: "chat",
    chat_title: "Интервью",
    can_send: true,
    disabled: false,
    theme: "dark",
    ui_scale: 100,
    show_version: 1,
    dictionary: [],
    pinned: false,
    docked: false,
    window_error: "",
  };
  api.state.mockResolvedValue(base);
  api.ready.mockResolvedValue(undefined);
  api.execute.mockResolvedValue(undefined);
  render(<AudioWindow />);
  await userEvent.click(await screen.findByRole("button", { name: "Прикрепить слева" }));
  expect(api.execute).toHaveBeenCalledWith({ name: "dockLeft" });
  api.state.mockResolvedValue({ ...base, docked: true });
  await userEvent.click(await screen.findByRole("button", { name: "Открепить" }));
  expect(api.execute).toHaveBeenCalledWith({ name: "float" });
});

it("keeps live selection across tabs and requests the model catalog when settings open", async () => {
  api.state.mockResolvedValue({
    question: questionFixture(),
    audio: {
      ...audioFixture(),
      history_enabled: true,
      model: "ready",
      segments: [
        {
          id: "seg",
          track: "system",
          started_at: "2026-10-23T10:00:00Z",
          text: "Вопрос",
          final: true,
        },
      ],
    },
    chat_id: "chat",
    chat_title: "Интервью",
    can_send: true,
    disabled: false,
    theme: "dark",
    ui_scale: 100,
    show_version: 1,
    dictionary: [],
    pinned: false,
    docked: false,
    window_error: "",
  });
  api.ready.mockResolvedValue(undefined);
  api.execute.mockResolvedValue(undefined);
  render(<AudioWindow />);
  await userEvent.click(await screen.findByRole("button", { name: /Собеседник.*Вопрос/ }));
  expect(screen.getByRole("tab", { name: "История" })).toBeTruthy();
  await userEvent.click(screen.getByRole("tab", { name: "Настройки" }));
  expect(screen.getByRole("tab", { name: "Настройки" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("region", { name: "Распознаватель" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Собеседник.*Вопрос/ })).toBeNull();
  expect(
    api.execute.mock.calls.some(
      ([c]) => c.question?.action === "models" && c.question.chat_id === "chat",
    ),
  ).toBe(true);
  // The session controls stay in the header on every tab.
  expect(screen.getByRole("button", { name: "Слушать" })).toBeTruthy();
  await userEvent.click(screen.getByRole("tab", { name: "Эфир" }));
  expect(
    screen.getByRole("button", { name: /Собеседник.*Вопрос/ }).getAttribute("aria-pressed"),
  ).toBe("true");
});

it("hides the history tab when history is disabled", async () => {
  api.state.mockResolvedValue({
    question: questionFixture(),
    audio: audioFixture(),
    chat_id: "chat",
    chat_title: "",
    can_send: true,
    disabled: false,
    theme: "dark",
    ui_scale: 100,
    show_version: 1,
    dictionary: [],
    pinned: false,
    docked: false,
    window_error: "",
  });
  api.ready.mockResolvedValue(undefined);
  render(<AudioWindow />);
  expect(await screen.findByText("Чат: Новый чат")).toBeTruthy();
  expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
    "Эфир",
    "Встречи",
    "Словарь",
    "Настройки",
  ]);
});

it("shows automatic answer status and can stop listening while an answer generates", async () => {
  const base = {
    question: { ...questionFixture(), model: "gpt-test" },
    audio: { ...audioFixture(), listening: true },
    auto_answers_state: "answering",
    chat_id: "chat",
    chat_title: "Интервью",
    can_send: false,
    disabled: true,
    theme: "dark",
    ui_scale: 100,
    show_version: 1,
    dictionary: [],
    pinned: false,
    docked: false,
    window_error: "",
  };
  api.state.mockResolvedValue(base);
  api.ready.mockResolvedValue(undefined);
  api.execute.mockResolvedValue(undefined);
  render(<AudioWindow />);
  await userEvent.click(await screen.findByRole("button", { name: "Автоответы" }));
  expect(api.execute).toHaveBeenCalledWith({ name: "showAnswers" });
  expect(screen.getByText("Готовлю ответ")).toBeTruthy();
  await userEvent.click(await screen.findByRole("tab", { name: "Настройки" }));
  expect(
    screen.queryByRole("button", { name: /Включить автоответы|Выключить автоответы/ }),
  ).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Включить сборщик" }));
  expect(api.execute.mock.calls.some(([c]) => c.question?.action === "enable")).toBe(true);
  await userEvent.click(screen.getByRole("button", { name: "Остановить" }));
  expect(api.execute).toHaveBeenCalledWith({ name: "stopListening" });
});

it("opens settings and loads models only on a new settings intent", async () => {
  const base = {
    question: questionFixture(),
    audio: audioFixture(),
    auto_answers_state: "setup",
    chat_id: "chat",
    chat_title: "Интервью",
    can_send: false,
    disabled: false,
    theme: "dark",
    ui_scale: 100,
    show_version: 1,
    dictionary: [],
  };
  api.state.mockResolvedValue(base);
  api.ready.mockResolvedValue(undefined);
  api.execute.mockResolvedValue(undefined);
  render(<AudioWindow />);
  const settings = await screen.findByRole("tab", { name: "Настройки" });
  const modelLoads = () => api.execute.mock.calls.filter(([c]) => c.question?.action === "models");
  expect(settings.getAttribute("aria-selected")).toBe("false");
  expect(modelLoads()).toHaveLength(0);

  api.state.mockResolvedValue({ ...base, settings_version: 1 });
  await waitFor(() => expect(settings.getAttribute("aria-selected")).toBe("true"));
  expect(document.activeElement).toBe(settings);
  expect(modelLoads()).toHaveLength(1);

  const dictionary = screen.getByRole("tab", { name: "Словарь" });
  await userEvent.click(dictionary);
  api.state.mockResolvedValue({ ...base, settings_version: 1, auto_answers_state: "paused" });
  expect(await screen.findByText("На паузе")).toBeTruthy();
  expect(dictionary.getAttribute("aria-selected")).toBe("true");
  expect(modelLoads()).toHaveLength(1);
});

it("saves the dictionary from its tab and keeps unsaved text across polling", async () => {
  const base = {
    question: questionFixture(),
    audio: { ...audioFixture(), listening: true },
    chat_id: "chat",
    chat_title: "Интервью",
    can_send: true,
    disabled: false,
    theme: "dark",
    ui_scale: 100,
    show_version: 1,
    pinned: false,
    docked: false,
    window_error: "",
    dictionary: ["NestJS"],
  };
  api.state.mockResolvedValue(base);
  api.ready.mockResolvedValue(undefined);
  api.execute.mockResolvedValue(undefined);
  render(<AudioWindow />);
  await userEvent.click(await screen.findByRole("tab", { name: "Словарь" }));
  expect(screen.getByText(/Qwen3-ASR \(локально\): до 256 по 128 символов/)).toBeTruthy();
  expect(screen.getByText(/изменения применятся после следующего запуска/)).toBeTruthy();
  const field = screen.getByLabelText<HTMLTextAreaElement>("Словарь терминов для распознавания");
  expect(field.value).toBe("NestJS");
  await userEvent.type(field, "{Enter}  JWT  {Enter}{Enter}PostgreSQL");
  // Another tab and several polls keep the unsaved text.
  await userEvent.click(screen.getByRole("tab", { name: "Эфир" }));
  await new Promise((resolve) => setTimeout(resolve, 450));
  await userEvent.click(screen.getByRole("tab", { name: "Словарь" }));
  expect(field.value).toBe("NestJS\n  JWT  \n\nPostgreSQL");
  await userEvent.click(screen.getByRole("button", { name: "Сохранить словарь" }));
  expect(api.execute).toHaveBeenCalledWith({
    name: "setDictionary",
    phrases: ["NestJS", "JWT", "PostgreSQL"],
  });
  await userEvent.type(field, "{Enter}" + "x".repeat(129));
  expect(screen.getByRole("alert").textContent).toMatch(/длиннее 128 символов/);
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Сохранить словарь" }).disabled,
  ).toBe(true);
});
