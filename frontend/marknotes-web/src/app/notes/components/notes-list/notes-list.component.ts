import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PoButtonModule, PoFieldModule } from '@po-ui/ng-components';

import { NoteSortField, NoteSummary } from '../../models/note.model';

/** Opções de ordenação disponíveis na listagem. */
const SORT_OPTIONS: Array<{ label: string; value: NoteSortField }> = [
  { label: 'Última alteração', value: 'updatedAt' },
  { label: 'Título', value: 'title' },
  { label: 'Criação', value: 'createdAt' }
];

/**
 * Barra lateral com a listagem de notas, busca e ordenação.
 */
@Component({
  selector: 'app-notes-list',
  imports: [FormsModule, PoFieldModule, PoButtonModule],
  templateUrl: './notes-list.component.html',
  styleUrl: './notes-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotesListComponent {
  readonly notes = input.required<NoteSummary[]>();
  readonly selectedId = input<number | null>(null);
  readonly loading = input(false);

  readonly noteSelect = output<NoteSummary>();
  readonly noteCreate = output<void>();
  readonly searchChange = output<string>();
  readonly sortChange = output<NoteSortField>();

  protected readonly sortOptions = SORT_OPTIONS;
  protected searchTerm = '';
  protected sortField: NoteSortField = 'updatedAt';

  protected onSearch(value: string): void {
    this.searchTerm = value ?? '';
    this.searchChange.emit(this.searchTerm.trim());
  }

  protected onSortChange(field: NoteSortField): void {
    this.sortField = field;
    this.sortChange.emit(field);
  }

  protected relativeDate(isoDate: string): string {
    const date = new Date(isoDate);
    const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);

    if (diffMinutes < 1) {
      return 'agora mesmo';
    }
    if (diffMinutes < 60) {
      return `há ${diffMinutes} min`;
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `há ${diffHours}h`;
    }

    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  protected formatDate(isoDate: string): string {
    return new Date(isoDate).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }
}
