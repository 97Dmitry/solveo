import type { AudioState } from "../bridge/state";
import { sourceLabel } from "./actions";

// Current window, controller, send, source and history failures stay visible above every tab.
export function AudioAlerts({ audio, window }: { audio: AudioState; window: string }) {
  const sources = audio.sources.filter((source) => source.error);
  const delayed = audio.sources.filter((s) => s.active && s.lag_seconds && !s.error);
  const failed = window || audio.error || audio.send_error || audio.history_error || sources.length;
  if (!failed && !delayed.length) return null;
  return (
    <div
      className="audio-alerts"
      data-delay-only={!failed}
      role="region"
      aria-label="Состояние распознавания"
      tabIndex={0}
    >
      {window && (
        <p className="audio-error" role="alert">
          {window}
        </p>
      )}
      {audio.error && (
        <p className="audio-error" role="alert">
          {audio.error}
        </p>
      )}
      {audio.send_error && (
        <p className="audio-error" role="alert">
          Отправка новых реплик: {audio.send_error}
        </p>
      )}
      {sources.map((source) => (
        <p className="audio-error" role="alert" key={source.track}>
          {sourceLabel[source.track]}: {source.error}
        </p>
      ))}
      {audio.history_error && (
        <p className="audio-error" role="alert">
          История: {audio.history_error}
        </p>
      )}
      {delayed.map((source) => (
        <p key={source.track} className="audio-delay">
          {sourceLabel[source.track]}: распознавание отстаёт на <span>{source.lag_seconds} с</span>
        </p>
      ))}
    </div>
  );
}
