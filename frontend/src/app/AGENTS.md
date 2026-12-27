# Main screen composition

- App wires validated snapshots and SolveoClient actions; business decisions stay in Go. Bind async file imports to the chat ID from the triggering render, never a later active chat.
- Queue/history/gallery mutations require idle submit eligibility, no pending client action and capacity for additions. Historical reuse never copies the old question or replaces current text/reference. Snapshot order drives thumbnails and numbering.
- Keep the next draft editable during Submit acknowledgement and generation; other client actions may lock it while they serialize. Run conversation.test.tsx after changing these guards or action wiring.

- Callbacks passed to ChatView must stay referentially stable (useCallback keyed by the active chat) or typing re-renders the whole conversation. Ctrl+F (by `e.code`) opens conversation search unless a modal dialog is open.
- Use the `main` and `drawer` size containers for compact layouts: at 150% scale the minimum main window is about 347×267 CSS pixels. The queue button must still open the ordered attachments when the thumbnail strip is hidden or capture capacity is exhausted. Quick capture sends only the new image; adding to the queue never submits.
- The «?» header button opens the help Drawer (`src/help/HelpPanel.tsx`): every global hotkey from the snapshot with its binding/«не назначено» and registration error, window keys and FAQ. It is read-only; «Изменить сочетания» opens settings on the hotkeys tab. Keep FAQ text in sync with actual behavior when shortcuts or transcript sending change.
