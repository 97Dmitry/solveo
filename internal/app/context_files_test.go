package app

import (
	"strings"
	"testing"

	"github.com/97Dmitry/solveo/internal/chat"
)

func TestChatContextFilesSavedBeforeFirstQuestion(t *testing.T) {
	c, provider, store := setup(t)
	s := c.Snapshot()
	s.Config.DialogueType = chat.DialogueDefense
	s.Config.ParallelAnswers = true
	in := ConfigInput{ChatID: s.ActiveChatID, Config: s.Config, ExpectedRevision: s.ConfigRevision,
		AddContextFiles: []chat.ContextFile{{Name: "Курсовая.pdf", Text: "Исходные данные работы"}},
	}
	s, err := c.SaveChatConfig(in)
	if err != nil || len(s.ContextFiles) != 1 || s.ContextFiles[0].Name != "Курсовая.pdf" {
		t.Fatalf("saved file metadata: %v, %v", s.ContextFiles, err)
	}
	doc, err := store.Load(s.ActiveChatID)
	if err != nil || len(doc.ContextFiles) != 1 || doc.ContextFiles[0].Text != in.AddContextFiles[0].Text {
		t.Fatalf("archived context: %v, %v", doc.ContextFiles, err)
	}
	if _, err = c.NewChat(); err != nil {
		t.Fatal(err)
	}
	if s = c.Snapshot(); len(s.ContextFiles) != 0 || s.Config.DialogueType != chat.DialogueGeneral {
		t.Fatalf("new chat inherited context: %v, %v", s.ContextFiles, s.Config.DialogueType)
	}
	s, err = c.OpenChat(doc.ID)
	if err != nil || len(s.ContextFiles) != 1 || s.Config.DialogueType != chat.DialogueDefense {
		t.Fatalf("restored context: %v, %v, %v", s.ContextFiles, s.Config.DialogueType, err)
	}
	invalid := ConfigInput{ChatID: s.ActiveChatID, Config: s.Config, ExpectedRevision: s.ConfigRevision,
		RemoveContextFiles: []string{"Курсовая.pdf"},
		AddContextFiles:    []chat.ContextFile{{Name: "too large.txt", Text: strings.Repeat("a", chat.MaxContextFileBytes+1)}},
	}
	if _, err = c.SaveChatConfig(invalid); err == nil {
		t.Fatal("accepted oversized context")
	}
	if unchanged := c.Snapshot(); unchanged.ConfigRevision != s.ConfigRevision || len(unchanged.ContextFiles) != 1 || unchanged.ContextFiles[0] != s.ContextFiles[0] {
		t.Fatalf("failed update changed the saved list: %v", unchanged.ContextFiles)
	}
	if _, err = c.Submit(SubmitInput{ChatID: s.ActiveChatID, RequestID: chat.ID(), Text: "Что доказано?"}); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		r := <-provider.started
		if len(r.ContextFiles) != 1 || r.ContextFiles[0] != doc.ContextFiles[0] || r.Config.DialogueType != chat.DialogueDefense {
			t.Fatalf("missing context for %q: %v, %v", r.Purpose, r.ContextFiles, r.Config)
		}
	}
	provider.finish <- nil
	provider.finish <- nil
	waitIdle(t, c)
	in.ExpectedRevision = s.ConfigRevision
	in.AddContextFiles = nil
	in.RemoveContextFiles = []string{"Курсовая.pdf"}
	if _, err = c.SaveChatConfig(in); err == nil {
		t.Fatal("materials changed after the first question")
	}
}
