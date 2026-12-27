package app

import (
	"slices"
	"time"

	"github.com/97Dmitry/solveo/internal/questionbuilder"
)

// Keep ownership and logging consent independently of the visible transcript:
// a row may be cleared or evicted before the recognizer finishes.
type pendingUtterance struct {
	chatID     string
	logContent bool
}

type audioTrack struct {
	name     string
	pending  map[string]pendingUtterance // nil after stream end
	speaking string
	// One interval per affected pending utterance. "" is reserved for
	// a loss before the recognizer has announced the next utterance.
	gaps map[string]*gapNotice
}

func newAudioTrack(name string) *audioTrack {
	return &audioTrack{name: name, pending: make(map[string]pendingUtterance), gaps: make(map[string]*gapNotice)}
}

func (a *audioState) trackName(stream string) string {
	if track := a.tracks[stream]; track != nil {
		return track.name
	}
	return ""
}

func sourceName(track string) string {
	if track == "mic" {
		return "микрофон"
	}
	return "собеседник"
}

func (t *audioTrack) hasGap(chat string) bool {
	for _, n := range t.gaps {
		if n.chatID == chat {
			return true
		}
	}
	return false
}

// Capture callbacks only extend the affected interval. Persistence, pausing
// automatic answers and touching builders belong to the controller worker.
func (c *Controller) noteAudioGap(stream string, start, end time.Time) {
	a := &c.audio
	a.mu.Lock()
	defer a.mu.Unlock()
	t := a.tracks[stream]
	if t == nil || t.pending == nil {
		return
	}
	c.markAudioGapLocked(t, t.speaking, start, end)
}

// A failed inference queue can contain several unfinished phrases, including
// one bound to a previous chat. A failed flush without pending speech does
// not imply data loss; a decoder reporting dropped frames explicitly does.
func (c *Controller) noteLostBacklog(stream string, framesLost bool) {
	a := &c.audio
	a.mu.Lock()
	defer a.mu.Unlock()
	t := a.tracks[stream]
	if t == nil || t.pending == nil {
		return
	}
	now := c.deps.Now()
	if len(t.pending) == 0 && framesLost {
		c.markAudioGapLocked(t, "", now, now)
		return
	}
	for id := range t.pending {
		start, err := time.Parse(time.RFC3339Nano, a.history.started[id])
		if err != nil || start.After(now) {
			start = now
		}
		c.markAudioGapLocked(t, id, start, now)
	}
}

func (c *Controller) markAudioGapLocked(t *audioTrack, id string, start, end time.Time) {
	a := &c.audio
	owner := t.pending[id].chatID
	if owner == "" {
		owner = a.history.chatID
	}
	n := t.gaps[id]
	if n != nil && n.chatID == owner {
		n.gap.To = historyTime(end)
		return
	}
	if t.name == "system" && (n == nil || n.reported) {
		c.pendingSystemGaps.Add(1)
	}
	t.gaps[id] = &gapNotice{
		chatID: owner,
		gap:    questionbuilder.Gap{Track: t.name, From: historyTime(start), To: historyTime(end)},
	}
	c.audioChangedLocked()
	select {
	case a.gapWake <- struct{}{}:
	default:
	}
}

// A late final from an earlier utterance or a different chat cannot account
// for dropped audio. An empty final leaves the warning for the next phrase.
func (t *audioTrack) utteranceGap(owner, id string, final, nonempty bool) questionbuilder.Gap {
	if _, exists := t.pending[id]; !exists {
		if n := t.gaps[""]; n != nil && n.chatID == owner && t.gaps[id] == nil {
			t.gaps[id] = n
			delete(t.gaps, "")
		}
		if !final {
			t.speaking = id
		}
	}
	if final && t.speaking == id {
		t.speaking = ""
	}
	n := t.gaps[id]
	if n == nil || n.chatID != owner {
		return questionbuilder.Gap{}
	}
	if final {
		delete(t.gaps, id)
		if !nonempty && t.gaps[""] == nil {
			t.gaps[""] = n
		}
	}
	return n.gap
}

type gapNotice struct {
	chatID   string
	gap      questionbuilder.Gap
	reported bool
}

// Take the notice exactly once even if a final or stream end wins the race
// against the coalesced signal. Called under delivery and audio.mu.
func (c *Controller) takeGapsLocked(stream string, t *audioTrack) []gapNotice {
	var notices []gapNotice
	for id, n := range t.gaps {
		if !n.reported {
			n.reported = true
			c.recordUtteranceErrorLocked(stream, id, gapMessage)
			notices = append(notices, *n)
		}
	}
	return notices
}

func (c *Controller) deliverGaps(notices []gapNotice) {
	for _, n := range notices {
		if n.gap.Track != "system" {
			continue
		}
		c.mu.Lock()
		if b := c.question.builders[n.chatID]; b != nil {
			b.MarkGap(n.gap)
		}
		c.mu.Unlock()
		c.automaticAudioLost("В речи собеседника есть пропуск. Проверьте текст в окне речи перед продолжением.")
		c.pendingSystemGaps.Add(-1)
	}
}

func (c *Controller) deliverAudioGaps() {
	a := &c.audio
	a.delivery.Lock()
	defer a.delivery.Unlock()
	a.mu.Lock()
	var notices []gapNotice
	for stream, t := range a.tracks {
		notices = append(notices, c.takeGapsLocked(stream, t)...)
	}
	a.mu.Unlock()
	c.deliverGaps(notices)
}

// End is idempotent and ordered with applyAudioUpdate, including its delivery
// to both builders. A real final already buffered by the provider may still
// arrive; a delayed partial must never start another wait for this stream.
func (c *Controller) endSpeechStream(stream string) {
	a := &c.audio
	a.delivery.Lock()
	defer a.delivery.Unlock()
	a.mu.Lock()
	track := a.tracks[stream]
	if track == nil || track.pending == nil {
		a.mu.Unlock()
		return
	}
	pending := track.pending
	notices := c.takeGapsLocked(stream, track)
	track.pending = nil
	if len(pending) > 0 {
		for i := range a.segments {
			s := &a.segments[i]
			if _, found := pending[s.ID]; found && !s.Final {
				s.Incomplete = true
				if n := track.gaps[s.ID]; n != nil {
					s.Gap = n.gap
				}
			}
		}
		a.segments = slices.DeleteFunc(a.segments, func(s TranscriptSegment) bool {
			if s.Incomplete && s.Text == "" {
				delete(a.revisions, s.ID)
				return true
			}
			return false
		})
		c.audioChangedLocked()
	}
	a.mu.Unlock()
	c.deliverGaps(notices)
	if len(pending) == 0 {
		return
	}
	c.mu.Lock()
	for id, utterance := range pending {
		if b := c.question.builders[utterance.chatID]; b != nil {
			b.Interrupt(id)
		}
	}
	c.mu.Unlock()
	if child := c.autoAnswers; child != nil && track.name == "system" {
		child.mu.Lock()
		if b := child.question.builders[child.active.ID]; b != nil {
			for id := range pending {
				b.Interrupt(id)
			}
		}
		child.mu.Unlock()
	}
}
