import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { ThemeService } from '../../core/services/theme.service';
import { PushNotificationService } from '../../core/services/push-notification.service';

@Component({
  selector: 'app-settings-panel',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatSlideToggleModule, MatDividerModule],
  template: `
    <div class="settings-overlay" (click)="onOverlay($event)">
      <div class="settings-panel">
        <div class="panel-header">
          <mat-icon>settings</mat-icon>
          <span>Настройки</span>
          <button mat-icon-button (click)="closed.emit()"><mat-icon>close</mat-icon></button>
        </div>

        <!-- Тема -->
        <div class="section">
          <div class="section-title"><mat-icon>palette</mat-icon> Тема оформления</div>
          <div class="theme-grid">
            <button class="theme-btn" [class.active]="theme.currentTheme() === 'light'"
                    (click)="theme.setTheme('light')">
              <div class="theme-preview light-prev"></div>
              <span>Светлая</span>
            </button>
            <button class="theme-btn" [class.active]="theme.currentTheme() === 'dark'"
                    (click)="theme.setTheme('dark')">
              <div class="theme-preview dark-prev"></div>
              <span>Тёмная</span>
            </button>
            <button class="theme-btn" [class.active]="theme.currentTheme() === 'green'"
                    (click)="theme.setTheme('green')">
              <div class="theme-preview green-prev"></div>
              <span>Зелёная</span>
            </button>
          </div>
        </div>

        <mat-divider></mat-divider>

        <!-- Уведомления -->
        <div class="section">
          <div class="section-title"><mat-icon>notifications</mat-icon> Уведомления</div>

          <div *ngIf="push.permission() === 'default'" class="notify-request">
            <p>Разрешите уведомления, чтобы узнавать о новых сообщениях.</p>
            <button mat-flat-button color="primary" (click)="requestPermission()">
              <mat-icon>notifications_active</mat-icon> Разрешить
            </button>
          </div>

          <div *ngIf="push.permission() === 'denied'" class="notify-denied">
            <mat-icon>notifications_off</mat-icon>
            <span>Заблокированы в браузере. Нажмите 🔒 в адресной строке → Уведомления → Разрешить.</span>
          </div>

          <div *ngIf="push.permission() === 'granted'" class="toggles">
            <div class="toggle-row">
              <div class="toggle-label"><mat-icon>chat_bubble</mat-icon><span>Сообщения</span></div>
              <mat-slide-toggle [checked]="push.messagesEnabled()"
                                (change)="push.setMessagesEnabled($event.checked)"></mat-slide-toggle>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,.45);
      z-index: 900; display: flex; justify-content: flex-start;
    }
    .settings-panel {
      width: 300px; max-width: 92vw; height: 100%;
      background: var(--surface, white);
      box-shadow: 4px 0 24px rgba(0,0,0,.25);
      display: flex; flex-direction: column;
      animation: slideIn .22s ease; overflow-y: auto;
    }
    @keyframes slideIn { from { transform: translateX(-100%); } }
    .panel-header {
      display: flex; align-items: center; gap: 10px;
      padding: 0 8px 0 16px; height: 60px;
      background: var(--accent, #3f51b5); color: white; flex-shrink: 0;
    }
    .panel-header span { flex: 1; font-size: 17px; font-weight: 600; }
    .panel-header button { color: white !important; }
    .section { padding: 16px; }
    .section-title {
      display: flex; align-items: center; gap: 8px;
      font-size: 12px; font-weight: 700; color: var(--accent, #3f51b5);
      text-transform: uppercase; letter-spacing: .6px; margin-bottom: 14px;
    }
    .section-title mat-icon { font-size: 17px; height: 17px; width: 17px; }
    .theme-grid { display: flex; gap: 8px; }
    .theme-btn {
      flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px;
      border: 2px solid #e0e0e0; border-radius: 10px; padding: 8px 4px;
      background: none; cursor: pointer; transition: border-color .18s;
      font-size: 12px; color: var(--text, #333);
    }
    .theme-btn.active { border-color: var(--accent, #3f51b5); box-shadow: 0 0 0 2px var(--accent,#3f51b5)33; }
    .theme-preview { width: 46px; height: 30px; border-radius: 5px; border: 1px solid #ddd; }
    .light-prev { background: linear-gradient(135deg,#f0f2f5 50%,#3f51b5 50%); }
    .dark-prev  { background: linear-gradient(135deg,#1a1a2e 50%,#7c4dff 50%); }
    .green-prev { background: linear-gradient(135deg,#1b2e1b 50%,#2e7d32 50%); }
    .notify-request { background: #e8f5e9; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
    .notify-request p { font-size: 13px; color: #444; margin: 0; line-height: 1.5; }
    .notify-denied { display: flex; align-items: flex-start; gap: 8px; background: #fce4ec; border-radius: 10px; padding: 12px; font-size: 13px; color: #c62828; line-height: 1.5; }
    .notify-denied mat-icon { color: #c62828; flex-shrink: 0; }
    .toggles { display: flex; flex-direction: column; gap: 4px; }
    .toggle-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f0f0f0; }
    .toggle-row:last-child { border-bottom: none; }
    .toggle-label { display: flex; align-items: center; gap: 10px; font-size: 14px; color: var(--text,#333); }
    .toggle-label mat-icon { color: #888; font-size: 20px; height: 20px; width: 20px; }
  `]
})
export class SettingsPanelComponent {
  @Output() closed = new EventEmitter<void>();

  constructor(public theme: ThemeService, public push: PushNotificationService) {}

  async requestPermission(): Promise<void> {
    await this.push.requestPermission();
  }

  onOverlay(e: MouseEvent): void {
    if ((e.target as HTMLElement).classList.contains('settings-overlay')) {
      this.closed.emit();
    }
  }
}

