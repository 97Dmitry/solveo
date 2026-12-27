package windows

import (
	"sync"
	"time"
)

// Startup gates the main window's first show. Neither a timed-out renderer
// nor the recovery window can authorize showing an unprepared main window.
type Startup struct {
	mu                       sync.Mutex
	prepared, renderer, done bool
	expired                  bool
	timer                    *time.Timer
	show                     func()
	recovery                 func(bool)
}

// The recovery callback posts to the host thread. Keep posts ordered under
// the lock, but call Wails only after releasing it.
func NewStartup(show func(), recovery func(bool)) *Startup {
	return &Startup{show: show, recovery: recovery}
}

func (s *Startup) Start() {
	s.mu.Lock()
	defer s.mu.Unlock()
	if !s.done && s.timer == nil {
		s.startLocked()
	}
}

func (s *Startup) startLocked() {
	s.timer = time.AfterFunc(15*time.Second, func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		if !s.done {
			s.expired = true
			s.recovery(true)
		}
	})
}

// Retry consumes a timeout exactly once. Only a completed timer can be
// replaced; an old timer cannot open recovery during the new navigation.
func (s *Startup) Retry() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if !s.expired {
		return false
	}
	s.recovery(false)
	s.prepared, s.renderer, s.expired = false, false, false
	s.startLocked()
	return true
}

func (s *Startup) Reopen() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.expired {
		s.recovery(true)
	}
	return s.expired
}

func (s *Startup) Prepared()      { s.signal(true) }
func (s *Startup) RendererReady() { s.signal(false) }

func (s *Startup) signal(native bool) {
	s.mu.Lock()
	if native {
		s.prepared = true
	} else {
		s.renderer = true
	}
	first := !s.done && s.prepared && s.renderer
	if first {
		s.stopLocked()
	}
	s.mu.Unlock()
	if first {
		s.show()
	}
}

func (s *Startup) Stop() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.stopLocked()
}

func (s *Startup) stopLocked() {
	s.done = true
	if s.timer != nil {
		s.timer.Stop()
	}
	if s.expired {
		s.expired = false
		s.recovery(false)
	}
}
