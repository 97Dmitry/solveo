# Chat documents

- Config opt-in `ParallelAnswers` defaults false, including old archives. `Model`/`Reasoning` belong to the main request; `FastModel`/`FastReasoning` to the independent approach. Empty selections mean provider defaults, not a known fast model.
- A submitted user message freezes `RequestConfig` and `ConfigRevision`. Retry uses that snapshot, even after chat settings change. Legacy messages without it use current config on their first retry.
- Parallel user turns carry exactly two ordered Answers (approach, solution). Each block has an attempt ID, status, model/effort and elapsed CLI milliseconds. Main result controls the turn/attempt status; a complete approach does not complete the turn. Ordinary chats retain separate assistant messages.
- Never share Chat slices, raw provider state or config pointers between controller, workers and snapshots; use Clone at ownership boundaries. Persist UTC via Now.

- `Chat.GlobalInstructions` is the immutable creation-time snapshot supplied by app; missing archive fields mean empty. Keep chat independent of application settings. Retry uses the same snapshot plus the frozen RequestConfig.

- `Message.reply_to_id`/`reply_to_kind` are additive user-turn metadata. Empty kind addresses an ordinary assistant message; approach/solution addresses a completed block on a prior user turn. `ReferencedAnswer`/`ValidReference` resolve only complete, nonempty answers. Retry preserves the original reference.

- Interview preparation is stored as optional Position/Stack/InterviewFormat/Experience strings on Config alongside free Context/Instructions. Old archives decode empty fields; profiles and per-turn RequestConfig copy the same value. Never generate sample experience or inject profile identity into chat state. `ValidateConfig` owns text limits/UTF-8/NUL, detail and reasoning-token validation.

- Config.DialogueType is frozen with the turn and copied by profiles. New chats use general; the empty archive value retains the legacy prompt. Chat.ContextFiles stores bounded extracted text independent of Config, source paths and queued images, and becomes immutable once the first message is archived.

- `Message.from_transcript` marks direct transcript submissions, defaults false in legacy archives, and survives clone/archive/retry. It does not alter message text or mark mixed composer drafts.

- Message.Question is an optional accepted question-card snapshot (ID/version/text/source copies/previous user-question ID), additive in archive v2. PreviousQuestionID links user questions and is distinct from ReplyToID, which targets an assistant answer. Retries retain the snapshot; no pending analysis/card is restored or sent from it.

- Question.origin is additive: automatic/manual. Missing origin in old archives is unknown, not inferred from FromTranscript; do not enrich legacy or manual questions with old conditions. Clone/archive/retry must preserve new origins so automatic question evidence reaches both answer paths.
- AutoSourceChatID links an auto-answer session to the main chat that supplies its preset. AnswerRevisions is an optional map keyed by the user message ID. Values carry a staged question, attempt and optional request configuration for retry. The surrounding Messages retain the committed versions until success; successful commit removes the staged record. Decode an in-flight revision as interrupted on a cold load and require an explicit retry.
