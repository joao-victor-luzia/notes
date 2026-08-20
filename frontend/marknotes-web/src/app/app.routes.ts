import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./notes/pages/notes-page/notes-page.component').then(m => m.NotesPage), pathMatch: 'full' },
  { path: '**', redirectTo: '' }
];
