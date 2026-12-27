# Chat archive

- Keep archive attachment metadata as validated slash-separated relative paths; use `os.Root` for access and preserve atomic document replacement.
- A recovered queue may encounter an image written before the JSON commit. Reuse only a byte-identical regular file. Roll back only files created by the current `Save`; never replace or remove a conflicting image.
- `ImagePath` loads the chat and delegates to `AttachmentPath`, which resolves already loaded metadata without re-reading the document. Both return a native resolved path for providers/viewers. Resolve both the archive directory and the image before checking their relative path: Windows short names and directory aliases can change the spelling of the root. Preserve rejection of links escaping the archive.
- Cover path handling with `go test ./internal/history` and the native Windows CI suite. An archive reached through a directory alias must remain usable; external image links must remain rejected.
- Parallel answer blocks are additive fields in v2 user messages, with frozen request_config and independent attempt IDs/statuses. Preserve them during atomic saves; on load mark only requesting blocks interrupted, retaining completed approaches. Do not assume answers are always separate assistant messages. Run parallel_test.go for crash recovery coverage.

- `global_instructions` is additive in v2; missing means empty, never filled from current settings. Validate the 16384 code-point limit on load/save and preserve the snapshot on every write.

- User-turn reply_to_id/reply_to_kind must resolve to an earlier complete answer in the same archive, including individual parallel blocks. Reject forward/missing/unfinished targets and references on assistant messages. Missing fields preserve legacy behavior; run reference_test.go.

- Pins live in `pins.json` (version 1), not in chat documents: pinning never rewrites the archive or `updated_at`. Missing/malformed means empty and is rewritten on the next change; a newer version is never overwritten. `List`/`Search` read pins without the store mutex; writers hold it.
- `Delete` renames `images/<id>` to `trash/<id>.<nonce>` before removing the JSON and renames it back on failure. `Open` restores the images if the chat exists; only a confirmed `os.ErrNotExist` for the JSON permits cleanup. Preserve ambiguous entries, expose `RecoveryError` and retry on reopen. Never reorder this into JSON-first deletion.
- `Search` is a cancellable linear scan (no index) with rune-wise case folding so snippet indexes stay valid. `Export` writes `exports/.tmp-*` then renames; `ExportPath` accepts only plain export names. Missing images are counted and noted, not fatal. Tests: navigation_test.go.
