import { useMemo, useState } from "react";
import { Camera, Check, ChevronDown, Code2, Layers, Paperclip } from "lucide-react";
import type { HotkeyAction, Snapshot } from "../bridge/state";
import { actions } from "../bridge/wails";
import { lastAnswerText, latestCode } from "../chat/code";
import { Button, IconButton } from "../ui/Button";
import { Menu } from "../ui/Menu";

export function CaptureToolbar({
  snapshot,
  busy,
  onQueue,
  onCopy,
}: {
  snapshot: Snapshot;
  busy: boolean;
  onQueue: () => void;
  onCopy: (text: string) => Promise<boolean>;
}) {
  const { queue, messages, controls, settings, hotkey_errors } = snapshot;
  const count = queue.length;
  const disabled = busy || !controls.can_capture;
  const code = useMemo(() => latestCode(lastAnswerText(messages)), [messages]);
  const [copied, setCopied] = useState("");
  const title = (action: HotkeyAction, hint: string) => {
    if (count >= 20) return "Очередь заполнена. Отправьте вопрос или уберите вложение";
    const key = !hotkey_errors[action] && settings.hotkeys[action];
    return key ? `${hint} (${key})` : hint;
  };
  const quick = "Отправить только новый снимок. Текст и вложения останутся в черновике";
  return (
    <div className="capture-toolbar">
      <div className="capture-group">
        <Button
          className="capture-button"
          title={title("quick-region", quick)}
          disabled={disabled}
          onClick={() => void actions.capture("quick-region")}
        >
          <Camera size={16} />
          Снимок и ответ
        </Button>
        <Menu
          label="Варианты снимка"
          className="capture-options"
          disabled={disabled}
          side="top"
          items={[
            {
              label: "Весь экран и ответ",
              title: title("quick-full", quick),
              onSelect: () => void actions.capture("quick-full"),
            },
          ]}
        >
          <ChevronDown size={15} />
        </Menu>
      </div>
      <Button
        className="queue-add"
        disabled={disabled}
        aria-label="Добавить снимок"
        title={title("queue-region", "Добавить снимок области к вопросу без отправки")}
        onClick={() => void actions.capture("queue-region")}
      >
        <Layers size={16} />
        <span>
          Добавить<span className="queue-noun"> снимок</span>
        </span>
      </Button>
      {count > 0 && (
        <Button
          className="queue-count"
          aria-label={`Вложения к вопросу: ${count} из 20`}
          title="Открыть вложения, изменить порядок или удалить"
          onClick={onQueue}
        >
          <Paperclip size={14} />
          {count}
          <span> из 20</span>
        </Button>
      )}
      {code && (
        <IconButton
          className="copy-code"
          label={copied === code ? "Код скопирован" : "Скопировать последний код"}
          onClick={async () => {
            if (await onCopy(code)) setCopied(code);
          }}
          onBlur={() => setCopied("")}
        >
          {copied === code ? <Check size={17} /> : <Code2 size={17} />}
        </IconButton>
      )}
    </div>
  );
}
