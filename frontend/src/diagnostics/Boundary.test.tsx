// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { RenderBoundary } from "./Boundary";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("announces recovery after the first render fails and retries without reloading", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const report = vi.fn();
  const ready = vi.fn(async () => {
    expect(screen.getByRole("heading", { name: "Ошибка интерфейса" })).toBeTruthy();
  });
  const exit = vi.fn(async () => {
    throw new Error("exit refused");
  });
  let fail = true;
  function Chat() {
    if (fail) throw new Error("render failed before connect");
    return <main>Чат открыт</main>;
  }
  render(
    <RenderBoundary report={report} ready={ready} exit={exit}>
      <Chat />
    </RenderBoundary>,
  );
  await waitFor(() => expect(ready).toHaveBeenCalledOnce());
  expect(report).toHaveBeenCalledWith("render", expect.any(Error), expect.any(String));
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Выйти" }));
  expect(exit).toHaveBeenCalledOnce();
  expect(await screen.findByText(/Не удалось выйти/)).toBeTruthy();
  fail = false;
  await user.click(screen.getByRole("button", { name: "Попробовать снова" }));
  expect(screen.getByText("Чат открыт")).toBeTruthy();
});

it("allows a detached window to finish native preparation after the fallback mounts", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const ready = vi.fn(async () => {}).mockRejectedValueOnce(new Error("not ready"));
  function Broken(): never {
    throw new Error("render");
  }
  render(
    <RenderBoundary report={vi.fn()} ready={ready}>
      <Broken />
    </RenderBoundary>,
  );
  await waitFor(() => expect(ready).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole("button", { name: "Выйти" })).toBeNull();
  expect(screen.getByRole("button", { name: "Перезагрузить окно" })).toBeTruthy();
});
