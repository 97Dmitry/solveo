package app

import "slices"

// Keep ownership independently of the visible transcript: a row may be
// cleared or evicted while the builder still waits for the recognizer.
type audioTrack struct {
	name    string
	pending map[string]string // utterance ID → chat ID; nil after stream end
}

func newAudioTrack(name string) *audioTrack {
	return &audioTrack{name: name, pending: make(map[string]string)}
}

func (a *audioState) trackName(stream string) string {
	if track := a.tracks[stream]; track != nil {
		return track.name
	}
	return ""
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
	track.pending = nil
	if len(pending) > 0 {
		for i := range a.segments {
			s := &a.segments[i]
			if _, found := pending[s.ID]; found && !s.Final {
				s.Incomplete = true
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
	if len(pending) == 0 {
		return
	}
	c.mu.Lock()
	for id, owner := range pending {
		if b := c.question.builders[owner]; b != nil {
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
