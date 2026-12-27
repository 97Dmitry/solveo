// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { AppSettings } from "./AppSettings";
import { snapshotFixture } from "../bridge/test-fixture";
afterEach(cleanup);
const hotkeyBridge = {
  loadDefaults: vi.fn(async () => snapshotFixture().settings.hotkeys),
  suspend: vi.fn(async () => undefined),
};
const connection = () => ({
  loadAccount: vi.fn(async () => ({ signed_in: false, kind: "" })),
  onLogin: vi.fn(),
  onCancelLogin: vi.fn(),
  onCancelCheck: vi.fn(),
  onOpenLink: vi.fn(),
});
function options() {
  return {
    snapshot: snapshotFixture(),
    hotkeyActions: hotkeyBridge,
    connection: connection(),
    onSettings: vi.fn(),
    onCheck: vi.fn(),
    onLog: vi.fn(),
    diagnostics: { onOpenLogs: vi.fn(), onArchive: vi.fn() },
    onRetrySave: vi.fn(),
    onDiscard: vi.fn(),
    onExit: vi.fn(),
  };
}
it("changes interface scale independently of text size and restores the saved value", async () => {
  const snapshot = snapshotFixture();
  snapshot.settings.ui_scale = 125;
  const save = vi.fn();
  render(
    <AppSettings
      snapshot={snapshot}
      hotkeyActions={hotkeyBridge}
      connection={connection()}
      onSettings={save}
      onCheck={vi.fn()}
      onLog={vi.fn()}
      diagnostics={{ onOpenLogs: vi.fn(), onArchive: vi.fn() }}
      onRetrySave={vi.fn()}
      onDiscard={vi.fn()}
      onExit={vi.fn()}
    />,
  );
  expect(screen.getByLabelText<HTMLSelectElement>("Масштаб интерфейса").value).toBe("125");
  await userEvent.selectOptions(screen.getByLabelText("Масштаб интерфейса"), "150");
  expect(save).toHaveBeenCalledWith({ ...snapshot.settings, ui_scale: 150 });
});

it("shows the device-code login from Go state and refreshes the account", async () => {
  const snapshot = snapshotFixture();
  const actions = connection();
  const view = (s: typeof snapshot) => (
    <AppSettings
      snapshot={s}
      hotkeyActions={hotkeyBridge}
      connection={actions}
      onSettings={vi.fn()}
      onCheck={vi.fn()}
      onLog={vi.fn()}
      diagnostics={{ onOpenLogs: vi.fn(), onArchive: vi.fn() }}
      onRetrySave={vi.fn()}
      onDiscard={vi.fn()}
      onExit={vi.fn()}
    />
  );
  const { rerender } = render(view(snapshot));
  expect(screen.queryByRole("checkbox", { name: /потоковый/ })).toBeNull();
  expect(actions.loadAccount).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("tab", { name: "Подключение" }));
  await userEvent.click(await screen.findByRole("button", { name: "Войти в Codex" }));
  expect(actions.onLogin).toHaveBeenCalled();
  rerender(
    view({
      ...snapshot,
      login: {
        id: "l",
        url: "https://auth.example.test/device",
        code: "ABCD-1234",
        state: "pending",
        error: "",
      },
    }),
  );
  expect(screen.getByText("ABCD-1234")).toBeTruthy();
  await userEvent.click(screen.getByText("Открыть страницу входа"));
  expect(actions.onOpenLink).toHaveBeenCalledWith("https://auth.example.test/device");
  actions.loadAccount.mockResolvedValue({ signed_in: true, kind: "chatgpt" });
  rerender(view({ ...snapshot, login: { id: "l", url: "", code: "", state: "done", error: "" } }));
  expect(await screen.findByText("Вход выполнен (chatgpt)")).toBeTruthy();
  expect(screen.queryByText("Войти в Codex")).toBeNull();
});

it("allows retrying account discovery and exposes the connection check in the current panel", async () => {
  const props = options();
  props.connection.loadAccount.mockRejectedValueOnce(new Error("Нет данных о входе"));
  const { rerender } = render(<AppSettings {...props} initialTab="connection" />);
  expect(await screen.findByText("Нет данных о входе")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Проверить вход ещё раз" }));
  expect(await screen.findByText("Вход не выполнен")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Проверить соединение" }));
  expect(props.onCheck).toHaveBeenCalledOnce();
  const check = {
    ...props.snapshot,
    operation: { kind: "check", id: "abc", phase: "requesting", message: "Проверяю соединение" },
    controls: { ...props.snapshot.controls, can_cancel: true, can_submit: false },
  } satisfies typeof props.snapshot;
  rerender(<AppSettings {...props} snapshot={check} />);
  expect(screen.getByText("Проверяю соединение")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Отменить проверку" }));
  expect(props.connection.onCancelCheck).toHaveBeenCalledWith("abc");
  const operation = { ...props.snapshot.operation, kind: "check" };
  rerender(
    <AppSettings
      {...props}
      snapshot={{
        ...props.snapshot,
        operation: { ...operation, error: "Нет сети" },
        error: "Другая ошибка",
      }}
    />,
  );
  expect(screen.getByText("Нет сети")).toBeTruthy();
  rerender(
    <AppSettings
      {...props}
      snapshot={{
        ...props.snapshot,
        operation: { ...operation, message: "Соединение работает" },
        error: "Другая ошибка",
      }}
    />,
  );
  expect(screen.getByText(/Соединение работает/)).toBeTruthy();
});

it("commits only changed slider values and stays in sync with Go after a failed save", async () => {
  const props = options();
  const { rerender } = render(<AppSettings {...props} />);
  const slider = screen.getByRole<HTMLInputElement>("slider");
  fireEvent.keyUp(slider, { key: "Tab" });
  fireEvent.pointerUp(slider);
  expect(props.onSettings).not.toHaveBeenCalled();
  fireEvent.change(slider, { target: { value: "29" } });
  fireEvent.pointerUp(slider);
  fireEvent.blur(slider);
  expect(props.onSettings).toHaveBeenCalledExactlyOnceWith({
    ...props.snapshot.settings,
    font_size: 29,
  });
  rerender(<AppSettings {...props} busy />);
  expect(screen.getByLabelText("Масштаб интерфейса")).toHaveProperty("disabled", true);
  rerender(<AppSettings {...props} />);
  expect(slider.value).toBe(String(props.snapshot.settings.font_size));
  await userEvent.click(screen.getByRole("tab", { name: "Ответы" }));
  await userEvent.type(screen.getByLabelText("Общие инструкции"), "Без примеров");
  rerender(<AppSettings {...props} busy />);
  expect(screen.getByText("Сохранить общие инструкции")).toHaveProperty("disabled", true);
  rerender(<AppSettings {...props} />);
  expect(screen.getByLabelText("Общие инструкции")).toHaveProperty("value", "Без примеров");
});

it("confirms discarding only the same pending result, with cancel focused by default", async () => {
  const props = options();
  props.snapshot.controls.can_discard = true;
  props.snapshot.operation = { kind: "submit", id: "a", phase: "save-pending", message: "" };
  const { rerender } = render(<AppSettings {...props} />);
  const start = () => screen.getByRole("button", { name: /Новый чат/ });
  await userEvent.click(start());
  expect(props.onDiscard).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Отмена" }));
  await userEvent.keyboard("{Escape}");
  expect(document.activeElement).toBe(start());
  await userEvent.click(start());
  const changed = { ...props.snapshot, operation: { ...props.snapshot.operation, id: "b" } };
  rerender(<AppSettings {...props} snapshot={changed} />);
  expect(screen.queryByRole("button", { name: "Отбросить ответ" })).toBeNull();
  rerender(<AppSettings {...props} snapshot={changed} busy />);
  expect(start()).toHaveProperty("disabled", true);
  expect(screen.getByRole("button", { name: "Повторить сохранение" })).toHaveProperty(
    "disabled",
    true,
  );
  rerender(<AppSettings {...props} snapshot={changed} />);
  await userEvent.click(start());
  await userEvent.click(screen.getByRole("button", { name: "Отбросить ответ" }));
  expect(props.onDiscard).toHaveBeenCalledOnce();
});

it("saves global instructions explicitly without checking the model connection", async () => {
  const snapshot = snapshotFixture();
  const save = vi.fn();
  const check = vi.fn();
  render(
    <AppSettings
      snapshot={snapshot}
      hotkeyActions={hotkeyBridge}
      connection={connection()}
      onSettings={save}
      onCheck={check}
      onLog={vi.fn()}
      diagnostics={{ onOpenLogs: vi.fn(), onArchive: vi.fn() }}
      onRetrySave={vi.fn()}
      onDiscard={vi.fn()}
      onExit={vi.fn()}
    />,
  );
  await userEvent.click(screen.getByRole("tab", { name: "Ответы" }));
  expect(screen.getByText(/^Применяется к новым чатам/)).toBeTruthy();
  await userEvent.type(screen.getByLabelText("Общие инструкции"), "Отвечай кратко");
  expect(save).not.toHaveBeenCalled();
  await userEvent.click(screen.getByText("Сохранить общие инструкции"));
  expect(save).toHaveBeenCalledWith({
    ...snapshot.settings,
    global_instructions: "Отвечай кратко",
  });
  expect(check).not.toHaveBeenCalled();
});

it("keeps newer edits while a settings save completes", async () => {
  const snapshot = snapshotFixture();
  const actions = connection();
  const save = vi.fn();
  const view = (s: typeof snapshot) => (
    <AppSettings
      snapshot={s}
      hotkeyActions={hotkeyBridge}
      connection={actions}
      onSettings={save}
      onCheck={vi.fn()}
      onLog={vi.fn()}
      diagnostics={{ onOpenLogs: vi.fn(), onArchive: vi.fn() }}
      onRetrySave={vi.fn()}
      onDiscard={vi.fn()}
      onExit={vi.fn()}
    />
  );
  const { rerender } = render(view(snapshot));
  await userEvent.click(screen.getByRole("tab", { name: "Ответы" }));
  await userEvent.type(screen.getByLabelText("Общие инструкции"), "A");
  await userEvent.click(screen.getByText("Сохранить общие инструкции"));
  await userEvent.type(screen.getByLabelText("Общие инструкции"), "B");
  rerender(view({ ...snapshot, settings: { ...snapshot.settings, global_instructions: "A" } }));
  expect(screen.getByLabelText<HTMLTextAreaElement>("Общие инструкции").value).toBe("AB");
  // Unsaved text survives switching to another settings tab and back.
  await userEvent.click(screen.getByRole("tab", { name: "Клавиши" }));
  await userEvent.click(screen.getByRole("tab", { name: "Ответы" }));
  expect(screen.getByLabelText<HTMLTextAreaElement>("Общие инструкции").value).toBe("AB");
});

it("shows save recovery above the tabs and keeps exit in general settings", async () => {
  const snapshot = snapshotFixture();
  snapshot.controls.can_discard = true;
  snapshot.operation.phase = "save-pending";
  const retry = vi.fn();
  const exit = vi.fn();
  render(
    <AppSettings
      snapshot={snapshot}
      hotkeyActions={hotkeyBridge}
      connection={connection()}
      onSettings={vi.fn()}
      onCheck={vi.fn()}
      onLog={vi.fn()}
      diagnostics={{ onOpenLogs: vi.fn(), onArchive: vi.fn() }}
      onRetrySave={retry}
      onDiscard={vi.fn()}
      onExit={exit}
    />,
  );
  const recovery = screen.getByRole("alert");
  expect(
    recovery.compareDocumentPosition(screen.getByRole("tablist")) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Повторить сохранение" }));
  expect(retry).toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Выйти из Solveo" }));
  expect(exit).toHaveBeenCalled();
  await userEvent.click(screen.getByRole("tab", { name: "Подключение" }));
  expect(screen.queryByRole("button", { name: "Выйти из Solveo" })).toBeNull();
  expect(screen.getByRole("alert")).toBe(recovery);
});

it("toggles content logging and opens logs or builds an archive", async () => {
  const snapshot = snapshotFixture();
  const save = vi.fn();
  const diagnostics = { onOpenLogs: vi.fn(), onArchive: vi.fn() };
  const view = (s: typeof snapshot) => (
    <AppSettings
      snapshot={s}
      hotkeyActions={hotkeyBridge}
      connection={connection()}
      onSettings={save}
      onCheck={vi.fn()}
      onLog={vi.fn()}
      diagnostics={diagnostics}
      onRetrySave={vi.fn()}
      onDiscard={vi.fn()}
      onExit={vi.fn()}
    />
  );
  const { rerender } = render(view(snapshot));
  await userEvent.click(screen.getByRole("tab", { name: "Подключение" }));
  await userEvent.click(
    screen.getByRole("checkbox", { name: "Записывать тексты вопросов, ответов и расшифровок" }),
  );
  expect(save).toHaveBeenCalledWith({
    ...snapshot.settings,
    diagnostics: { include_content: true },
  });
  await userEvent.click(screen.getByRole("button", { name: "Открыть папку журналов" }));
  await userEvent.click(screen.getByRole("button", { name: "Собрать архив диагностики" }));
  expect(diagnostics.onOpenLogs).toHaveBeenCalledOnce();
  expect(diagnostics.onArchive).toHaveBeenCalledOnce();

  rerender(view({ ...snapshot, diagnostics: { available: false, crash_notice: false } }));
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Собрать архив диагностики" }).disabled,
  ).toBe(true);
  expect(screen.getByText(/записи не сохраняются/)).toBeTruthy();
});
