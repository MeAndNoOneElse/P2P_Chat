import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

type Browser = 'chrome' | 'edge' | 'yandex' | 'firefox' | 'other';

@Component({
  selector: 'app-webrtc-guide',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="guide-overlay" (click)="onOverlayClick($event)">
      <div class="guide-card">

        <!-- Header -->
        <div class="guide-header">
          <mat-icon class="header-icon">mic_off</mat-icon>
          <div class="header-text">
            <h2>Нет доступа к микрофону и камере</h2>
            <p>Браузер блокирует доступ к устройствам на HTTP-сайтах.<br>
               Выберите ваш браузер и следуйте инструкции.</p>
          </div>
          <button mat-icon-button class="close-btn" (click)="close.emit()" matTooltip="Закрыть">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <!-- Browser tabs -->
        <div class="browser-tabs">
          <button *ngFor="let b of browsers"
                  class="browser-tab"
                  [class.active]="activeBrowser === b.id"
                  (click)="activeBrowser = b.id">
            <img *ngIf="b.icon" [src]="b.icon" [alt]="b.name" class="browser-icon"
                 onerror="this.style.display='none'">
            <mat-icon *ngIf="!b.icon">public</mat-icon>
            <span>{{ b.name }}</span>
          </button>
        </div>

        <!-- ── Chrome ── -->
        <div *ngIf="activeBrowser === 'chrome'" class="guide-body">
          <div class="method-title"><mat-icon>flag</mat-icon> Метод: флаг в настройках Chrome</div>
          <ol class="steps">
            <li>
              <span class="step-num">1</span>
              <div>
                Скопируйте и вставьте в <strong>адресную строку</strong> Chrome:
                <div class="copy-row">
                  <code class="flag-url">chrome://flags/#unsafely-treat-insecure-origin-as-secure</code>
                </div>
              </div>
            </li>
            <li>
              <span class="step-num">2</span>
              <div>
                Найдите <strong>«Insecure origins treated as secure»</strong>. Вставьте адрес сайта:
                <div class="copy-row">
                  <code>{{ origin }}</code>
                </div>
              </div>
            </li>
            <li><span class="step-num">3</span><div>Переключите в <strong class="green">Enabled</strong></div></li>
            <li><span class="step-num">4</span><div>Нажмите <strong>Relaunch</strong> — Chrome перезапустится</div></li>
            <li><span class="step-num">5</span><div>Вернитесь на сайт и позвоните снова</div></li>
          </ol>
        </div>

        <!-- ── Edge ── -->
        <div *ngIf="activeBrowser === 'edge'" class="guide-body">
          <div class="method-title"><mat-icon>flag</mat-icon> Метод: флаг в настройках Edge</div>
          <ol class="steps">
            <li>
              <span class="step-num">1</span>
              <div>
                Откройте в <strong>адресной строке</strong> Edge:
                <div class="copy-row">
                  <code class="flag-url">edge://flags/#unsafely-treat-insecure-origin-as-secure</code>
                </div>
              </div>
            </li>
            <li>
              <span class="step-num">2</span>
              <div>
                Вставьте адрес сайта в поле <strong>«Insecure origins treated as secure»</strong>:
                <div class="copy-row">
                  <code>{{ origin }}</code>
                </div>
              </div>
            </li>
            <li><span class="step-num">3</span><div>Переключите в <strong class="green">Enabled</strong></div></li>
            <li><span class="step-num">4</span><div>Нажмите <strong>Restart</strong> — Edge перезапустится</div></li>
            <li><span class="step-num">5</span><div>Вернитесь на сайт и позвоните снова</div></li>
          </ol>
        </div>

        <!-- ── Yandex ── -->
        <div *ngIf="activeBrowser === 'yandex'" class="guide-body">
          <div class="method-title"><mat-icon>flag</mat-icon> Метод: флаг в Яндекс Браузере</div>
          <ol class="steps">
            <li>
              <span class="step-num">1</span>
              <div>
                Откройте в <strong>адресной строке</strong>:
                <div class="copy-row">
                  <code class="flag-url">browser://flags/#unsafely-treat-insecure-origin-as-secure</code>
                </div>
              </div>
            </li>
            <li>
              <span class="step-num">2</span>
              <div>
                Найдите <strong>«Insecure origins treated as secure»</strong> и вставьте:
                <div class="copy-row">
                  <code>{{ origin }}</code>
                </div>
              </div>
            </li>
            <li><span class="step-num">3</span><div>Переключите в <strong class="green">Enabled</strong></div></li>
            <li><span class="step-num">4</span><div>Нажмите <strong>Relaunch</strong></div></li>
            <li><span class="step-num">5</span><div>Вернитесь на сайт и позвоните снова</div></li>
          </ol>
        </div>

        <!-- ── Firefox ── -->
        <div *ngIf="activeBrowser === 'firefox'" class="guide-body">
          <div class="method-title"><mat-icon>settings</mat-icon> Метод: настройка в about:config</div>
          <ol class="steps">
            <li>
              <span class="step-num">1</span>
              <div>
                Введите в адресной строке Firefox:
                <div class="copy-row">
                  <code class="flag-url">about:config</code>
                </div>
                Нажмите <strong>«Принять риск и продолжить»</strong>
              </div>
            </li>
            <li>
              <span class="step-num">2</span>
              <div>
                Найдите и включите (<strong class="green">true</strong>):
                <div class="copy-row">
                  <code>media.devices.insecure.enabled</code>
                </div>
              </div>
            </li>
            <li>
              <span class="step-num">3</span>
              <div>
                Также найдите и включите:
                <div class="copy-row">
                  <code>media.getusermedia.insecure.enabled</code>
                  <button mat-stroked-button (click)="copy('media.getusermedia.insecure.enabled')">
                    <mat-icon>content_copy</mat-icon>
                  </button>
                </div>
              </div>
            </li>
            <li><span class="step-num">4</span><div>Перезагрузите вкладку и попробуйте снова</div></li>
          </ol>
        </div>

        <!-- ── Other ── -->
        <div *ngIf="activeBrowser === 'other'" class="guide-body">
          <div class="method-title"><mat-icon>help_outline</mat-icon> Другой браузер</div>
          <div class="note-box">
            <mat-icon>info</mat-icon>
            WebRTC работает только в <strong>безопасном контексте</strong>.
            Рекомендуем <strong>Chrome</strong> или <strong>Edge</strong> — там настройка проще всего.
          </div>
          <ol class="steps">
            <li><span class="step-num">1</span><div>Установите <strong>Google Chrome</strong> или <strong>Microsoft Edge</strong></div></li>
            <li><span class="step-num">2</span><div>Выберите браузер выше и следуйте инструкции</div></li>
          </ol>
        </div>

        <!-- Footer -->
        <div class="guide-footer">
          <div class="footer-note">
            <mat-icon>lock_open</mat-icon>
            Настройки применяются <strong>только к этому сайту</strong>.
          </div>
          <button mat-flat-button color="primary" (click)="close.emit()">
            <mat-icon>check</mat-icon> Понятно, попробую
          </button>
        </div>

        <!-- Copied toast -->
        <div *ngIf="copied" class="copied-toast">
          <mat-icon>check_circle</mat-icon> Скопировано!
        </div>

      </div>
    </div>
  `,
  styles: [`
    .guide-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,.6);
      display: flex; align-items: center; justify-content: center;
      z-index: 3000; padding: 16px;
    }
    .guide-card {
      background: white; border-radius: 16px;
      width: 100%; max-width: 640px; max-height: 90vh; overflow-y: auto;
      box-shadow: 0 24px 48px rgba(0,0,0,.3);
      position: relative; display: flex; flex-direction: column;
    }
    .guide-header {
      display: flex; align-items: flex-start; gap: 12px;
      padding: 20px 20px 16px;
      background: linear-gradient(135deg, #d32f2f, #b71c1c);
      color: white; border-radius: 16px 16px 0 0;
      position: sticky; top: 0; z-index: 1;
    }
    .header-icon { font-size: 32px; height: 32px; width: 32px; flex-shrink: 0; margin-top: 2px; }
    .header-text { flex: 1; }
    .header-text h2 { margin: 0 0 4px; font-size: 17px; font-weight: 600; }
    .header-text p { margin: 0; font-size: 13px; opacity: .9; line-height: 1.5; }
    .close-btn { color: white !important; flex-shrink: 0; }

    .browser-tabs {
      display: flex; gap: 4px; padding: 12px 16px 0;
      border-bottom: 2px solid #e0e0e0; overflow-x: auto; background: white;
      position: sticky; top: 76px; z-index: 1;
    }
    .browser-tab {
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      padding: 8px 14px; border: 2px solid transparent;
      border-radius: 8px 8px 0 0; background: #f5f5f5;
      cursor: pointer; font-size: 12px; font-weight: 500; color: #555;
      transition: all .2s; white-space: nowrap; margin-bottom: -2px;
    }
    .browser-tab:hover { background: #e8eaf6; color: #3f51b5; }
    .browser-tab.active {
      background: white; border-color: #e0e0e0; border-bottom-color: white;
      color: #3f51b5; font-weight: 600;
    }
    .browser-icon { width: 24px; height: 24px; object-fit: contain; }

    .guide-body { padding: 20px; }
    .method-title {
      display: flex; align-items: center; gap: 8px;
      font-weight: 600; color: #3f51b5; margin-bottom: 16px; font-size: 15px;
    }
    .steps { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 14px; }
    .steps li { display: flex; align-items: flex-start; gap: 12px; font-size: 14px; line-height: 1.5; }
    .step-num {
      width: 24px; height: 24px; border-radius: 50%;
      background: #3f51b5; color: white;
      display: flex; align-items: center; justify-content: center;
      font-size: 12px; font-weight: 700; flex-shrink: 0; margin-top: 1px;
    }
    .copy-row {
      display: flex; align-items: center; gap: 8px;
      margin: 6px 0; flex-wrap: wrap;
    }
    code {
      background: #f5f5f5; border: 1px solid #ddd;
      padding: 4px 8px; border-radius: 4px;
      font-size: 12px; font-family: monospace;
      word-break: break-all; flex: 1; min-width: 0;
    }
    .flag-url { color: #1565c0; }
    .cmd { font-size: 11px; }
    .copy-row button { flex-shrink: 0; font-size: 12px; height: 32px; }
    .hint { display: block; font-size: 12px; color: #e65100; margin-top: 4px; }
    .green { color: #2e7d32; }

    .alt-method {
      margin-top: 16px; padding: 12px;
      background: #e8f5e9; border-radius: 8px;
      font-size: 13px; display: flex; flex-direction: column; gap: 8px;
    }
    .alt-method mat-icon { color: #2e7d32; }

    .note-box {
      display: flex; align-items: flex-start; gap: 8px;
      background: #e3f2fd; border-radius: 8px;
      padding: 12px; font-size: 13px; margin-bottom: 16px; line-height: 1.5;
    }
    .note-box mat-icon { color: #1565c0; flex-shrink: 0; }

    .guide-footer {
      padding: 16px 20px; border-top: 1px solid #e0e0e0;
      display: flex; align-items: center; justify-content: space-between;
      gap: 12px; flex-wrap: wrap;
      background: #fafafa; border-radius: 0 0 16px 16px;
      position: sticky; bottom: 0;
    }
    .footer-note {
      display: flex; align-items: center; gap: 6px;
      font-size: 12px; color: #666; flex: 1;
    }
    .footer-note mat-icon { font-size: 16px; height: 16px; width: 16px; color: #4caf50; }

    .copied-toast {
      position: absolute; bottom: 72px; left: 50%; transform: translateX(-50%);
      background: #2e7d32; color: white; padding: 8px 16px; border-radius: 20px;
      display: flex; align-items: center; gap: 6px; font-size: 13px;
      animation: fadeInOut 2s forwards; pointer-events: none;
    }
    @keyframes fadeInOut {
      0%   { opacity: 0; transform: translateX(-50%) translateY(8px); }
      15%  { opacity: 1; transform: translateX(-50%) translateY(0); }
      75%  { opacity: 1; }
      100% { opacity: 0; }
    }
    @media (max-width: 480px) {
      .guide-header { padding: 14px; }
      .guide-body { padding: 14px; }
      .browser-tab { padding: 6px 8px; font-size: 11px; }
    }
  `]
})
export class WebrtcGuideComponent implements OnInit {
  @Output() close = new EventEmitter<void>();

  activeBrowser: Browser = 'chrome';
  origin = window.location.origin;
  copied = false;

  get chromeCmdLine(): string {
    return `chrome.exe --unsafely-treat-insecure-origin-as-secure=${this.origin} --user-data-dir=%TEMP%\\umchat`;
  }
  get edgeCmdLine(): string {
    return `msedge.exe --unsafely-treat-insecure-origin-as-secure=${this.origin} --user-data-dir=%TEMP%\\umchat`;
  }

  browsers = [
    { id: 'chrome'  as Browser, name: 'Chrome',  icon: 'assets/icons/chrome.png'  },
    { id: 'edge'    as Browser, name: 'Edge',     icon: 'assets/icons/edge.png'    },
    { id: 'yandex'  as Browser, name: 'Яндекс',  icon: 'assets/icons/yandex.png'  },
    { id: 'firefox' as Browser, name: 'Firefox',  icon: 'assets/icons/firefox.png' },
    { id: 'other'   as Browser, name: 'Другой',   icon: ''                         },
  ];

  ngOnInit(): void {
    this.activeBrowser = this.detectBrowser();
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text).then(() => {
      this.showCopied();
    }).catch(() => {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      this.showCopied();
    });
  }

  onOverlayClick(e: MouseEvent): void {
    if ((e.target as HTMLElement).classList.contains('guide-overlay')) {
      this.close.emit();
    }
  }

  private showCopied(): void {
    this.copied = true;
    setTimeout(() => this.copied = false, 2000);
  }

  private detectBrowser(): Browser {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('yabrowser') || ua.includes('yaapp')) return 'yandex';
    if (ua.includes('edg/') || ua.includes('edge/'))      return 'edge';
    if (ua.includes('firefox'))                            return 'firefox';
    if (ua.includes('chrome'))                             return 'chrome';
    return 'other';
  }
}
