package app

import (
	"errors"
	"testing"
	"time"

	"github.com/97Dmitry/solveo/internal/audio"
	"github.com/97Dmitry/solveo/internal/questionbuilder"
	"github.com/97Dmitry/solveo/internal/stt"
)

func TestInterruptedSpeechReleasesQuestionAfterRestart(t *testing.T) {
	for _, mode := range []string{"disconnect", "stop", "flush failure", "capture failure", "stream failure"} {
		t.Run(mode, func(t *testing.T) {
			h := setupAudio(t)
			h.listen(t)
			c := h.c
			c.mu.Lock()
			c.questionLocked().Enable(true)
			c.mu.Unlock()
			stream := h.session.stream("system")
			c.applyAudioUpdate(stt.Update{StreamID: stream, Kind: stt.KindPartial, UtteranceID: "original", Revision: 1, Text: "старая фраза"})
			if !c.QuestionSnapshot().Unincluded {
				t.Fatal("partial did not block the card")
			}
			switch mode {
			case "disconnect":
				h.session.events <- errors.New("connection lost")
				_ = h.session.Close()
				waitAudio(t, c, "disconnected", func(v AudioView) bool { return v.Model == audioModelFailed && v.Busy == "" })
			case "flush failure":
				h.session.mu.Lock()
				h.session.flushErr = errors.New("no final")
				h.session.mu.Unlock()
				fallthrough
			case "stop":
				if err := c.StopListening(); err != nil {
					t.Fatal(err)
				}
			case "stream failure":
				c.audioStreamFailed(stt.StreamError{StreamID: stream, Message: "lost"})
			case "capture failure":
				c.audioCaptureFailed(stream)(errors.New("source removed"))
			}
			v := waitAudio(t, c, "interrupted phrase", func(v AudioView) bool {
				return len(v.Segments) == 1 && v.Segments[0].Incomplete && !c.QuestionSnapshot().Unincluded
			})
			if s := v.Segments[0]; s.Final || s.Text != "старая фраза" {
				t.Fatalf("interruption promoted or lost the hypothesis: %+v", s)
			}
			if _, err := c.SubmitTranscript(SubmitTranscriptInput{ChatID: c.Snapshot().ActiveChatID, SegmentIDs: []string{"original"}}); !errors.Is(err, errIncompleteSpeech) {
				t.Fatalf("selected interrupted phrase: %v", err)
			}
			if err := c.SendUnsentTranscript(c.Snapshot().ActiveChatID); !errors.Is(err, errNoUnsent) {
				t.Fatalf("interrupted phrase counted as pending: %v", err)
			}
			if v.Listening {
				if err := c.StopListening(); err != nil {
					t.Fatal(err)
				}
			}
			if mode == "disconnect" {
				h.session = newFakeSession()
				h.runtime.mu.Lock()
				h.runtime.session = h.session
				h.runtime.mu.Unlock()
				h.listen(t)
			} else if err := c.StartListening(); err != nil {
				t.Fatal(err)
			}
			c.audio.mu.Lock()
			next := c.audio.sources[0].stream
			c.audio.mu.Unlock()
			c.applyAudioUpdate(stt.Update{StreamID: stream, Kind: stt.KindPartial, UtteranceID: "original", Revision: 2, Text: "задержанный текст"})
			c.applyAudioUpdate(stt.Update{StreamID: next, Kind: stt.KindFinal, UtteranceID: "new", Revision: 1, Text: "новый вопрос"})
			assertQuestionFromFinal(t, c, "new")
		})
	}
}

func assertQuestionFromFinal(t *testing.T, c *Controller, id string) {
	t.Helper()
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.question.timer != nil {
		c.question.timer.Stop()
	}
	b := c.questionLocked()
	in, ok := b.Begin(time.Now())
	if !ok || len(in.Segments) != 1 || in.Segments[0].ID != id {
		t.Fatalf("unexpected analysis evidence: %+v", in)
	}
	if err := b.Apply(in, questionbuilder.Result{HasQuestion: true, Text: "вопрос", SourceIDs: []string{id}}, nil); err != nil {
		t.Fatal(err)
	}
	if v := b.View(); !v.CanConfirm || v.Unincluded {
		t.Fatalf("stale partial blocks new question: %+v", v)
	}
}

func TestInterruptedStreamDoesNotNeedLiveRowsOrLoseLateFinal(t *testing.T) {
	h := setupAudio(t)
	h.listen(t)
	c := h.c
	c.mu.Lock()
	c.questionLocked().Enable(true)
	c.mu.Unlock()
	stream := h.session.stream("system")
	c.applyAudioUpdate(stt.Update{StreamID: stream, Kind: stt.KindPartial, UtteranceID: "buffered", Revision: 1, Text: "partial"})
	if err := c.ClearTranscript(); err != nil {
		t.Fatal(err)
	}
	c.audioStreamFailed(stt.StreamError{StreamID: h.session.stream("mic"), Message: "microphone lost"})
	if !c.QuestionSnapshot().Unincluded {
		t.Fatal("mic failure completed unrelated system speech")
	}
	c.audioStreamFailed(stt.StreamError{StreamID: stream, Message: "system lost"})
	if c.QuestionSnapshot().Unincluded {
		t.Fatal("cleared row still blocks question")
	}
	c.applyAudioUpdate(stt.Update{StreamID: stream, Kind: stt.KindFinal, UtteranceID: "buffered", Revision: 2, Text: "confirmed"})
	assertQuestionFromFinal(t, c, "buffered")
	if v := c.AudioSnapshot(); segments(v) != "system=confirmed" || v.Segments[0].Incomplete {
		t.Fatalf("lost confirmed late final: %+v", v.Segments)
	}
}

func TestUnsentStopsWaitingOnInterruptedPhrase(t *testing.T) {
	h := setupAudio(t)
	h.listen(t)
	h.finals(t, "earlier")
	h.update("system", stt.KindPartial, 2, 1, "still speaking")
	waitAudio(t, h.c, "partial", func(v AudioView) bool { return len(v.Segments) == 2 })
	if err := h.c.SendUnsentTranscript(h.c.Snapshot().ActiveChatID); err != nil {
		t.Fatal(err)
	}
	h.c.audioCaptureFailed(h.session.stream(string(audio.System)))(errors.New("source lost"))
	waitAudio(t, h.c, "incomplete send rejected", func(v AudioView) bool { return !v.SendingUnsent && v.SendError != "" })
	if len(h.provider.started) != 0 {
		t.Fatal("submitted incomplete batch")
	}
}
