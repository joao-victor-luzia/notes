import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PoButtonModule, PoFieldModule } from '@po-ui/ng-components';

import { MarkdownEditorComponent } from '../../../shared/components/markdown-editor/markdown-editor.component';
import { Note } from '../../models/note.model';

/**
 * Painel de edição de uma nota: título, editor de Markdown e ações
 * (salvar, excluir, exportar e copiar Markdown).
 */
@Component({
  selector: 'app-note-editor',
  imports: [FormsModule, PoFieldModule, PoButtonModule, MarkdownEditorComponent],
  templateUrl: './note-editor.component.html',
  styleUrl: './note-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NoteEditorComponent {
  readonly note = input<Note | null>(null);
  readonly saving = input(false);
  readonly loading = input(false);

  readonly save = output<{ title: string; content: string }>();
  readonly delete = output<void>();
  readonly markdownCopy = output<string>();
  readonly markdownExport = output<void>();

  protected title = signal('');
  protected content = signal('');

  /** Snapshot da nota carregada, para detectar alterações não salvas. */
  private loadedSnapshot = signal('');

  protected readonly isDirty = computed(() => {
    if (!this.note()) {
      return false;
    }
    return this.currentMarkdown() !== this.loadedSnapshot();
  });

  protected readonly isNewNote = computed(() => (this.note()?.id ?? 0) === 0);

  protected readonly canSave = computed(() => this.title().trim().length > 0 && this.isDirty() && !this.saving());

  /** Indica se o editor possui alterações não salvas. */
  hasUnsavedChanges(): boolean {
    return this.isDirty();
  }

  /** Conteúdo Markdown atual do editor. */
  getCurrentContent(): string {
    return this.content();
  }

  /** Título atual do editor. */
  getCurrentTitle(): string {
    return this.title().trim();
  }

  /** Carrega a nota informada no editor. */
  loadNote(note: Note | null): void {
    this.title.set(note?.title ?? '');
    this.content.set(note?.content ?? '');
    this.loadedSnapshot.set(this.currentMarkdown());
  }

  /** Marca o editor como sem alterações (após salvar). */
  markSaved(): void {
    this.loadedSnapshot.set(this.currentMarkdown());
  }

  protected onTitleChange(value: string): void {
    this.title.set(value ?? '');
  }

  protected onContentChange(value: string): void {
    this.content.set(value ?? '');
  }

  protected onSave(): void {
    if (!this.canSave()) {
      return;
    }
    this.save.emit({ title: this.title().trim(), content: this.content() });
  }

  protected onDelete(): void {
    this.delete.emit();
  }

  protected onCopyMarkdown(): void {
    this.markdownCopy.emit(this.content());
  }

  protected onExport(): void {
    this.markdownExport.emit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      this.onSave();
    }
  }

  protected formatDate(isoDate: string): string {
    return new Date(isoDate).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }

  private currentMarkdown(): string {
    return JSON.stringify({ title: this.title().trim(), content: this.content() });
  }
}
