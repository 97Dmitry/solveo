import { useState } from "react";
import { ChevronRight, CircleAlert, X } from "lucide-react";
import { actions } from "../bridge/wails";
import { Button, IconButton } from "../ui/Button";
import { Drawer } from "../ui/Drawer";

const crashMessage = "Прошлый запуск Solveo завершился аварийно. Трасса сбоя сохранена в журнале.";

export function Notifications({
  error,
  workError,
  crash,
  notice,
  dismissNotice,
  onRecover,
}: {
  error: string;
  workError: string;
  crash: boolean;
  notice: string;
  dismissNotice: () => void;
  onRecover?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const messages = [error, workError, crash && crashMessage, notice].filter(Boolean);
  return (
    <>
      <div role="alert">
        <Button className="error-summary" aria-haspopup="dialog" onClick={() => setExpanded(true)}>
          <CircleAlert size={16} />
          <span>{messages[0]}</span>
          {messages.length > 1 ? `Все (${messages.length})` : "Подробнее"}
          <ChevronRight size={14} />
        </Button>
      </div>
      {expanded && (
        <Drawer title="Уведомления" onClose={() => setExpanded(false)}>
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          {onRecover && (
            <Button
              className="primary recovery-link"
              onClick={() => {
                setExpanded(false);
                onRecover();
              }}
            >
              Восстановление
            </Button>
          )}
          {workError && <div className="error-banner">{workError}</div>}
          {crash && (
            <div className="error-banner">
              <span>{crashMessage}</span>
              <Button onClick={() => void actions.diagnosticsArchive()}>Собрать архив</Button>
              <IconButton
                label="Скрыть уведомление о сбое"
                onClick={() => void actions.dismissCrashNotice()}
              >
                <X size={14} />
              </IconButton>
            </div>
          )}
          {notice && (
            <div className="error-banner">
              <span>{notice}</span>
              <IconButton label="Скрыть уведомление" onClick={dismissNotice}>
                <X size={14} />
              </IconButton>
            </div>
          )}
        </Drawer>
      )}
    </>
  );
}
