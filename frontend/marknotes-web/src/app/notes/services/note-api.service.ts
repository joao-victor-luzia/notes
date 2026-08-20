import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { AppConfig } from '../../core/config/app-config';
import {
  ApiError,
  Note,
  NoteSortField,
  NoteSummary,
  PagedResult
} from '../models/note.model';

/** Payload de criação/atualização de nota. */
export interface NotePayload {
  title: string;
  content: string;
}

/**
 * Serviço responsável pela comunicação com a API de notas.
 * Único ponto do frontend que conhece os endpoints HTTP.
 */
@Injectable({ providedIn: 'root' })
export class NoteApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = AppConfig.apiBaseUrl;

  /** Lista notas com busca opcional, ordenação e paginação. */
  list(search: string, sortBy: NoteSortField, sortDescending: boolean, page = 1): Observable<PagedResult<NoteSummary>> {
    let params = new HttpParams()
      .set('sortBy', sortBy)
      .set('sortDescending', sortDescending)
      .set('page', page)
      .set('pageSize', AppConfig.defaultPageSize);

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http
      .get<PagedResult<NoteSummary>>(`${this.baseUrl}/notes`, { params })
      .pipe(catchError(this.handleError));
  }

  /** Obtém uma nota completa pelo id. */
  getById(id: number): Observable<Note> {
    return this.http
      .get<Note>(`${this.baseUrl}/notes/${id}`)
      .pipe(catchError(this.handleError));
  }

  /** Cria uma nova nota. */
  create(payload: NotePayload): Observable<Note> {
    return this.http
      .post<Note>(`${this.baseUrl}/notes`, payload)
      .pipe(catchError(this.handleError));
  }

  /** Atualiza uma nota existente. */
  update(id: number, payload: NotePayload): Observable<Note> {
    return this.http
      .put<Note>(`${this.baseUrl}/notes/${id}`, payload)
      .pipe(catchError(this.handleError));
  }

  /** Exclui uma nota. */
  delete(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/notes/${id}`)
      .pipe(catchError(this.handleError));
  }

  /** Converte erros HTTP em mensagens amigáveis. */
  private handleError = (error: HttpErrorResponse): Observable<never> => {
    const apiError = this.extractApiError(error);
    return throwError(() => apiError);
  };

  private extractApiError(error: HttpErrorResponse): ApiError {
    const detail =
      (error.error as { detail?: string; title?: string } | null)?.detail ??
      (error.error as { title?: string } | null)?.title;

    let message: string;

    if (error.status === 0) {
      message = 'Não foi possível conectar ao servidor. Verifique se a API está em execução.';
    } else if (detail) {
      message = detail;
    } else if (error.status === 404) {
      message = 'Nota não encontrada.';
    } else if (error.status === 400) {
      message = 'Dados inválidos. Verifique o preenchimento e tente novamente.';
    } else {
      message = 'Ocorreu um erro inesperado. Tente novamente mais tarde.';
    }

    return { status: error.status, message };
  }
}
