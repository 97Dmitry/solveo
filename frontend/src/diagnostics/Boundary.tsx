import { useEffect, useState, type ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { Button } from "../ui/Button";
import type { Reporter } from "./report";

type Recovery = {
  ready: () => Promise<void>;
  exit?: (() => Promise<void>) | undefined;
};

export function RecoveryScreen({
  title,
  message,
  retry,
  ready,
  exit,
}: Partial<Recovery> & { title: string; message: string; retry?: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [exitFailed, setExitFailed] = useState(false);
  useEffect(() => {
    if (!ready) return;
    // The failed subtree may never have subscribed to the bridge. Detached
    // windows can still be completing native preparation on the first attempt.
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const announce = async (retries: number) => {
      try {
        await ready();
      } catch {
        if (active && retries > 0) timer = setTimeout(() => void announce(retries - 1), 250);
      }
    };
    void announce(8);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ready]);
  const leave = async () => {
    if (!exit || leaving) return;
    setLeaving(true);
    setExitFailed(false);
    try {
      await exit();
    } catch {
      setExitFailed(true);
      setLeaving(false);
    }
  };
  return (
    <main className="boot-state">
      <h1>{title}</h1>
      <p role="alert">{message}</p>
      <div className="button-row">
        {retry && (
          <Button className="primary" onClick={() => retry()}>
            Попробовать снова
          </Button>
        )}
        <Button className={retry ? "" : "primary"} onClick={() => window.location.reload()}>
          {retry ? "Перезагрузить окно" : "Повторить подключение"}
        </Button>
        {exit && (
          <Button disabled={leaving} onClick={() => void leave()}>
            Выйти
          </Button>
        )}
      </div>
      {exitFailed && (
        <p role="alert">Не удалось выйти. Восстановите окно и проверьте, сохранился ли ответ.</p>
      )}
    </main>
  );
}

// RenderBoundary reports React render failures and offers recovery instead of a blank window.
export function RenderBoundary({
  report,
  children,
  ready,
  exit,
}: Recovery & { report: Reporter; children: ReactNode }) {
  return (
    <ErrorBoundary
      fallbackRender={({ resetErrorBoundary }) => (
        <RecoveryScreen
          title="Ошибка интерфейса"
          message="Не удалось отобразить окно. Повторите попытку или перезагрузите его."
          retry={resetErrorBoundary}
          ready={ready}
          exit={exit}
        />
      )}
      onError={(error, info) => report("render", error, info.componentStack ?? "")}
    >
      {children}
    </ErrorBoundary>
  );
}
