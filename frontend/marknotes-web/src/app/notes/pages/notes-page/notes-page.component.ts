import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { PoDialogService, PoNotificationService } from '@po-ui/ng-components';

import { ApiError, Note, NoteSortField, NoteSummary } from '../../models/note.model';
import { NoteApiService, NotePayload } from '../../services/note-api.service';
import { NoteEditorComponent } from '../../components/note-editor/note-editor.component';
import { NotesListComponent } from '../../components/notes-list/notes-list.component';

/**
 * Página principal: orquestra a listagem de notas e o editor,
 * concentrando as chamadas à API e o feedback ao usuário.
 */
@Component({
  selector: 'app-notes-page',
  imports: [NotesListComponent, NoteEditorComponent],
  templateUrl: './notes-page.component.html',
  styleUrl: './notes-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotesPage {
  private readonly api = inject(NoteApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly dialog = inject(PoDialogService);

  private readonly editor = viewChild.required(NoteEditorComponent);

  protected readonly notes = signal<NoteSummary[]>([]);
  protected readonly selectedNote = signal<Note | null>(null);
  protected readonly listLoading = signal(true);
  protected readonly noteLoading = signal(false);
  protected readonly saving = signal(false);

  protected searchTerm = '';
  protected sortField: NoteSortField = 'updatedAt';
  protected sortDescending = true;

  constructor() {
    this.refreshList();
  }

  protected onSearch(term: string): void {
    this.searchTerm = term;
    this.refreshList();
  }

  protected onSortChange(field: NoteSortField): void {
    this.sortField = field;
    this.refreshList();
  }

  protected onCreateNote(): void {
    this.confirmDiscardChanges().then(canProceed => {
      if (canProceed) {
        this.selectNote(this.newDraft());
      }
    });
  }

  protected onSelectNote(summary: NoteSummary): void {
    if (this.selectedNote()?.id === summary.id) {
      return;
    }

    this.confirmDiscardChanges().then(canProceed => {
      if (!canProceed) {
        return;
      }

      this.noteLoading.set(true);
      this.api.getById(summary.id).subscribe({
        next: note => {
          this.selectNote(note);
          this.noteLoading.set(false);
        },
        error: (apiError: ApiError) => {
          this.noteLoading.set(false);
          this.showError(apiError);
        }
      });
    });
  }

  protected onSaveNote(payload: NotePayload): void {
    const current = this.selectedNote();

    this.saving.set(true);

    const request = current && current.id > 0 ? this.api.update(current.id, payload) : this.api.create(payload);

    request.subscribe({
      next: note => {
        this.saving.set(false);
        this.selectNote(note);
        this.notification.success('Nota salva com sucesso.');
        this.refreshList();
      },
      error: (apiError: ApiError) => {
        this.saving.set(false);
        this.showError(apiError);
      }
    });
  }

  protected onDeleteNote(): void {
    const current = this.selectedNote();
    if (!current || current.id <= 0) {
      return;
    }

    this.dialog.confirm({
      title: 'Excluir nota',
      message: `Tem certeza que deseja excluir a nota "${current.title}"? Esta ação não pode ser desfeita.`,
      confirm: () => this.performDelete(current.id),
      cancel: () => undefined
    });
  }

  protected onCopyMarkdown(): void {
    void navigator.clipboard
      .writeText(this.editor().getCurrentContent())
      .then(() => this.notification.success('Markdown copiado para a área de transferência.'))
      .catch(() => this.notification.error('Não foi possível copiar o Markdown.'));
  }

  protected onExportNote(): void {
    const current = this.selectedNote();
    if (!current) {
      return;
    }

    const blob = new Blob([this.editor().getCurrentContent()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = this.fileNameFor(this.editor().getCurrentTitle() || current.title);
    anchor.click();
    URL.revokeObjectURL(url);

    this.notification.success('Nota exportada como arquivo .md.');
  }

  /** Cria um rascunho de nota nova (ainda não persistido). */
  private newDraft(): Note {
    const now = new Date().toISOString();
    return { id: 0, title: '', content: '', createdAt: now, updatedAt: now };
  }

  private performDelete(id: number): void {
    this.saving.set(true);
    this.api.delete(id).subscribe({
      next: () => {
        this.saving.set(false);
        this.selectNote(null);
        this.notification.success('Nota excluída com sucesso.');
        this.refreshList();
      },
      error: (apiError: ApiError) => {
        this.saving.set(false);
        this.showError(apiError);
      }
    });
  }

  private refreshList(): void {
    this.listLoading.set(true);

    this.api.list(this.searchTerm, this.sortField, this.sortDescending).subscribe({
      next: result => {
        this.notes.set(result.items);
        this.listLoading.set(false);
      },
      error: (apiError: ApiError) => {
        this.listLoading.set(false);
        this.showError(apiError);
      }
    });
  }

  private selectNote(note: Note | null): void {
    this.selectedNote.set(note);
    this.editor().loadNote(note);
  }

  private confirmDiscardChanges(): Promise<boolean> {
    return new Promise(resolve => {
      if (!this.editor().hasUnsavedChanges()) {
        resolve(true);
        return;
      }

      this.dialog.confirm({
        title: 'Alterações não salvas',
        message: 'A nota atual possui alterações não salvas. Deseja descartá-las e continuar?',
        confirm: () => resolve(true),
        cancel: () => resolve(false)
      });
    });
  }

  private fileNameFor(title: string): string {
    const normalized = title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${normalized || 'nota'}.md`;
  }

  private showError(apiError: ApiError): void {
    this.notification.error(apiError.message);
  }
}
