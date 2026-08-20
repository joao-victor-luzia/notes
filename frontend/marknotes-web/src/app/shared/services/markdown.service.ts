import { Injectable, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Marked } from 'marked';
import DOMPurify from 'dompurify';

/**
 * Serviço responsável pela conversão de Markdown para HTML seguro,
 * usado na visualização prévia das notas.
 *
 * O HTML é sanitizado com DOMPurify (que preserva checkboxes de tarefas)
 * e então marcado como confiável para o binder [innerHTML] do Angular.
 */
@Injectable({ providedIn: 'root' })
export class MarkdownService {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly parser = new Marked({ gfm: true, breaks: true });

  /** Converte Markdown em HTML sanitizado. */
  render(markdown: string): SafeHtml {
    if (!markdown?.trim()) {
      return this.sanitizer.bypassSecurityTrustHtml('');
    }

    const html = this.parser.parse(markdown) as string;
    const clean = DOMPurify.sanitize(html, {
      ADD_ATTR: ['target', 'rel'],
      FORBID_TAGS: ['style', 'script', 'iframe', 'form'],
      FORBID_ATTR: ['onerror', 'onclick', 'onload']
    });

    return this.sanitizer.bypassSecurityTrustHtml(clean);
  }
}
