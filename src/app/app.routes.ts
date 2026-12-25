import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Juxto · Which AI model fits your task?',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'evaluate',
    title: 'Juxto · Evaluate',
    loadComponent: () => import('./features/evaluate/evaluate').then((m) => m.Evaluate),
  },
  {
    path: 'rubrics',
    title: 'Juxto · Rubrics',
    loadComponent: () => import('./features/rubrics/rubrics').then((m) => m.Rubrics),
  },
  {
    path: 'prompts',
    title: 'Juxto · Prompts',
    loadComponent: () => import('./features/prompts/prompts').then((m) => m.Prompts),
  },
  {
    path: 'stats',
    title: 'Juxto · Stats',
    loadComponent: () => import('./features/stats/stats').then((m) => m.Stats),
  },
  {
    path: 'settings',
    title: 'Juxto · Settings',
    loadComponent: () => import('./features/settings/settings').then((m) => m.Settings),
  },
  {
    path: 'about',
    title: 'Juxto · About',
    loadComponent: () => import('./features/about/about').then((m) => m.About),
  },
  { path: '**', redirectTo: '' },
];
