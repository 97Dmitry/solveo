package chat

import (
	"errors"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	MaxContextFiles     = 12
	MaxContextFileBytes = 384 << 10
)

// ContextFile stores extracted text, independent of the source file's path.
type ContextFile struct {
	Name string `json:"name"`
	Text string `json:"text"`
}

func ValidateContextFiles(files []ContextFile) error {
	if len(files) > MaxContextFiles {
		return errors.New("можно добавить до 12 файлов контекста на чат")
	}
	seen := make(map[string]bool, len(files))
	total := 0
	for _, file := range files {
		name := file.Name
		if strings.TrimSpace(name) == "" || strings.ContainsAny(name, `/\:`) || len(name) > 1024 ||
			!utf8.ValidString(name) || strings.ContainsFunc(name, unicode.IsControl) {
			return errors.New("некорректное имя файла контекста")
		}
		if seen[name] {
			return errors.New("имена файлов контекста должны различаться")
		}
		seen[name] = true
		if len(file.Text) > MaxContextFileBytes-total {
			return errors.New("общий объём текста файлов контекста превышает 384 КиБ")
		}
		total += len(file.Text)
		if !utf8.ValidString(file.Text) || strings.TrimSpace(file.Text) == "" || strings.ContainsRune(file.Text, 0) {
			return errors.New("некорректный или пустой текст файла контекста")
		}
	}
	return nil
}
