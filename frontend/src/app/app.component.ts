import { Component, OnInit } from '@angular/core';
import { RouterOutlet, Router, NavigationStart } from '@angular/router';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <router-outlet />
  `
})
export class AppComponent implements OnInit {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Если авторизован и браузер пытается уйти назад — возвращаем на /chats
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart && event.navigationTrigger === 'popstate') {
        if (this.authService.isAuthenticated()) {
          // Разрешаем навигацию внутри приложения (между /chats и /join/:id),
          // но блокируем уход на /login через popstate
          const target = event.url;
          if (target === '/login' || target === '/register') {
            this.router.navigate(['/chats'], { replaceUrl: true });
          }
        }
      }
    });
  }
}
