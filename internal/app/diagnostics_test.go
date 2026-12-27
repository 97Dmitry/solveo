package app

import (
	"bytes"
	"context"
	"errors"
	"log/slog"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/97Dmitry/solveo/internal/chat"
	"github.com/97Dmitry/solveo/internal/history"
	"github.com/97Dmitry/solveo/internal/llm"
	"github.com/97Dmitry/solveo/internal/questionbuilder"
	"github.com/97Dmitry/solveo/internal/settings"
	"github.com/97Dmitry/solveo/internal/stt"
)

type logBuffer struct {
	mu sync.Mutex
	b  bytes.Buffer
}

func (l *logBuffer) Write(p []byte) (int, error) {
	l.mu.Lock()
	defer l.mu.Unlock()
	return l.b.Write(p)
}
func (l *logBuffer) String() string {
	l.mu.Lock()
	defer l.mu.Unlock()
	return l.b.String()
}

type fakeDiagnostics struct {
	mu        sync.Mutex
	dir       string
	crash     string
	summaries []string
	err       error
}

func (d *fakeDiagnostics) LogsDir() string       { return d.dir }
func (d *fakeDiagnostics) PreviousCrash() string { return d.crash }
func (d *fakeDiagnostics) Archive(summary string) (string, error) {
	d.mu.Lock()
	defer d.mu.Unlock()
	d.summaries = append(d.summaries, summary)
	if d.err != nil {
		return "", d.err
	}
	return filepath.Join(d.dir, "exports", "diagnostics.zip"), nil
}

func setupLogged(t *testing.T, diag *fakeDiagnostics) (*Controller, *fakeProvider, *logBuffer, *fakeHost) {
	t.Helper()
	s, e := history.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	logs := &logBuffer{}
	host := &fakeHost{}
	f := &fakeProvider{started: make(chan llm.Request, 5), finish: make(chan error, 5), store: s}
	deps := Dependencies{Store: s, SettingsStore: settings.Open(s.Dir), Provider: f, Work: openWork(t, s), NativeHost: host, Log: slog.New(slog.NewTextHandler(logs, nil))}
	if diag != nil {
		deps.Diagnostics = diag
	}
	c, e := New(deps)
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() { _, _ = c.DiscardUnsaved(); _ = c.Close(context.Background()) })
	return c, f, logs, host
}

func ask(t *testing.T, c *Controller, f *fakeProvider, text string, result error) {
	t.Helper()
	if _, err := c.Submit(SubmitInput{RequestID: chat.ID(), ChatID: c.Snapshot().ActiveChatID, Text: text}); err != nil {
		t.Fatal(err)
	}
	<-f.started
	f.finish <- result
	waitIdle(t, c)
	// Logging follows the transition to idle, outside the controller lock.
	c.workers.Wait()
}

func TestSessionLogOmitsContentUntilEnabled(t *testing.T) {
	c, f, logs, _ := setupLogged(t, nil)
	ask(t, c, f, "private-question-marker", nil)
	text := logs.String()
	for _, want := range []string{`msg="request started"`, "origin=composer", "chars=23", `msg="request finished"`, "status=complete", "answer_chars=6"} {
		if !strings.Contains(text, want) {
			t.Fatalf("log lacks %q:\n%s", want, text)
		}
	}
	if strings.Contains(text, "private-question-marker") || strings.Contains(text, "answer=answer") {
		t.Fatalf("content logged while disabled:\n%s", text)
	}

	cfg := c.Snapshot().Settings
	cfg.Diagnostics.IncludeContent = true
	if _, err := c.UpdateSettings(cfg); err != nil {
		t.Fatal(err)
	}
	ask(t, c, f, "visible-question-marker", nil)
	text = logs.String()
	if !strings.Contains(text, "include_content=true") || !strings.Contains(text, "question=visible-question-marker") || !strings.Contains(text, "answer=answer") {
		t.Fatalf("content missing while enabled:\n%s", text)
	}
}

func TestLogContentChangeDuringRequest(t *testing.T) {
	for _, before := range []bool{false, true} {
		c, f, logs, _ := setupLogged(t, nil)
		setContentLogging(t, c, before)
		if _, err := c.Submit(SubmitInput{RequestID: chat.ID(), ChatID: c.Snapshot().ActiveChatID, Text: "sensitive"}); err != nil {
			t.Fatal(err)
		}
		<-f.started
		setContentLogging(t, c, !before)
		f.finish <- nil
		c.workers.Wait()
		if text := logs.String(); !strings.Contains(text, "answer_chars=6") || strings.Contains(text, "answer=answer") {
			t.Fatalf("included answer without consent at both submission and completion:\n%s", text)
		}
	}
}

func setContentLogging(t *testing.T, c *Controller, enabled bool) {
	t.Helper()
	cfg := c.Snapshot().Settings
	cfg.Diagnostics.IncludeContent = enabled
	if _, err := c.UpdateSettings(cfg); err != nil {
		t.Fatal(err)
	}
}

func TestLogContentChangeDuringSpeech(t *testing.T) {
	c, _, logs, _ := setupLogged(t, nil)
	c.audio.mu.Lock()
	c.audio.tracks["stream"] = newAudioTrack("system")
	c.audio.mu.Unlock()
	speech := func(id, kind string, revision int) {
		c.applyAudioUpdate(stt.Update{
			StreamID: "stream", UtteranceID: id, Kind: kind, Revision: revision, Text: "phrase-" + id,
		})
	}
	speech("before", stt.KindStarted, 0)
	setContentLogging(t, c, true)
	speech("before", stt.KindPartial, 1)
	speech("before", stt.KindFinal, 2)
	speech("enabled", stt.KindPartial, 1)
	speech("enabled", stt.KindFinal, 2)
	speech("withdrawn", stt.KindPartial, 1)
	setContentLogging(t, c, false)
	speech("withdrawn", stt.KindFinal, 2)
	speech("late", stt.KindPartial, 1)
	c.endSpeechStream("stream")
	setContentLogging(t, c, true)
	speech("late", stt.KindFinal, 2)
	text := logs.String()
	if !strings.Contains(text, "phrase-enabled") || strings.Contains(text, "phrase-before") ||
		strings.Contains(text, "phrase-withdrawn") || strings.Contains(text, "phrase-late") {
		t.Fatalf("wrong consent for transcript:\n%s", text)
	}
}

func TestLogContentChangeDuringAnalysis(t *testing.T) {
	c, f, logs, _ := setupLogged(t, nil)
	q := &questionFake{fakeProvider: f, inputs: make(chan questionbuilder.Input, 1), results: make(chan questionbuilder.Result, 1)}
	c.mu.Lock()
	c.deps.Provider = q
	b := c.questionLocked()
	b.Enable(true)
	b.Observe(questionbuilder.Segment{ID: "source", Track: "system", Text: "private", Final: true, At: time.Now().UTC().Format(time.RFC3339Nano)})
	c.mu.Unlock()
	c.analyzeQuestion()
	awaitAutoAnalysis(t, q)
	setContentLogging(t, c, true)
	q.results <- questionbuilder.Result{HasQuestion: true, Ready: true, Text: "sensitive-derived-text", SourceIDs: []string{"source"}}
	c.workers.Wait()
	if text := logs.String(); !strings.Contains(text, "question analysis finished") || strings.Contains(text, "sensitive-derived-text") {
		t.Fatalf("analysis logged without consent at dispatch:\n%s", text)
	}
}

func TestSessionLogRecordsFailuresAndShownErrors(t *testing.T) {
	c, f, logs, _ := setupLogged(t, nil)
	ask(t, c, f, "q", errors.New("provider exploded"))
	c.ReportError(errors.New("visible failure"))
	c.publish()
	text := logs.String()
	if !strings.Contains(text, "status=failed") || !strings.Contains(text, `error="provider exploded"`) {
		t.Fatalf("failed request not logged:\n%s", text)
	}
	if strings.Count(text, `error="visible failure"`) != 1 {
		t.Fatalf("shown error must be logged exactly once:\n%s", text)
	}
}

func TestRendererErrorsAreValidatedAndRateLimited(t *testing.T) {
	c, _, logs, _ := setupLogged(t, nil)
	if err := c.ReportRendererError(RendererError{Source: "browser", Kind: "error"}); err == nil {
		t.Fatal("unknown source accepted")
	}
	if err := c.ReportRendererError(RendererError{Source: "main", Kind: "crash"}); err == nil {
		t.Fatal("unknown kind accepted")
	}
	long := strings.Repeat("я", maxRendererMessage+10)
	for range rendererBurst + 5 {
		if err := c.ReportRendererError(RendererError{Source: "audio", Kind: "render", Message: long, Stack: "at App"}); err != nil {
			t.Fatal(err)
		}
	}
	text := logs.String()
	if n := strings.Count(text, `msg="renderer error"`); n != rendererBurst {
		t.Fatalf("logged %d renderer errors, want %d", n, rendererBurst)
	}
	if strings.Contains(text, strings.Repeat("я", maxRendererMessage+1)) {
		t.Fatal("renderer message not truncated")
	}
}

func TestDiagnosticsArchiveAndCrashNotice(t *testing.T) {
	diag := &fakeDiagnostics{dir: t.TempDir(), crash: "crash-1.txt"}
	c, _, logs, host := setupLogged(t, diag)
	cfg := c.Snapshot().Settings
	cfg.GlobalInstructions = "secret instructions"
	if _, err := c.UpdateSettings(cfg); err != nil {
		t.Fatal(err)
	}
	if v := c.Snapshot().Diagnostics; !v.Available || !v.CrashNotice {
		t.Fatalf("diagnostics view %+v", v)
	}
	path, err := c.CreateDiagnosticsArchive()
	if err != nil {
		t.Fatal(err)
	}
	if c.Snapshot().Diagnostics.CrashNotice {
		t.Fatal("archive must clear the crash notice")
	}
	if len(host.folders) != 1 || host.folders[0] != filepath.Dir(path) {
		t.Fatalf("opened %v", host.folders)
	}
	summary := diag.summaries[0]
	if !strings.Contains(summary, "llm_provider=codex") || !strings.Contains(summary, "global_instructions_chars=19") || strings.Contains(summary, "secret instructions") {
		t.Fatalf("summary:\n%s", summary)
	}
	diag.err = errors.New("disk full")
	if _, err := c.CreateDiagnosticsArchive(); err == nil || !strings.Contains(logs.String(), `msg="diagnostics archive failed"`) {
		t.Fatalf("archive failure: %v\n%s", err, logs.String())
	}
	if err := c.OpenLogsFolder(); err != nil || host.folders[len(host.folders)-1] != diag.dir {
		t.Fatalf("logs folder %v %v", err, host.folders)
	}
}

func TestDismissCrashNotice(t *testing.T) {
	c, _, _, _ := setupLogged(t, &fakeDiagnostics{dir: t.TempDir(), crash: "crash-1.txt"})
	c.DismissCrashNotice()
	if c.Snapshot().Diagnostics.CrashNotice {
		t.Fatal("notice still shown")
	}
	plain, _, _, _ := setupLogged(t, nil)
	if v := plain.Snapshot().Diagnostics; v.Available || v.CrashNotice {
		t.Fatalf("view without diagnostics %+v", v)
	}
	if _, err := plain.CreateDiagnosticsArchive(); err == nil {
		t.Fatal("archive without diagnostics")
	}
}
