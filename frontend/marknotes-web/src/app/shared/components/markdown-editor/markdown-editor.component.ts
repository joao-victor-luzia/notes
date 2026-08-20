import { ChangeDetectionStrategy, Component, ElementRef, forwardRef, inject, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SafeHtml } from '@angular/platform-browser';

import { PoButtonModule } from '@po-ui/ng-components';

import { MarkdownService } from '../../../shared/services/markdown.service';
import {
  codeBlockSnippet,
  insertBlock,
  linkSnippet,
  tableSnippet,
  TextTransform,
  toggleLinePrefix,
  toggleTaskList,
  toggleWrap
} from './markdown-commands';

type EditorViewMode = 'edit' | 'split' | 'preview';

interface ToolbarAction {
  id: string;
  label: string;
  icon: string;
  title: string;
  run: () => void;
}

/**
 * Editor de Markdown com barra de ferramentas, atalhos de teclado e
 * visualização prévia. O conteúdo é sempre Markdown puro, garantindo
 * conversão sem perdas para o formato final `.md`.
 */
@Component({
  selector: 'app-markdown-editor',
  imports: [PoButtonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MarkdownEditorComponent),
      multi: true
    }
  ],
  templateUrl: './markdown-editor.component.html',
  styleUrl: './markdown-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownEditorComponent implements ControlValueAccessor {
  private readonly markdownService = inject(MarkdownService);

  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>('editorTextarea');

  protected value = '';
  protected viewMode = signal<EditorViewMode>('split');

  protected disabled = false;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly viewModes: EditorViewMode[] = ['edit', 'split', 'preview'];

  private readonly shortcutActions: Record<string, () => void> = {
    'ctrl+b': () => this.applyWrap('**', 'texto em negrito'),
    'ctrl+i': () => this.applyWrap('*', 'texto em itálico'),
    'ctrl+e': () => this.applyWrap('`', 'codigo'),
    'ctrl+k': () => this.applyLink(),
    'ctrl+1': () => this.applyLinePrefix('# '),
    'ctrl+2': () => this.applyLinePrefix('## '),
    'ctrl+3': () => this.applyLinePrefix('### '),
    'ctrl+shift+x': () => this.applyWrap('~~', 'texto tachado'),
    'ctrl+shift+7': () => this.applyLinePrefix('1. ', true),
    'ctrl+shift+8': () => this.applyLinePrefix('- '),
    'ctrl+shift+9': () => this.applyLinePrefix('> '),
    'ctrl+shift+t': () => this.applyTaskList(),
    'ctrl+shift+k': () => this.applyCodeBlock()
  };

  protected readonly toolbar: ToolbarAction[][] = [
    [
      { id: 'h1', label: 'H1', icon: '', title: 'Título (Ctrl+1)', run: () => this.applyLinePrefix('# ') },
      { id: 'h2', label: 'H2', icon: '', title: 'Subtítulo (Ctrl+2)', run: () => this.applyLinePrefix('## ') },
      { id: 'h3', label: 'H3', icon: '', title: 'Sub-subtítulo (Ctrl+3)', run: () => this.applyLinePrefix('### ') }
    ],
    [
      { id: 'bold', label: '', icon: 'an an-text-b', title: 'Negrito (Ctrl+B)', run: () => this.applyWrap('**', 'texto em negrito') },
      { id: 'italic', label: '', icon: 'an an-text-italic', title: 'Itálico (Ctrl+I)', run: () => this.applyWrap('*', 'texto em itálico') },
      { id: 'strike', label: '', icon: 'an an-text-strikethrough', title: 'Tachado (Ctrl+Shift+X)', run: () => this.applyWrap('~~', 'texto tachado') },
      { id: 'code', label: '', icon: 'an an-code-simple', title: 'Código inline (Ctrl+E)', run: () => this.applyWrap('`', 'codigo') },
      { id: 'link', label: '', icon: 'an an-link', title: 'Link (Ctrl+K)', run: () => this.applyLink() }
    ],
    [
      { id: 'ul', label: '', icon: 'an an-list-bullets', title: 'Lista não ordenada (Ctrl+Shift+8)', run: () => this.applyLinePrefix('- ') },
      { id: 'ol', label: '', icon: 'an an-list-numbers', title: 'Lista ordenada (Ctrl+Shift+7)', run: () => this.applyLinePrefix('1. ', true) },
      { id: 'task', label: '', icon: 'an an-check-square', title: 'Tarefa / checkbox (Ctrl+Shift+T)', run: () => this.applyTaskList() }
    ],
    [
      { id: 'quote', label: '', icon: 'an an-quotes', title: 'Citação (Ctrl+Shift+9)', run: () => this.applyLinePrefix('> ') },
      { id: 'codeblock', label: '', icon: 'an an-code-block', title: 'Bloco de código (Ctrl+Shift+K)', run: () => this.applyCodeBlock() },
      { id: 'hr', label: '', icon: 'an an-minus', title: 'Separador', run: () => this.applyInsert('---\n') },
      { id: 'table', label: '', icon: 'an an-table', title: 'Tabela', run: () => this.applyInsert(tableSnippet()) }
    ]
  ];

  writeValue(value: string): void {
    this.value = value ?? '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  protected onInput(event: Event): void {
    this.value = (event.target as HTMLTextAreaElement).value;
    this.onChange(this.value);
  }

  protected onBlur(): void {
    this.onTouched();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      this.insertAtCursor('  ');
      return;
    }

    if (!(event.ctrlKey || event.metaKey)) {
      return;
    }

    const isShift = event.shiftKey;
    const key = event.key.toLowerCase();
    const shortcut = isShift ? `ctrl+shift+${key}` : `ctrl+${key}`;

    const action = this.shortcutActions[shortcut];
    if (action) {
      event.preventDefault();
      action();
    }
  }

  protected get renderedPreview(): SafeHtml {
    return this.markdownService.render(this.value);
  }

  protected viewModeIcon(mode: EditorViewMode): string {
    switch (mode) {
      case 'edit':
        return 'an an-pencil-simple';
      case 'split':
        return 'an an-columns';
      case 'preview':
        return 'an an-eye';
    }
  }

  protected setViewMode(mode: EditorViewMode): void {
    this.viewMode.set(mode);
  }

  protected viewModeLabel(mode: EditorViewMode): string {
    switch (mode) {
      case 'edit':
        return 'Somente edição';
      case 'split':
        return 'Edição e prévia';
      case 'preview':
        return 'Somente prévia';
    }
  }

  private applyTransform(transform: TextTransform): void {
    const textarea = this.textarea().nativeElement;
    this.value = transform.text;
    this.onChange(this.value);

    queueMicrotask(() => {
      textarea.focus();
      textarea.setSelectionRange(transform.selectionStart, transform.selectionEnd);
    });
  }

  private selection(): { start: number; end: number } {
    const textarea = this.textarea().nativeElement;
    return { start: textarea.selectionStart, end: textarea.selectionEnd };
  }

  private applyWrap(marker: string, placeholder: string): void {
    if (this.viewMode() === 'preview') {
      return;
    }
    const { start, end } = this.selection();
    this.applyTransform(toggleWrap(this.value, start, end, marker, placeholder));
  }

  private applyLinePrefix(prefix: string, ordered = false): void {
    if (this.viewMode() === 'preview') {
      return;
    }
    const { start, end } = this.selection();
    this.applyTransform(toggleLinePrefix(this.value, start, end, prefix, ordered));
  }

  private applyTaskList(): void {
    if (this.viewMode() === 'preview') {
      return;
    }
    const { start, end } = this.selection();
    this.applyTransform(toggleTaskList(this.value, start, end));
  }

  private applyLink(): void {
    if (this.viewMode() === 'preview') {
      return;
    }
    const { start, end } = this.selection();
    const selected = this.value.slice(start, end);
    const snippet = linkSnippet(selected);
    this.applyTransform(insertBlock(this.value, start, end, snippet, snippet.length - 1));
  }

  private applyCodeBlock(): void {
    if (this.viewMode() === 'preview') {
      return;
    }
    const { start, end } = this.selection();
    const snippet = codeBlockSnippet();
    this.applyTransform(insertBlock(this.value, start, end, snippet, snippet.indexOf('\n\n')));
  }

  private applyInsert(snippet: string): void {
    if (this.viewMode() === 'preview') {
      return;
    }
    const { start, end } = this.selection();
    this.applyTransform(insertBlock(this.value, start, end, snippet));
  }

  private insertAtCursor(text: string): void {
    const { start, end } = this.selection();
    const next = this.value.slice(0, start) + text + this.value.slice(end);
    this.applyTransform({ text: next, selectionStart: start + text.length, selectionEnd: start + text.length });
  }
}
