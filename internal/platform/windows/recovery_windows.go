//go:build windows

package windows

import (
	"fmt"
	"unsafe"
)

const (
	retryButton = 1 // IDOK
	hideDialog  = 2 // IDCANCEL
	exitButton  = 3
)

type recoveryWindow struct {
	hwnd, retry, exit uintptr
}

// SetStartupRecovery stays usable without a running WebView or Wails event
// loop. Only the host thread creates, activates and destroys this window.
func (h *Host) SetStartupRecovery(open bool) error {
	return h.post(func() {
		w := h.window
		r := &w.recovery
		if !open {
			if r.hwnd != 0 {
				procDestroyWindow.Call(r.hwnd)
			}
			return
		}
		if r.hwnd == 0 {
			if err := w.createRecovery(); err != nil {
				w.setStatus(err.Error())
				return
			}
		}
		procShowWindow.Call(r.hwnd, swShow)
		procSetForegroundWindow.Call(r.hwnd)
		selectionSetFocus.Call(r.retry)
	})
}

func (w *Window) createRecovery() error {
	const (
		style   = 0x00C80000 | wsClipChildren // WS_CAPTION | WS_SYSMENU
		exStyle = wsExToolWindow | 0x8        // WS_EX_TOPMOST
		tabStop = 0x00010000
	)
	area := rect{right: 440, bottom: 144}
	dpi, _, _ := user32.NewProc("GetDpiForWindow").Call(w.hwnd)
	if ok, _, err := user32.NewProc("AdjustWindowRectExForDpi").Call(uintptr(unsafe.Pointer(&area)), style, 0, exStyle, dpi); ok == 0 {
		return fmt.Errorf("size startup recovery: %w", err)
	}
	instance, _, _ := procGetModuleHandleW.Call(0)
	class, title := utf16("SolveoNativeHost"), utf16("Solveo — запуск")
	hwnd, _, err := procCreateWindowExW.Call(exStyle, uintptr(unsafe.Pointer(class)), uintptr(unsafe.Pointer(title)),
		style, cwUseDefault, cwUseDefault, uintptr(area.right-area.left), uintptr(area.bottom-area.top), w.hwnd, 0, instance, 0)
	if hwnd == 0 {
		return fmt.Errorf("create startup recovery: %w", err)
	}
	// Route WM_DESTROY to recoveryProc even on partial initialization.
	w.recovery.hwnd = hwnd
	if err := EnsureExcluded(hwnd); err != nil {
		procDestroyWindow.Call(hwnd)
		return err
	}
	for _, control := range []struct {
		class, label                   string
		id, style, x, y, width, height uintptr
	}{
		{"STATIC", "Окно Solveo не загрузилось за 15 секунд.\r\nПовторите запуск или выйдите из приложения.", 0, 0, 20, 18, 400, 66},
		{"BUTTON", "Повторить запуск", retryButton, tabStop | bsOwnerDraw, 20, 88, 244, 36},
		{"BUTTON", "Выйти", exitButton, tabStop | bsOwnerDraw, 276, 88, 144, 36},
	} {
		class, label := utf16(control.class), utf16(control.label)
		child, _, err := procCreateWindowExW.Call(0, uintptr(unsafe.Pointer(class)), uintptr(unsafe.Pointer(label)),
			wsChild|wsVisible|control.style, control.x, control.y, control.width, control.height, hwnd, control.id, instance, 0)
		if child == 0 {
			procDestroyWindow.Call(hwnd)
			return fmt.Errorf("create startup control: %w", err)
		}
		procSendMessageW.Call(child, wmSetFont, uiFont(), 1)
		switch control.id {
		case retryButton:
			w.recovery.retry = child
		case exitButton:
			w.recovery.exit = child
		}
	}
	setTitleBarTheme(hwnd, w.dark)
	return nil
}

func (r recoveryWindow) handleKey(m *message) bool {
	if r.hwnd == 0 || m.msg != wmKeyDown || (m.hwnd != r.hwnd && m.hwnd != r.retry && m.hwnd != r.exit) {
		return false
	}
	if m.wparam == 0x0D { // VK_RETURN: activate the focused owner-drawn button.
		id := uintptr(retryButton)
		if m.hwnd == r.exit {
			id = exitButton
		}
		if m.lparam&(1<<30) == 0 {
			procSendMessageW.Call(r.hwnd, wmCommand, id, m.hwnd)
		}
		return true
	}
	handled, _, _ := user32.NewProc("IsDialogMessageW").Call(r.hwnd, uintptr(unsafe.Pointer(m)))
	return handled != 0
}

func (w *Window) recoveryProc(hwnd uintptr, msg uint32, wp, lp uintptr) uintptr {
	switch msg {
	case wmCommand:
		if wp>>16 != 0 { // Accept clicks (BN_CLICKED) and keyboard commands only.
			return 0
		}
		switch wp & 0xffff {
		case retryButton:
			w.emit("retry-startup")
		case exitButton:
			w.emit("exit")
		case hideDialog:
			procShowWindow.Call(hwnd, swHide)
		}
		return 0
	case wmClose:
		procShowWindow.Call(hwnd, swHide)
		return 0
	case wmDestroy:
		w.recovery = recoveryWindow{}
		return 0
	case wmEraseBkgnd:
		paintBackground(hwnd, wp, w.dark)
		return 1
	case wmDrawItem:
		if drawThemeButton(lp, w.dark) {
			return 1
		}
	case wmCtlColorStatic, wmCtlColorBtn:
		return controlColor(msg, wp, lp, 0, w.dark)
	}
	result, _, _ := procDefWindowProcW.Call(hwnd, uintptr(msg), wp, lp)
	return result
}
