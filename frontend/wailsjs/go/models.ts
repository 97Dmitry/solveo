export namespace app {
	
	export class AttachmentView {
	    id: string;
	    label: string;
	    url: string;
	
	    static createFrom(source: any = {}) {
	        return new AttachmentView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.label = source["label"];
	        this.url = source["url"];
	    }
	}
	export class AudioHistoryFailure {
	    at: string;
	    track: string;
	    message: string;
	
	    static createFrom(source: any = {}) {
	        return new AudioHistoryFailure(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.at = source["at"];
	        this.track = source["track"];
	        this.message = source["message"];
	    }
	}
	export class AudioHistorySubmission {
	    at: string;
	    chat_id: string;
	    operation_id: string;
	    segment_ids: string[];
	
	    static createFrom(source: any = {}) {
	        return new AudioHistorySubmission(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.at = source["at"];
	        this.chat_id = source["chat_id"];
	        this.operation_id = source["operation_id"];
	        this.segment_ids = source["segment_ids"];
	    }
	}
	export class TranscriptSegment {
	    gap?: questionbuilder.Gap;
	    provider_label?: string;
	    id: string;
	    track: string;
	    started_at: string;
	    text: string;
	    final: boolean;
	    incomplete?: boolean;
	    sent?: boolean;
	
	    static createFrom(source: any = {}) {
	        return new TranscriptSegment(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.gap = this.convertValues(source["gap"], questionbuilder.Gap);
	        this.provider_label = source["provider_label"];
	        this.id = source["id"];
	        this.track = source["track"];
	        this.started_at = source["started_at"];
	        this.text = source["text"];
	        this.final = source["final"];
	        this.incomplete = source["incomplete"];
	        this.sent = source["sent"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class AudioHistoryView {
	    notice?: string;
	    chat_id: string;
	    id: string;
	    provider_id: string;
	    provider_label: string;
	    started_at: string;
	    ended_at: string;
	    dictionary: string[];
	    sources: audiohistory.Source[];
	    segments: TranscriptSegment[];
	    errors: AudioHistoryFailure[];
	    submissions: AudioHistorySubmission[];
	
	    static createFrom(source: any = {}) {
	        return new AudioHistoryView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.notice = source["notice"];
	        this.chat_id = source["chat_id"];
	        this.id = source["id"];
	        this.provider_id = source["provider_id"];
	        this.provider_label = source["provider_label"];
	        this.started_at = source["started_at"];
	        this.ended_at = source["ended_at"];
	        this.dictionary = source["dictionary"];
	        this.sources = this.convertValues(source["sources"], audiohistory.Source);
	        this.segments = this.convertValues(source["segments"], TranscriptSegment);
	        this.errors = this.convertValues(source["errors"], AudioHistoryFailure);
	        this.submissions = this.convertValues(source["submissions"], AudioHistorySubmission);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class AudioProviderOption {
	    id: string;
	    label: string;
	    local: boolean;
	
	    static createFrom(source: any = {}) {
	        return new AudioProviderOption(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.label = source["label"];
	        this.local = source["local"];
	    }
	}
	export class AudioSourceView {
	    track: string;
	    device: string;
	    active: boolean;
	    error: string;
	    lag_seconds?: number;
	
	    static createFrom(source: any = {}) {
	        return new AudioSourceView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.track = source["track"];
	        this.device = source["device"];
	        this.active = source["active"];
	        this.error = source["error"];
	        this.lag_seconds = source["lag_seconds"];
	    }
	}
	export class AudioView {
	    history_enabled: boolean;
	    history_error: string;
	    available: boolean;
	    provider: stt.Description;
	    providers: AudioProviderOption[];
	    revision: number;
	    checks: stt.Check[];
	    busy: string;
	    progress: string;
	    model: string;
	    listening: boolean;
	    sources: AudioSourceView[];
	    segments: TranscriptSegment[];
	    error: string;
	    key_configured: boolean;
	    sending_unsent: boolean;
	    send_error: string;
	
	    static createFrom(source: any = {}) {
	        return new AudioView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.history_enabled = source["history_enabled"];
	        this.history_error = source["history_error"];
	        this.available = source["available"];
	        this.provider = this.convertValues(source["provider"], stt.Description);
	        this.providers = this.convertValues(source["providers"], AudioProviderOption);
	        this.revision = source["revision"];
	        this.checks = this.convertValues(source["checks"], stt.Check);
	        this.busy = source["busy"];
	        this.progress = source["progress"];
	        this.model = source["model"];
	        this.listening = source["listening"];
	        this.sources = this.convertValues(source["sources"], AudioSourceView);
	        this.segments = this.convertValues(source["segments"], TranscriptSegment);
	        this.error = source["error"];
	        this.key_configured = source["key_configured"];
	        this.sending_unsent = source["sending_unsent"];
	        this.send_error = source["send_error"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class AutoAnswerDetail {
	    session_id: string;
	    id: string;
	    question: string;
	    text: string;
	    error: string;
	    status: string;
	    revision: string;
	    saved_answer: boolean;
	
	    static createFrom(source: any = {}) {
	        return new AutoAnswerDetail(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.id = source["id"];
	        this.question = source["question"];
	        this.text = source["text"];
	        this.error = source["error"];
	        this.status = source["status"];
	        this.revision = source["revision"];
	        this.saved_answer = source["saved_answer"];
	    }
	}
	export class AutoAnswerItem {
	    id: string;
	    question: string;
	    status: string;
	    revised: boolean;
	    revision: string;
	    revision_attempt: boolean;
	
	    static createFrom(source: any = {}) {
	        return new AutoAnswerItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.question = source["question"];
	        this.status = source["status"];
	        this.revised = source["revised"];
	        this.revision = source["revision"];
	        this.revision_attempt = source["revision_attempt"];
	    }
	}
	export class AutoAnswerSession {
	    id: string;
	    title: string;
	
	    static createFrom(source: any = {}) {
	        return new AutoAnswerSession(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	    }
	}
	export class AutoAnswersView {
	    session_id: string;
	    running: boolean;
	    state: string;
	    setup_hint?: string;
	    available: boolean;
	    busy: boolean;
	    error: string;
	    items: AutoAnswerItem[];
	    sessions: AutoAnswerSession[];
	
	    static createFrom(source: any = {}) {
	        return new AutoAnswersView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.running = source["running"];
	        this.state = source["state"];
	        this.setup_hint = source["setup_hint"];
	        this.available = source["available"];
	        this.busy = source["busy"];
	        this.error = source["error"];
	        this.items = this.convertValues(source["items"], AutoAnswerItem);
	        this.sessions = this.convertValues(source["sessions"], AutoAnswerSession);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ConfigInput {
	    add_context_files?: chat.ContextFile[];
	    remove_context_files?: string[];
	    chat_id: string;
	    title: string;
	    config: chat.Config;
	    expected_revision: number;
	
	    static createFrom(source: any = {}) {
	        return new ConfigInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.add_context_files = this.convertValues(source["add_context_files"], chat.ContextFile);
	        this.remove_context_files = source["remove_context_files"];
	        this.chat_id = source["chat_id"];
	        this.title = source["title"];
	        this.config = this.convertValues(source["config"], chat.Config);
	        this.expected_revision = source["expected_revision"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ContextFileView {
	    name: string;
	    bytes: number;
	
	    static createFrom(source: any = {}) {
	        return new ContextFileView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.bytes = source["bytes"];
	    }
	}
	export class Controls {
	    can_submit: boolean;
	    can_capture: boolean;
	    can_edit_config: boolean;
	    can_cancel: boolean;
	    can_switch: boolean;
	    can_retry: boolean;
	    can_discard: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Controls(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.can_submit = source["can_submit"];
	        this.can_capture = source["can_capture"];
	        this.can_edit_config = source["can_edit_config"];
	        this.can_cancel = source["can_cancel"];
	        this.can_switch = source["can_switch"];
	        this.can_retry = source["can_retry"];
	        this.can_discard = source["can_discard"];
	    }
	}
	export class DeleteFailure {
	    id: string;
	    title: string;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new DeleteFailure(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.error = source["error"];
	    }
	}
	export class DeleteResult {
	    deleted: string[];
	    failed: DeleteFailure[];
	
	    static createFrom(source: any = {}) {
	        return new DeleteResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.deleted = source["deleted"];
	        this.failed = this.convertValues(source["failed"], DeleteFailure);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class DiagnosticsView {
	    available: boolean;
	    crash_notice: boolean;
	
	    static createFrom(source: any = {}) {
	        return new DiagnosticsView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.available = source["available"];
	        this.crash_notice = source["crash_notice"];
	    }
	}
	export class Draft {
	    reply_to_id?: string;
	    reply_to_kind?: string;
	    text: string;
	    revision: number;
	
	    static createFrom(source: any = {}) {
	        return new Draft(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.reply_to_id = source["reply_to_id"];
	        this.reply_to_kind = source["reply_to_kind"];
	        this.text = source["text"];
	        this.revision = source["revision"];
	    }
	}
	export class DraftInput {
	    reply_to_id?: string;
	    reply_to_kind?: string;
	    chat_id: string;
	    text: string;
	    revision: number;
	
	    static createFrom(source: any = {}) {
	        return new DraftInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.reply_to_id = source["reply_to_id"];
	        this.reply_to_kind = source["reply_to_kind"];
	        this.chat_id = source["chat_id"];
	        this.text = source["text"];
	        this.revision = source["revision"];
	    }
	}
	export class HistorySummary {
	    id: string;
	    title: string;
	    provider_id: string;
	    updated_at: string;
	    prepared: boolean;
	    pinned: boolean;
	
	    static createFrom(source: any = {}) {
	        return new HistorySummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.provider_id = source["provider_id"];
	        this.updated_at = source["updated_at"];
	        this.prepared = source["prepared"];
	        this.pinned = source["pinned"];
	    }
	}
	export class LoginView {
	    id: string;
	    url: string;
	    code: string;
	    state: string;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new LoginView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.url = source["url"];
	        this.code = source["code"];
	        this.state = source["state"];
	        this.error = source["error"];
	    }
	}
	export class MeetingCommand {
	    action: string;
	    id: string;
	    title: string;
	    tracks: string[];
	    partial: boolean;
	
	    static createFrom(source: any = {}) {
	        return new MeetingCommand(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.action = source["action"];
	        this.id = source["id"];
	        this.title = source["title"];
	        this.tracks = source["tracks"];
	        this.partial = source["partial"];
	    }
	}
	export class Operation {
	    id: string;
	    kind: string;
	    phase: string;
	    message: string;
	    error?: string;
	
	    static createFrom(source: any = {}) {
	        return new Operation(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.kind = source["kind"];
	        this.phase = source["phase"];
	        this.message = source["message"];
	        this.error = source["error"];
	    }
	}
	export class ProfileInput {
	    id: string;
	    name: string;
	    config: chat.Config;
	    expected_revision: number;
	
	    static createFrom(source: any = {}) {
	        return new ProfileInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.config = this.convertValues(source["config"], chat.Config);
	        this.expected_revision = source["expected_revision"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ProfileView {
	    id: string;
	    name: string;
	    config: chat.Config;
	    revision: number;
	    created_at: string;
	    updated_at: string;
	
	    static createFrom(source: any = {}) {
	        return new ProfileView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.config = this.convertValues(source["config"], chat.Config);
	        this.revision = source["revision"];
	        this.created_at = source["created_at"];
	        this.updated_at = source["updated_at"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class QuestionCommand {
	    version: number;
	    chat_id: string;
	    id: string;
	    revision: number;
	    action: string;
	    text: string;
	    confirm: boolean;
	    model: string;
	    reasoning: string;
	
	    static createFrom(source: any = {}) {
	        return new QuestionCommand(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.chat_id = source["chat_id"];
	        this.id = source["id"];
	        this.revision = source["revision"];
	        this.action = source["action"];
	        this.text = source["text"];
	        this.confirm = source["confirm"];
	        this.model = source["model"];
	        this.reasoning = source["reasoning"];
	    }
	}
	export class QuestionView {
	    gap?: questionbuilder.Gap;
	    origin?: string;
	    id: string;
	    version: number;
	    text: string;
	    sources: questionbuilder.Segment[];
	    previous_question_id: string;
	    refinement?: boolean;
	    chat_id: string;
	    enabled: boolean;
	    status: string;
	    error: string;
	    can_send: boolean;
	    can_confirm: boolean;
	    manual: boolean;
	    editing: boolean;
	    unincluded: boolean;
	    revision: number;
	    automatic: boolean;
	    available: boolean;
	    model: string;
	    reasoning: string;
	    models: llm.Model[];
	
	    static createFrom(source: any = {}) {
	        return new QuestionView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.gap = this.convertValues(source["gap"], questionbuilder.Gap);
	        this.origin = source["origin"];
	        this.id = source["id"];
	        this.version = source["version"];
	        this.text = source["text"];
	        this.sources = this.convertValues(source["sources"], questionbuilder.Segment);
	        this.previous_question_id = source["previous_question_id"];
	        this.refinement = source["refinement"];
	        this.chat_id = source["chat_id"];
	        this.enabled = source["enabled"];
	        this.status = source["status"];
	        this.error = source["error"];
	        this.can_send = source["can_send"];
	        this.can_confirm = source["can_confirm"];
	        this.manual = source["manual"];
	        this.editing = source["editing"];
	        this.unincluded = source["unincluded"];
	        this.revision = source["revision"];
	        this.automatic = source["automatic"];
	        this.available = source["available"];
	        this.model = source["model"];
	        this.reasoning = source["reasoning"];
	        this.models = this.convertValues(source["models"], llm.Model);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class RendererError {
	    source: string;
	    kind: string;
	    message: string;
	    stack: string;
	
	    static createFrom(source: any = {}) {
	        return new RendererError(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.source = source["source"];
	        this.kind = source["kind"];
	        this.message = source["message"];
	        this.stack = source["stack"];
	    }
	}
	export class SearchHit {
	    chat_id: string;
	    title: string;
	    snippet: string;
	    matches: number;
	    pinned: boolean;
	    updated_at: string;
	
	    static createFrom(source: any = {}) {
	        return new SearchHit(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chat_id = source["chat_id"];
	        this.title = source["title"];
	        this.snippet = source["snippet"];
	        this.matches = source["matches"];
	        this.pinned = source["pinned"];
	        this.updated_at = source["updated_at"];
	    }
	}
	export class StreamBlock {
	    chat_id: string;
	    operation_id: string;
	    message_id: string;
	    attempt_id: string;
	    block: string;
	    text: string;
	
	    static createFrom(source: any = {}) {
	        return new StreamBlock(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chat_id = source["chat_id"];
	        this.operation_id = source["operation_id"];
	        this.message_id = source["message_id"];
	        this.attempt_id = source["attempt_id"];
	        this.block = source["block"];
	        this.text = source["text"];
	    }
	}
	export class Snapshot {
	    context_files: ContextFileView[];
	    meeting_recording_id: string;
	    profiles: ProfileView[];
	    profiles_error: string;
	    revision: number;
	    active_chat_id: string;
	    title: string;
	    provider_id: string;
	    config: chat.Config;
	    config_revision: number;
	    messages: chat.Message[];
	    queue: AttachmentView[];
	    images: AttachmentView[];
	    draft: Draft;
	    operation: Operation;
	    controls: Controls;
	    settings: settings.Config;
	    provider: llm.Descriptor;
	    history: HistorySummary[];
	    error: string;
	    uncertain: boolean;
	    login: LoginView;
	    work_error: string;
	    recovered: StreamBlock[];
	    hotkey_errors: Record<string, string>;
	    diagnostics: DiagnosticsView;
	
	    static createFrom(source: any = {}) {
	        return new Snapshot(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.context_files = this.convertValues(source["context_files"], ContextFileView);
	        this.meeting_recording_id = source["meeting_recording_id"];
	        this.profiles = this.convertValues(source["profiles"], ProfileView);
	        this.profiles_error = source["profiles_error"];
	        this.revision = source["revision"];
	        this.active_chat_id = source["active_chat_id"];
	        this.title = source["title"];
	        this.provider_id = source["provider_id"];
	        this.config = this.convertValues(source["config"], chat.Config);
	        this.config_revision = source["config_revision"];
	        this.messages = this.convertValues(source["messages"], chat.Message);
	        this.queue = this.convertValues(source["queue"], AttachmentView);
	        this.images = this.convertValues(source["images"], AttachmentView);
	        this.draft = this.convertValues(source["draft"], Draft);
	        this.operation = this.convertValues(source["operation"], Operation);
	        this.controls = this.convertValues(source["controls"], Controls);
	        this.settings = this.convertValues(source["settings"], settings.Config);
	        this.provider = this.convertValues(source["provider"], llm.Descriptor);
	        this.history = this.convertValues(source["history"], HistorySummary);
	        this.error = source["error"];
	        this.uncertain = source["uncertain"];
	        this.login = this.convertValues(source["login"], LoginView);
	        this.work_error = source["work_error"];
	        this.recovered = this.convertValues(source["recovered"], StreamBlock);
	        this.hotkey_errors = source["hotkey_errors"];
	        this.diagnostics = this.convertValues(source["diagnostics"], DiagnosticsView);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	export class StreamSnapshot {
	    revision: number;
	    blocks: StreamBlock[];
	
	    static createFrom(source: any = {}) {
	        return new StreamSnapshot(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.revision = source["revision"];
	        this.blocks = this.convertValues(source["blocks"], StreamBlock);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SubmitInput {
	    reply_to_id?: string;
	    reply_to_kind?: string;
	    request_id: string;
	    intent_id: string;
	    chat_id: string;
	    text: string;
	    draft_revision: number;
	    attachment_ids: string[];
	    retry_message_id: string;
	
	    static createFrom(source: any = {}) {
	        return new SubmitInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.reply_to_id = source["reply_to_id"];
	        this.reply_to_kind = source["reply_to_kind"];
	        this.request_id = source["request_id"];
	        this.intent_id = source["intent_id"];
	        this.chat_id = source["chat_id"];
	        this.text = source["text"];
	        this.draft_revision = source["draft_revision"];
	        this.attachment_ids = source["attachment_ids"];
	        this.retry_message_id = source["retry_message_id"];
	    }
	}
	export class SubmitIntent {
	    id: string;
	    chat_id: string;
	    draft_revision: number;
	    expires_at: number;
	
	    static createFrom(source: any = {}) {
	        return new SubmitIntent(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.chat_id = source["chat_id"];
	        this.draft_revision = source["draft_revision"];
	        this.expires_at = source["expires_at"];
	    }
	}
	export class SubmitTranscriptInput {
	    chat_id: string;
	    request_id: string;
	    segment_ids: string[];
	
	    static createFrom(source: any = {}) {
	        return new SubmitTranscriptInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chat_id = source["chat_id"];
	        this.request_id = source["request_id"];
	        this.segment_ids = source["segment_ids"];
	    }
	}

}

export namespace audiohistory {
	
	export class Source {
	    stream_id: string;
	    track: string;
	    device: string;
	
	    static createFrom(source: any = {}) {
	        return new Source(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.stream_id = source["stream_id"];
	        this.track = source["track"];
	        this.device = source["device"];
	    }
	}

}

export namespace audiowindow {
	
	export class Command {
	    meeting?: app.MeetingCommand;
	    question?: app.QuestionCommand;
	    name: string;
	    provider?: string;
	    key?: string;
	    ids?: string[];
	    text?: string;
	    chat_id?: string;
	    phrases?: string[];
	    answer_revision?: string;
	    diagnostic?: app.RendererError;
	
	    static createFrom(source: any = {}) {
	        return new Command(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.meeting = this.convertValues(source["meeting"], app.MeetingCommand);
	        this.question = this.convertValues(source["question"], app.QuestionCommand);
	        this.name = source["name"];
	        this.provider = source["provider"];
	        this.key = source["key"];
	        this.ids = source["ids"];
	        this.text = source["text"];
	        this.chat_id = source["chat_id"];
	        this.phrases = source["phrases"];
	        this.answer_revision = source["answer_revision"];
	        this.diagnostic = this.convertValues(source["diagnostic"], app.RendererError);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class MeetingList {
	    items: meeting.Info[];
	    notice: string;
	
	    static createFrom(source: any = {}) {
	        return new MeetingList(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], meeting.Info);
	        this.notice = source["notice"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class View {
	    answers?: app.AutoAnswersView;
	    meetings: meeting.State;
	    question: app.QuestionView;
	    docked: boolean;
	    window_error: string;
	    pinned: boolean;
	    audio: app.AudioView;
	    chat_id: string;
	    chat_title: string;
	    can_send: boolean;
	    disabled: boolean;
	    theme: string;
	    ui_scale: number;
	    show_version: number;
	    settings_version?: number;
	    auto_answers_state?: string;
	    dictionary: string[];
	    send_hotkey: string;
	
	    static createFrom(source: any = {}) {
	        return new View(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.answers = this.convertValues(source["answers"], app.AutoAnswersView);
	        this.meetings = this.convertValues(source["meetings"], meeting.State);
	        this.question = this.convertValues(source["question"], app.QuestionView);
	        this.docked = source["docked"];
	        this.window_error = source["window_error"];
	        this.pinned = source["pinned"];
	        this.audio = this.convertValues(source["audio"], app.AudioView);
	        this.chat_id = source["chat_id"];
	        this.chat_title = source["chat_title"];
	        this.can_send = source["can_send"];
	        this.disabled = source["disabled"];
	        this.theme = source["theme"];
	        this.ui_scale = source["ui_scale"];
	        this.show_version = source["show_version"];
	        this.settings_version = source["settings_version"];
	        this.auto_answers_state = source["auto_answers_state"];
	        this.dictionary = source["dictionary"];
	        this.send_hotkey = source["send_hotkey"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace chat {
	
	export class Answer {
	    kind: string;
	    status: string;
	    text: string;
	    error: string;
	    attempt_id: string;
	    model: string;
	    reasoning: string;
	    elapsed_ms: number;
	
	    static createFrom(source: any = {}) {
	        return new Answer(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.status = source["status"];
	        this.text = source["text"];
	        this.error = source["error"];
	        this.attempt_id = source["attempt_id"];
	        this.model = source["model"];
	        this.reasoning = source["reasoning"];
	        this.elapsed_ms = source["elapsed_ms"];
	    }
	}
	export class Attempt {
	    id: string;
	    status: string;
	    config_revision: number;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new Attempt(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.status = source["status"];
	        this.config_revision = source["config_revision"];
	        this.error = source["error"];
	    }
	}
	export class Config {
	    dialogue_type: string;
	    position: string;
	    stack: string;
	    interview_format: string;
	    experience: string;
	    parallel_answers: boolean;
	    fast_model: string;
	    fast_reasoning: string;
	    context: string;
	    instructions: string;
	    response_language: string;
	    code_language: string;
	    detail: string;
	    model: string;
	    reasoning: string;
	
	    static createFrom(source: any = {}) {
	        return new Config(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.dialogue_type = source["dialogue_type"];
	        this.position = source["position"];
	        this.stack = source["stack"];
	        this.interview_format = source["interview_format"];
	        this.experience = source["experience"];
	        this.parallel_answers = source["parallel_answers"];
	        this.fast_model = source["fast_model"];
	        this.fast_reasoning = source["fast_reasoning"];
	        this.context = source["context"];
	        this.instructions = source["instructions"];
	        this.response_language = source["response_language"];
	        this.code_language = source["code_language"];
	        this.detail = source["detail"];
	        this.model = source["model"];
	        this.reasoning = source["reasoning"];
	    }
	}
	export class ContextFile {
	    name: string;
	    text: string;
	
	    static createFrom(source: any = {}) {
	        return new ContextFile(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.text = source["text"];
	    }
	}
	export class Message {
	    question?: questionbuilder.Card;
	    from_transcript?: boolean;
	    reply_to_id?: string;
	    reply_to_kind?: string;
	    answers?: Answer[];
	    request_config?: Config;
	    id: string;
	    role: string;
	    text: string;
	    status: string;
	    attachment_ids: string[];
	    config_revision: number;
	    attempts: Attempt[];
	
	    static createFrom(source: any = {}) {
	        return new Message(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.question = this.convertValues(source["question"], questionbuilder.Card);
	        this.from_transcript = source["from_transcript"];
	        this.reply_to_id = source["reply_to_id"];
	        this.reply_to_kind = source["reply_to_kind"];
	        this.answers = this.convertValues(source["answers"], Answer);
	        this.request_config = this.convertValues(source["request_config"], Config);
	        this.id = source["id"];
	        this.role = source["role"];
	        this.text = source["text"];
	        this.status = source["status"];
	        this.attachment_ids = source["attachment_ids"];
	        this.config_revision = source["config_revision"];
	        this.attempts = this.convertValues(source["attempts"], Attempt);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace history {
	
	export class ExportResult {
	    name: string;
	    path: string;
	    missing: number;
	
	    static createFrom(source: any = {}) {
	        return new ExportResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.path = source["path"];
	        this.missing = source["missing"];
	    }
	}

}

export namespace llm {
	
	export class Account {
	    signed_in: boolean;
	    kind: string;
	
	    static createFrom(source: any = {}) {
	        return new Account(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.signed_in = source["signed_in"];
	        this.kind = source["kind"];
	    }
	}
	export class Capabilities {
	    images: boolean;
	    reasoning: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Capabilities(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.images = source["images"];
	        this.reasoning = source["reasoning"];
	    }
	}
	export class Descriptor {
	    id: string;
	    label: string;
	    capabilities: Capabilities;
	
	    static createFrom(source: any = {}) {
	        return new Descriptor(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.label = source["label"];
	        this.capabilities = this.convertValues(source["capabilities"], Capabilities);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ReasoningEffort {
	    id: string;
	    description: string;
	
	    static createFrom(source: any = {}) {
	        return new ReasoningEffort(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.description = source["description"];
	    }
	}
	export class Model {
	    id: string;
	    label: string;
	    description: string;
	    is_default: boolean;
	    default_reasoning: string;
	    reasoning_efforts: ReasoningEffort[];
	
	    static createFrom(source: any = {}) {
	        return new Model(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.label = source["label"];
	        this.description = source["description"];
	        this.is_default = source["is_default"];
	        this.default_reasoning = source["default_reasoning"];
	        this.reasoning_efforts = this.convertValues(source["reasoning_efforts"], ReasoningEffort);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace meeting {
	
	export class Item {
	    text: string;
	    owner: string;
	    deadline: string;
	    sources: string[];
	
	    static createFrom(source: any = {}) {
	        return new Item(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.text = source["text"];
	        this.owner = source["owner"];
	        this.deadline = source["deadline"];
	        this.sources = source["sources"];
	    }
	}
	export class Summary {
	    overview: string;
	    topics: string[];
	    decisions: Item[];
	    tasks: Item[];
	    questions: string[];
	    partial: boolean;
	    revision: number;
	    model: string;
	
	    static createFrom(source: any = {}) {
	        return new Summary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.overview = source["overview"];
	        this.topics = source["topics"];
	        this.decisions = this.convertValues(source["decisions"], Item);
	        this.tasks = this.convertValues(source["tasks"], Item);
	        this.questions = source["questions"];
	        this.partial = source["partial"];
	        this.revision = source["revision"];
	        this.model = source["model"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Segment {
	    id: string;
	    track: string;
	    part: string;
	    speaker: string;
	    start: number;
	    end: number;
	    text: string;
	
	    static createFrom(source: any = {}) {
	        return new Segment(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.track = source["track"];
	        this.part = source["part"];
	        this.speaker = source["speaker"];
	        this.start = source["start"];
	        this.end = source["end"];
	        this.text = source["text"];
	    }
	}
	export class Part {
	    file: string;
	    track: string;
	    rate: number;
	    offset: number;
	    samples: number;
	    complete: boolean;
	    transcribed: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Part(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.file = source["file"];
	        this.track = source["track"];
	        this.rate = source["rate"];
	        this.offset = source["offset"];
	        this.samples = source["samples"];
	        this.complete = source["complete"];
	        this.transcribed = source["transcribed"];
	    }
	}
	export class Document {
	    id: string;
	    chat_id: string;
	    title: string;
	    // Go type: time
	    started_at: any;
	    // Go type: time
	    ended_at: any;
	    status: string;
	    error: string;
	    duration: number;
	    bytes: number;
	    revision: number;
	    version: number;
	    tracks: string[];
	    parts: Part[];
	    segments: Segment[];
	    summary?: Summary;
	    leaves: Record<string, Summary>;
	
	    static createFrom(source: any = {}) {
	        return new Document(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.chat_id = source["chat_id"];
	        this.title = source["title"];
	        this.started_at = this.convertValues(source["started_at"], null);
	        this.ended_at = this.convertValues(source["ended_at"], null);
	        this.status = source["status"];
	        this.error = source["error"];
	        this.duration = source["duration"];
	        this.bytes = source["bytes"];
	        this.revision = source["revision"];
	        this.version = source["version"];
	        this.tracks = source["tracks"];
	        this.parts = this.convertValues(source["parts"], Part);
	        this.segments = this.convertValues(source["segments"], Segment);
	        this.summary = this.convertValues(source["summary"], Summary);
	        this.leaves = this.convertValues(source["leaves"], Summary, true);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Info {
	    id: string;
	    chat_id: string;
	    title: string;
	    // Go type: time
	    started_at: any;
	    // Go type: time
	    ended_at: any;
	    status: string;
	    error: string;
	    duration: number;
	    bytes: number;
	    revision: number;
	
	    static createFrom(source: any = {}) {
	        return new Info(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.chat_id = source["chat_id"];
	        this.title = source["title"];
	        this.started_at = this.convertValues(source["started_at"], null);
	        this.ended_at = this.convertValues(source["ended_at"], null);
	        this.status = source["status"];
	        this.error = source["error"];
	        this.duration = source["duration"];
	        this.bytes = source["bytes"];
	        this.revision = source["revision"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	
	export class PausedOperation {
	    id: string;
	    kind: string;
	    partial: boolean;
	    retry_at: string;
	    reason: string;
	
	    static createFrom(source: any = {}) {
	        return new PausedOperation(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.kind = source["kind"];
	        this.partial = source["partial"];
	        this.retry_at = source["retry_at"];
	        this.reason = source["reason"];
	    }
	}
	
	export class State {
	    paused?: PausedOperation;
	    recording_id: string;
	    processing_id: string;
	    stage: string;
	    completed: number;
	    total: number;
	    error: string;
	    notice: string;
	    revision: number;
	
	    static createFrom(source: any = {}) {
	        return new State(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.paused = this.convertValues(source["paused"], PausedOperation);
	        this.recording_id = source["recording_id"];
	        this.processing_id = source["processing_id"];
	        this.stage = source["stage"];
	        this.completed = source["completed"];
	        this.total = source["total"];
	        this.error = source["error"];
	        this.notice = source["notice"];
	        this.revision = source["revision"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace questionbuilder {
	
	export class Segment {
	    gap?: Gap;
	    id: string;
	    track: string;
	    text: string;
	    at: string;
	    final: boolean;
	    seq: number;
	
	    static createFrom(source: any = {}) {
	        return new Segment(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.gap = this.convertValues(source["gap"], Gap);
	        this.id = source["id"];
	        this.track = source["track"];
	        this.text = source["text"];
	        this.at = source["at"];
	        this.final = source["final"];
	        this.seq = source["seq"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Gap {
	    track: string;
	    from: string;
	    to: string;
	
	    static createFrom(source: any = {}) {
	        return new Gap(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.track = source["track"];
	        this.from = source["from"];
	        this.to = source["to"];
	    }
	}
	export class Card {
	    gap?: Gap;
	    origin?: string;
	    id: string;
	    version: number;
	    text: string;
	    sources: Segment[];
	    previous_question_id: string;
	    refinement?: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Card(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.gap = this.convertValues(source["gap"], Gap);
	        this.origin = source["origin"];
	        this.id = source["id"];
	        this.version = source["version"];
	        this.text = source["text"];
	        this.sources = this.convertValues(source["sources"], Segment);
	        this.previous_question_id = source["previous_question_id"];
	        this.refinement = source["refinement"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	

}

export namespace settings {
	
	export class Audio {
	    builder_model: string;
	    builder_reasoning: string;
	    provider: string;
	    context_phrases: string[];
	
	    static createFrom(source: any = {}) {
	        return new Audio(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.builder_model = source["builder_model"];
	        this.builder_reasoning = source["builder_reasoning"];
	        this.provider = source["provider"];
	        this.context_phrases = source["context_phrases"];
	    }
	}
	export class Diagnostics {
	    include_content: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Diagnostics(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.include_content = source["include_content"];
	    }
	}
	export class Config {
	    global_instructions: string;
	    ui_scale: number;
	    theme: string;
	    font_size: number;
	    always_on_top: boolean;
	    hotkeys: Record<string, string>;
	    audio: Audio;
	    diagnostics: Diagnostics;
	
	    static createFrom(source: any = {}) {
	        return new Config(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.global_instructions = source["global_instructions"];
	        this.ui_scale = source["ui_scale"];
	        this.theme = source["theme"];
	        this.font_size = source["font_size"];
	        this.always_on_top = source["always_on_top"];
	        this.hotkeys = source["hotkeys"];
	        this.audio = this.convertValues(source["audio"], Audio);
	        this.diagnostics = this.convertValues(source["diagnostics"], Diagnostics);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace stt {
	
	export class Check {
	    id: string;
	    label: string;
	    state: string;
	    message: string;
	
	    static createFrom(source: any = {}) {
	        return new Check(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.label = source["label"];
	        this.state = source["state"];
	        this.message = source["message"];
	    }
	}
	export class Description {
	    id: string;
	    label: string;
	    local: boolean;
	    preparable: boolean;
	    needs_key: boolean;
	    vendor: string;
	    key_label: string;
	    start_label: string;
	    stop_label: string;
	    max_phrases: number;
	    max_phrase_runes: number;
	
	    static createFrom(source: any = {}) {
	        return new Description(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.label = source["label"];
	        this.local = source["local"];
	        this.preparable = source["preparable"];
	        this.needs_key = source["needs_key"];
	        this.vendor = source["vendor"];
	        this.key_label = source["key_label"];
	        this.start_label = source["start_label"];
	        this.stop_label = source["stop_label"];
	        this.max_phrases = source["max_phrases"];
	        this.max_phrase_runes = source["max_phrase_runes"];
	    }
	}

}

