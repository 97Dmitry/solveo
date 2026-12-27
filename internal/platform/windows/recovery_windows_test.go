//go:build windows

package windows

import (
	"runtime"
	"slices"
	"testing"
	"unsafe"

	"github.com/97Dmitry/solveo/internal/platform"
)

// Exercise real HWNDs without starting the tray, installing hotkeys, showing
// the dialog or changing focus on the user's desktop.
func TestRecoveryControlsStayHiddenAndRouteToHost(t *testing.T) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if err := initializeTheme(); err != nil {
		t.Fatal(err)
	}
	instance, _, _ := procGetModuleHandleW.Call(0)
	class := utf16("SolveoNativeHost")
	wc := wndClassEx{size: uint32(unsafe.Sizeof(wndClassEx{})), wndProc: windowCallback, instance: instance, className: class}
	if ok, _, err := procRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc))); ok == 0 {
		t.Fatal(err)
	}
	defer user32.NewProc("UnregisterClassW").Call(uintptr(unsafe.Pointer(class)), instance)
	owner, _, err := procCreateWindowExW.Call(wsExToolWindow, uintptr(unsafe.Pointer(utf16("STATIC"))), 0, 0, 0, 0, 0, 0, 0, 0, instance, 0)
	if owner == 0 {
		t.Fatal(err)
	}
	defer procDestroyWindow.Call(owner)
	if err := EnsureExcluded(owner); err != nil {
		t.Skipf("no display affinity on this Windows desktop: %v", err)
	}
	var events []string
	w := &Window{hwnd: owner, onEvent: func(e platform.Event) { events = append(events, e.Kind) }}
	current = w
	defer func() { current = nil }()
	if err := w.createRecovery(); err != nil {
		t.Fatal(err)
	}
	r := w.recovery
	defer func() {
		if w.recovery.hwnd != 0 {
			procDestroyWindow.Call(w.recovery.hwnd)
		}
	}()
	if visible, _, _ := user32.NewProc("IsWindowVisible").Call(r.hwnd); visible != 0 || r.retry == 0 || r.exit == 0 {
		t.Fatal("recovery became visible before show or lacks controls")
	}
	for _, button := range []uintptr{r.retry, r.exit} {
		if !r.handleKey(&message{hwnd: button, msg: wmKeyDown, wparam: 0x0D}) {
			t.Fatal("Enter not handled")
		}
		r.handleKey(&message{hwnd: button, msg: wmKeyDown, wparam: 0x0D, lparam: 1 << 30})
	}
	procSendMessageW.Call(r.hwnd, wmClose, 0, 0)
	if w.recovery != r || !slices.Equal(events, []string{"retry-startup", "exit"}) {
		t.Fatal("unexpected recovery lifetime or action", events)
	}
	procDestroyWindow.Call(r.hwnd)
	if w.recovery != (recoveryWindow{}) {
		t.Fatal("stale handles after recovery")
	}
}
