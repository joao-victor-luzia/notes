/** Representa uma nota retornada pela API. */
export interface Note {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

/** Representa o resumo de uma nota (listagem). */
export interface NoteSummary {
  id: number;
  title: string;
  preview: string;
  createdAt: string;
  updatedAt: string;
}

/** Resultado paginado devolvido pela API. */
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Campos de ordenação suportados pela API. */
export type NoteSortField = 'title' | 'createdAt' | 'updatedAt';

/** Opção de ordenação usada pela listagem. */
export interface NoteSortOption {
  label: string;
  field: NoteSortField;
}

/** Erro amigável extraído de uma falha HTTP. */
export interface ApiError {
  status: number;
  message: string;
}
