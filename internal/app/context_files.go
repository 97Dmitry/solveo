package app

import (
	"errors"
	"slices"

	"github.com/97Dmitry/solveo/internal/chat"
)

func contextFilesWithChanges(doc chat.Chat, in ConfigInput) ([]chat.ContextFile, error) {
	files := slices.Clone(doc.ContextFiles)
	if len(in.AddContextFiles) == 0 && len(in.RemoveContextFiles) == 0 {
		return files, nil
	}
	if len(doc.Messages) != 0 {
		return nil, errors.New("файлы контекста можно изменить до первого вопроса")
	}
	if len(in.AddContextFiles) > chat.MaxContextFiles || len(in.RemoveContextFiles) > len(files) {
		return nil, errors.New("некорректное изменение списка файлов контекста")
	}
	for _, name := range in.RemoveContextFiles {
		index := slices.IndexFunc(files, func(file chat.ContextFile) bool { return file.Name == name })
		if index < 0 {
			return nil, ErrStale
		}
		files = slices.Delete(files, index, index+1)
	}
	files = append(files, in.AddContextFiles...)
	return files, chat.ValidateContextFiles(files)
}
