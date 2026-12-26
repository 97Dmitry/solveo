package codex

import (
	"context"
	"strings"
	"testing"

	"github.com/97Dmitry/solveo/internal/chat"
	"github.com/97Dmitry/solveo/internal/llm"
)

func TestContextFilesSentAsTurnDataUntilSuccessful(t *testing.T) {
	var env fakeEnv
	c := fakeClient(t, &env)
	r := llm.Request{Config: chat.Config{DialogueType: chat.DialogueDefense},
		Turn: chat.Message{Text: "[fail]"}, ContextFiles: []chat.ContextFile{{Name: "work.pdf", Text: "MATERIAL_MARKER"}},
	}
	failed, err := c.Generate(context.Background(), r, nil)
	if err == nil {
		t.Fatal("expected first turn to fail")
	}
	r.Turn.Text = "first question"
	r.State = failed.State
	first, err := c.Generate(context.Background(), r, nil)
	if err != nil {
		t.Fatal(err)
	}
	if err = c.Close(context.Background()); err != nil {
		t.Fatal(err)
	}
	c = fakeClient(t, &env)
	r.State = first.State
	if _, err = c.Generate(context.Background(), r, nil); err != nil {
		t.Fatal(err)
	}
	r.Purpose = chat.AnswerApproach
	r.State = nil
	if _, err = c.Generate(context.Background(), r, nil); err != nil {
		t.Fatal(err)
	}
	turn := 0
	for _, line := range readLog(t, env.log) {
		hasMaterial := strings.Contains(string(line.Params), "MATERIAL_MARKER")
		if line.Method != "turn/start" {
			if hasMaterial {
				t.Fatalf("private material in %s", line.Method)
			}
			continue
		}
		turn++
		if hasMaterial != (turn != 3) {
			t.Fatalf("incorrect material dispatch for turn %d", turn)
		}
	}
	if turn != 4 {
		t.Fatalf("expected 4 turns, got %d", turn)
	}
}
