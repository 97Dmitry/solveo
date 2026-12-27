# Settings forms

- Preconfiguration is a local, explicit save. Never call Generate/Submit when loading or saving this form.
- Load model metadata through the injected `loadModels` bridge function. Keep the returned effort order and only offer efforts for the selected model; changing models resets the effort to its default. Empty strings mean provider defaults.
- Preserve saved values and context when discovery fails; show the failure and allow retry. Reject obsolete selections after successful discovery. Ignore async results after unmount.
- Language selectors preserve existing custom values from older chats. Do not silently replace saved configuration on opening the form.
- Font sizes are actual CSS pixels. Backend settings migrate the old range once; do not add frontend offsets. The slider commits on pointer/key release or blur.
- Validate with `vp test run src/settings/ChatSettings.test.tsx` and the frontend checks described in the parent guide.

- AppSettings is Radix Tabs «Общие / Ответы / Подключение / Клавиши»; all panels are `forceMount` + `hidden` so unsaved instructions and shortcut drafts survive tab switches. Save recovery (`can_discard`) renders above the tabs; confirmation is scoped to the current pending operation, with Cancel focused. Exit lives in «Общие». The recognition dictionary is edited only in the speech window.
- Interface scale is independent of text size and persisted by Go as ui_scale. Apply it to the document so layout and modal dialogs scale together; keep compact-window settings reachable across 80..150%. Do not use browser storage for settings.
- Parallel answers are explicitly opt-in and cost two requests. Main and fast model/effort selectors use the same discovered catalog independently; changing either model resets only its effort. Validate fast selections only while enabled; preserve them when disabling the mode.
- Mount Account only on «Подключение»: read `loadAccount` on entry, login changes and explicit retries. The device-code prompt comes from Go's `Snapshot.login`, links open through `onOpenLink`. Only `operation.kind === "check"` reports a connection check, including its idle result (`operation.message` or `operation.error`, independent of the global error); cancel with its ID.

- Global instructions have an explicit save button and “Применяется к новым чатам” help text. They affect no existing chat, including empty chats. Preserve unsaved text across unrelated settings snapshots; validate with globalInstructionsSchema before sending.

- ProfileControls manages a separate library via injected actions; save/update take current form fields without SaveChatConfig, while NewChatFromProfile takes the saved ID/revision. Selecting a profile immediately fills the form; no separate load action. Track field edits against the last loaded baseline, so switching unchanged profiles needs no confirmation. Cancelled replacement preserves the previous selection/name/revision and text. Profile selection never changes the chat title; navigation separately protects an edited title. Confirm dirty-field replacement and deletion inline; keep unsaved text after storage/catalog errors and ignore completion after unmount. Library operations require can_switch (also available in legacy read-only chats); applying form settings still requires can_edit_config. Never add sample experience or persist the library in browser storage.

- HotkeySettings records physical keys (`KeyboardEvent.code`) so shortcuts are layout-independent; it pauses global hotkeys for the whole recording (one suspend/resume pair) and resumes on blur/unmount. Local duplicate detection mirrors Go; Go remains authoritative for conflicts with other applications (`hotkey_errors`). Defaults come from Go `DefaultHotkeys`, labels match `internal/hotkeys`.

- ChatSettings uses one guard for form submission and the Save button. Cancel/Save sit in a sticky `.form-footer`. Hide the empty profile picker but keep profile management accessible; confirmations and status stay outside the disclosure.
- Context files are draft form changes until SaveChatConfig. Read supported documents locally, bound extraction before passing text to Go, and cancel pending parsing on form unmount. Only existing file metadata enters the snapshot. Profiles do not read or store these files. Hide interview and programming fields when irrelevant while retaining their values in the form.
- Hotkey labels/descriptions live in `hotkeyLabels.ts`, shared by HotkeySettings and the help panel. AppSettings takes `initialTab` (help opens «Клавиши»); it is read once on mount.

- «Подключение» also holds «Диагностика»: the content-logging switch saves `settings.diagnostics.include_content` through onSettings; «Открыть папку журналов»/«Собрать архив диагностики» are injected actions, disabled when `snapshot.diagnostics.available` is false.
