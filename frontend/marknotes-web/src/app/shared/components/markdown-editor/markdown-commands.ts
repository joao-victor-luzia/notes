/** Resultado de uma transformação de texto no editor. */
export interface TextTransform {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

/** Fragmento de linha selecionada. */
interface LineRange {
  start: number;
  end: number;
}

function lineRangeOf(text: string, position: number): LineRange {
  const start = text.lastIndexOf('\n', Math.max(0, position - 1)) + 1;
  let end = text.indexOf('\n', position);
  if (end === -1) {
    end = text.length;
  }
  return { start, end };
}

/**
 * Alterna marcadores inline (ex.: **negrito**, *itálico*).
 * Se a seleção já estiver marcada, remove o marcador (toggle).
 */
export function toggleWrap(text: string, selStart: number, selEnd: number, marker: string, placeholder: string): TextTransform {
  const selected = text.slice(selStart, selEnd);
  const before = text.slice(0, selStart);
  const after = text.slice(selEnd);

  const wrapped = `${marker}${selected || placeholder}${marker}`;

  if (selected && selected.startsWith(marker) && selected.endsWith(marker) && selected.length >= marker.length * 2) {
    const inner = selected.slice(marker.length, selected.length - marker.length);
    return { text: before + inner + after, selectionStart: selStart, selectionEnd: selStart + inner.length };
  }

  if (before.endsWith(marker) && after.startsWith(marker)) {
    const newBefore = before.slice(0, before.length - marker.length);
    const newAfter = after.slice(marker.length);
    return { text: newBefore + selected + newAfter, selectionStart: selStart - marker.length, selectionEnd: selEnd - marker.length };
  }

  const nextSelStart = selStart + marker.length;
  return {
    text: before + wrapped + after,
    selectionStart: selected ? nextSelStart : nextSelStart,
    selectionEnd: selected ? nextSelStart + selected.length : nextSelStart + placeholder.length
  };
}

/**
 * Alterna um prefixo em cada linha da seleção (ex.: `> `, `- `, `1. `, `## `).
 * Se todas as linhas já possuírem o prefixo, ele é removido.
 */
export function toggleLinePrefix(
  text: string,
  selStart: number,
  selEnd: number,
  prefix: string,
  ordered = false
): TextTransform {
  const first = lineRangeOf(text, selStart);
  const last = lineRangeOf(text, selEnd);
  const blockStart = first.start;
  const blockEnd = last.end;
  const block = text.slice(blockStart, blockEnd);
  const lines = block.split('\n');

  const prefixPattern = ordered ? /^\s*\d+\.\s/ : new RegExp(`^\\s?${escapeRegExp(prefix)}`);
  const allPrefixed = lines.every(line => line.trim() === '' || prefixPattern.test(line));

  const updatedLines = lines.map((line, index) => {
    if (line.trim() === '') {
      return line;
    }
    if (allPrefixed) {
      return ordered ? line.replace(/^\s*\d+\.\s/, '') : line.replace(prefixPattern, '');
    }
    const actualPrefix = ordered ? `${index + 1}. ` : prefix;
    return `${actualPrefix}${line.replace(/^\s*(?:\d+\.\s|[-*+]\s|\[[ xX]\]\s|>\s|#{1,6}\s)?/, '')}`;
  });

  const updatedBlock = updatedLines.join('\n');
  const next = text.slice(0, blockStart) + updatedBlock + text.slice(blockEnd);

  return { text: next, selectionStart: blockStart, selectionEnd: blockStart + updatedBlock.length };
}

/**
 * Alterna um marcador de tarefa (`- [ ]` / `- [x]`) em cada linha selecionada.
 */
export function toggleTaskList(text: string, selStart: number, selEnd: number): TextTransform {
  const first = lineRangeOf(text, selStart);
  const last = lineRangeOf(text, selEnd);
  const block = text.slice(first.start, last.end);
  const lines = block.split('\n');

  const taskPattern = /^\s*[-*+]\s\[( |x|X)\]\s/;
  const allTasks = lines.every(line => line.trim() === '' || taskPattern.test(line));

  const updatedLines = lines.map(line => {
    if (line.trim() === '') {
      return line;
    }
    if (allTasks) {
      return line.replace(taskPattern, '');
    }
    const clean = line.replace(/^\s*(?:\d+\.\s|[-*+]\s|\[[ xX]\]\s|>\s|#{1,6}\s)?/, '');
    return `- [ ] ${clean}`;
  });

  const updatedBlock = updatedLines.join('\n');
  const next = text.slice(0, first.start) + updatedBlock + text.slice(last.end);
  return { text: next, selectionStart: first.start, selectionEnd: first.start + updatedBlock.length };
}

/** Insere um bloco de texto na posição do cursor (ou substitui a seleção). */
export function insertBlock(text: string, selStart: number, selEnd: number, block: string, cursorOffset?: number): TextTransform {
  const before = text.slice(0, selStart);
  const after = text.slice(selEnd);
  const needsLeadingNewline = before.length > 0 && !before.endsWith('\n\n') && !before.endsWith('\n');
  const prefix = needsLeadingNewline ? '\n\n' : '';
  const content = prefix + block;
  const next = before + content + after;

  const caret = cursorOffset !== undefined ? selStart + prefix.length + cursorOffset : selStart + content.length;
  return { text: next, selectionStart: caret, selectionEnd: caret };
}

/** Cria um snippet de bloco de código com a linguagem indicada. */
export function codeBlockSnippet(language = ''): string {
  return `\`\`\`${language}\n\n\`\`\`\n`;
}

/** Cria um snippet de tabela Markdown. */
export function tableSnippet(): string {
  return '| Coluna 1 | Coluna 2 | Coluna 3 |\n| --- | --- | --- |\n|  |  |  |\n|  |  |  |\n';
}

/** Cria um snippet de link com o texto selecionado. */
export function linkSnippet(label: string): string {
  return `[${label || 'texto do link'}](https://)`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
