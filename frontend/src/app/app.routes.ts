import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/chats', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'chats',
    loadComponent: () => import('./features/chats/chats-layout.component').then(m => m.ChatsLayoutComponent),
    canActivate: [authGuard]
  },
  {
    path: 'join/:userId',
    loadComponent: () => import('./features/chats/chats-layout.component').then(m => m.ChatsLayoutComponent),
    canActivate: [authGuard]
  },
  { path: '**', redirectTo: '/chats' }
];

