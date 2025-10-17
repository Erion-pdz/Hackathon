import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home/home.page').then(m => m.HomePage), pathMatch: 'full' },
  { path: 'gallery', loadComponent: () => import('./pages/gallery/gallery.page').then(m => m.GalleryPage) },
  { path: 'map', loadComponent: () => import('./pages/map/map.page').then(m => m.MapPage) },
  { path: '**', redirectTo: '' },
];
