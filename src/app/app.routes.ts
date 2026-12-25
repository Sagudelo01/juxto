import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    data: { titleKey: 'nav.home' },
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'evaluate',
    data: { titleKey: 'nav.evaluate' },
    loadComponent: () => import('./features/evaluate/evaluate').then((m) => m.Evaluate),
  },
  {
    path: 'rubrics',
    data: { titleKey: 'nav.rubrics' },
    loadComponent: () => import('./features/rubrics/rubrics').then((m) => m.Rubrics),
  },
  {
    path: 'prompts',
    data: { titleKey: 'nav.prompts' },
    loadComponent: () => import('./features/prompts/prompts').then((m) => m.Prompts),
  },
  {
    path: 'stats',
    data: { titleKey: 'nav.stats' },
    loadComponent: () => import('./features/stats/stats').then((m) => m.Stats),
  },
  {
    path: 'settings',
    data: { titleKey: 'nav.settings' },
    loadComponent: () => import('./features/settings/settings').then((m) => m.Settings),
  },
  {
    path: 'about',
    data: { titleKey: 'nav.about' },
    loadComponent: () => import('./features/about/about').then((m) => m.About),
  },
  { path: '**', redirectTo: '' },
];
