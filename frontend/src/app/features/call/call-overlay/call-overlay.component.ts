import {
  Component, AfterViewInit, OnDestroy,
  ElementRef, ViewChild, effect, NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { FormsModule } from '@angular/forms';
import { WebrtcService } from '../../../core/services/webrtc.service';
import { WebrtcGuideComponent } from '../webrtc-guide/webrtc-guide.component';

@Component({
  selector: 'app-call-overlay',
  standalone: true,
  imports: [
    CommonModule, MatButtonModule, MatIconModule, MatCardModule,
    MatTooltipModule, MatMenuModule, MatDividerModule, FormsModule,
    WebrtcGuideComponent,
  ],
  template: `
    <app-webrtc-guide *ngIf="showGuide" (close)="showGuide = false"></app-webrtc-guide>

    <!-- Входящий звонок -->
    <div *ngIf="rtc.callState() === 'incoming'" class="incoming-overlay">
      <mat-card class="incoming-card">
        <div class="avatar">{{ rtc.incomingCall()?.senderUsername?.charAt(0)?.toUpperCase() || '?' }}</div>
        <h2>Входящий {{ rtc.incomingCall()?.callType === 'AUDIO' ? 'аудио' : 'видео' }} звонок</h2>
        <p class="caller-name">{{ rtc.incomingCall()?.senderUsername }}</p>
        <p *ngIf="rtc.mediaError()" class="media-err">
          <mat-icon>error_outline</mat-icon> {{ rtc.mediaError() }}
          <button mat-button color="warn" (click)="showGuide = true">Как разрешить?</button>
        </p>
        <div class="incoming-btns">
          <button class="btn-reject" (click)="rtc.rejectCall()"><mat-icon>call_end</mat-icon></button>
          <button class="btn-accept" (click)="acceptCall()"><mat-icon>call</mat-icon></button>
        </div>
      </mat-card>
    </div>

    <!-- Тост ошибки (только в idle) -->
    <div *ngIf="rtc.mediaError() && rtc.callState() === 'idle' && !toastDismissed"
         class="err-toast" (click)="showGuide = true">
      <mat-icon>mic_off</mat-icon>
      <span>{{ rtc.mediaError() }}</span>
      <button class="toast-x" (click)="$event.stopPropagation(); toastDismissed = true">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <!-- Экран звонка -->
    <div class="call-screen" [style.display]="isActive() ? 'flex' : 'none'">

      <!-- Запрос разрешений -->
      <div *ngIf="rtc.permissionState() === 'requesting'" class="status-msg">
        <mat-icon class="spin">sync</mat-icon> Запрос доступа к устройствам...
      </div>

      <!-- Удалённое видео -->
      <video #remoteVideo autoplay playsinline class="remote-video"></video>

      <!-- Аватар при аудио-звонке -->
      <div *ngIf="!rtc.isVideoCall()" class="audio-info">
        <div class="audio-avatar">{{ remoteInitial }}</div>
        <p>{{ remoteNameStr }}</p>
        <div *ngIf="rtc.callState() === 'calling'" class="dots">
          <span></span><span></span><span></span>
        </div>
      </div>

      <!-- Локальное видео PiP -->
      <video #localVideo autoplay playsinline muted class="local-video"
             [style.display]="(rtc.isVideoCall() && !rtc.isVideoOff()) ? 'block' : 'none'">
      </video>

      <!-- Кнопки управления -->
      <div class="controls">

        <!-- Микрофон -->
        <button class="ctrl" [class.on]="!rtc.isMuted()" [class.off]="rtc.isMuted()"
                (click)="rtc.toggleMute()"
                [matTooltip]="rtc.isMuted() ? 'Включить микрофон' : 'Выключить микрофон'">
          <mat-icon>{{ rtc.isMuted() ? 'mic_off' : 'mic' }}</mat-icon>
        </button>

        <!-- Завершить -->
        <button class="ctrl end" (click)="rtc.endCall()" matTooltip="Завершить">
          <mat-icon>call_end</mat-icon>
        </button>

        <!-- Камера -->
        <button *ngIf="rtc.isVideoCall()" class="ctrl"
                [class.on]="!rtc.isVideoOff()" [class.off]="rtc.isVideoOff()"
                (click)="rtc.toggleVideo()"
                [matTooltip]="rtc.isVideoOff() ? 'Включить камеру' : 'Выключить камеру'">
          <mat-icon>{{ rtc.isVideoOff() ? 'videocam_off' : 'videocam' }}</mat-icon>
        </button>

        <!-- Перевернуть камеру -->
        <button *ngIf="rtc.isVideoCall() && rtc.canSwitchCamera()"
                class="ctrl neutral" (click)="doSwitchCamera()" [disabled]="switching"
                matTooltip="Перевернуть камеру">
          <mat-icon [class.spin]="switching">flip_camera_android</mat-icon>
        </button>

        <!-- Звук -->
        <button class="ctrl" [class.on]="!rtc.isSilent()" [class.off]="rtc.isSilent()"
                [matMenuTriggerFor]="audioMenu" matTooltip="Выход звука">
          <mat-icon>{{ rtc.isSilent() ? 'volume_off' : 'volume_up' }}</mat-icon>
        </button>

        <mat-menu #audioMenu="matMenu">
          <button mat-menu-item (click)="toggleSilent()">
            <mat-icon>{{ rtc.isSilent() ? 'volume_up' : 'volume_off' }}</mat-icon>
            <span>{{ rtc.isSilent() ? 'Включить звук' : 'Выключить звук' }}</span>
          </button>
          <mat-divider></mat-divider>
          <button mat-menu-item *ngFor="let d of rtc.audioOutputs()"
                  (click)="selectOutput(d)"
                  [class.active-out]="rtc.activeOutputId() === d.deviceId">
            <mat-icon>{{ outputIcon(d.label) }}</mat-icon>
            <span>{{ outputLabel(d) }}</span>
          </button>
          <button *ngIf="rtc.audioOutputs().length === 0" mat-menu-item (click)="selectDefaultOut()">
            <mat-icon>volume_up</mat-icon><span>Динамик</span>
          </button>
        </mat-menu>
      </div>

      <!-- Ошибка во время звонка -->
      <div *ngIf="rtc.mediaError() && isActive()" class="call-err">
        <mat-icon>error_outline</mat-icon> {{ rtc.mediaError() }}
      </div>
    </div>
  `,
  styles: [`
    /* Incoming */
    .incoming-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,.75);
      display: flex; align-items: center; justify-content: center; z-index: 2000;
    }
    .incoming-card {
      padding: 28px 24px; text-align: center; border-radius: 20px !important;
      max-width: 300px; width: 90%;
    }
    .avatar {
      width: 80px; height: 80px; border-radius: 50%; background: #3f51b5;
      color: white; font-size: 32px; font-weight: 700; margin: 0 auto 14px;
      display: flex; align-items: center; justify-content: center;
    }
    .incoming-card h2 { margin: 0 0 4px; font-size: 17px; }
    .caller-name { color: #666; margin: 0 0 16px; }
    .media-err { color: #d32f2f; font-size: 13px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; justify-content: center; margin-bottom: 10px; }
    .incoming-btns { display: flex; justify-content: center; gap: 32px; margin-top: 8px; }
    .btn-reject, .btn-accept {
      width: 60px; height: 60px; border-radius: 50%; border: none;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; color: white; box-shadow: 0 3px 12px rgba(0,0,0,.3);
    }
    .btn-reject { background: #e53935; }
    .btn-accept { background: #43a047; }
    .btn-reject mat-icon, .btn-accept mat-icon { font-size: 26px; height: 26px; width: 26px; }

    /* Toast */
    .err-toast {
      position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
      background: #d32f2f; color: white; padding: 10px 14px; border-radius: 10px;
      display: flex; align-items: center; gap: 8px; z-index: 1800;
      font-size: 14px; max-width: 92vw; cursor: pointer;
      box-shadow: 0 3px 12px rgba(0,0,0,.3);
    }
    .toast-x { background: none; border: none; color: white; cursor: pointer; padding: 0; display: flex; }
    .toast-x mat-icon { font-size: 18px; height: 18px; width: 18px; }

    /* Call screen */
    .call-screen {
      position: fixed; inset: 0; background: #111;
      z-index: 1500; flex-direction: column;
      align-items: center; justify-content: center;
    }
    .remote-video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .local-video {
      position: absolute; bottom: 110px; right: 14px;
      width: 120px; height: 160px; border-radius: 12px;
      object-fit: cover; border: 2px solid rgba(255,255,255,.6);
      z-index: 10; background: #222;
    }

    /* Audio info */
    .audio-info {
      position: absolute; display: flex; flex-direction: column;
      align-items: center; gap: 10px; color: white;
    }
    .audio-avatar {
      width: 100px; height: 100px; border-radius: 50%;
      background: #3f51b5; font-size: 40px; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
    }
    .audio-info p { margin: 0; font-size: 17px; }
    .dots { display: flex; gap: 6px; margin-top: 4px; }
    .dots span {
      width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.7);
      animation: dp 1.4s infinite ease-in-out;
    }
    .dots span:nth-child(2) { animation-delay: .2s; }
    .dots span:nth-child(3) { animation-delay: .4s; }
    @keyframes dp { 0%,80%,100% { transform: scale(0); } 40% { transform: scale(1); } }

    /* Controls */
    .controls {
      position: absolute; bottom: 28px; left: 50%; transform: translateX(-50%);
      display: flex; gap: 12px; z-index: 20; align-items: center;
      flex-wrap: wrap; justify-content: center; max-width: calc(100vw - 24px);
    }
    .ctrl {
      width: 56px; height: 56px; border-radius: 50%; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: white; box-shadow: 0 3px 12px rgba(0,0,0,.4);
      transition: transform .1s, filter .1s; outline: none;
    }
    .ctrl:active { transform: scale(.88); }
    .ctrl:disabled { opacity: .45; cursor: default; }
    .ctrl mat-icon { font-size: 22px; height: 22px; width: 22px; pointer-events: none; }
    .on  { background: #43a047; }
    .off { background: #e53935; }
    .neutral { background: rgba(255,255,255,.2); }
    .end { width: 64px; height: 64px; background: #e53935 !important; }
    .end mat-icon { font-size: 28px; height: 28px; width: 28px; }

    ::ng-deep .active-out { background: rgba(63,81,181,.18) !important; font-weight: 600; }

    /* Status */
    .status-msg {
      position: absolute; color: white; display: flex; align-items: center; gap: 8px;
      font-size: 15px; z-index: 30;
    }
    .spin { animation: sp 1s linear infinite; }
    @keyframes sp { to { transform: rotate(360deg); } }

    .call-err {
      position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
      background: rgba(200,0,0,.85); color: white; padding: 7px 16px;
      border-radius: 10px; display: flex; align-items: center; gap: 6px;
      font-size: 13px; z-index: 30; max-width: 92vw;
    }

    @media (max-width: 600px) {
      .controls { gap: 10px; bottom: 18px; }
      .ctrl { width: 48px; height: 48px; }
      .end { width: 56px !important; height: 56px !important; }
      .local-video { width: 88px; height: 118px; bottom: 80px; right: 10px; }
    }
  `],
})
export class CallOverlayComponent implements AfterViewInit, OnDestroy {
  @ViewChild('localVideo')  localRef!:  ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') remoteRef!: ElementRef<HTMLVideoElement>;

  showGuide    = false;
  toastDismissed = false;
  switching    = false;

  private _remoteName    = '';
  private _remoteInitial = '?';

  get remoteNameStr(): string  { return this._remoteName; }
  get remoteInitial(): string  { return this._remoteInitial; }

  constructor(public rtc: WebrtcService, private zone: NgZone) {

    effect(() => {
      const e = this.rtc.mediaError();
      if (e) this.toastDismissed = false;
      if (e && e.includes('HTTP')) this.showGuide = true;
    });

    effect(() => {
      const inc = this.rtc.incomingCall();
      if (inc?.senderUsername) {
        this._remoteName    = inc.senderUsername;
        this._remoteInitial = inc.senderUsername.charAt(0).toUpperCase();
      }
    });

    effect(() => {
      const n = this.rtc.remoteUsername();
      if (n) { this._remoteName = n; this._remoteInitial = n.charAt(0).toUpperCase(); }
    });

    // Локальный стрим → video элемент
    effect(() => {
      const s = this.rtc.localVideo();
      this.zone.runOutsideAngular(() =>
        requestAnimationFrame(() => this.setLocal(s))
      );
    });

    // Удалённый стрим → video элемент
    effect(() => {
      const s = this.rtc.remoteVideo();
      this.zone.runOutsideAngular(() =>
        requestAnimationFrame(() => this.setRemote(s))
      );
    });
  }

  ngAfterViewInit(): void {
    this.setLocal(this.rtc.localVideo());
    this.setRemote(this.rtc.remoteVideo());
  }

  ngOnDestroy(): void {}

  isActive(): boolean {
    const s = this.rtc.callState();
    return s === 'active' || s === 'calling';
  }

  async acceptCall(): Promise<void> { await this.rtc.acceptCall(); }

  async doSwitchCamera(): Promise<void> {
    if (this.switching) return;
    this.switching = true;
    try { await this.rtc.switchCamera(); } finally { this.switching = false; }
  }

  toggleSilent(): void {
    this.rtc.toggleSilent(this.remoteRef?.nativeElement);
  }

  async selectOutput(d: MediaDeviceInfo): Promise<void> {
    await this.rtc.setAudioOutput(d.deviceId, this.remoteRef?.nativeElement);
    const el = this.remoteRef?.nativeElement;
    if (el) { el.muted = false; el.volume = 1; }
  }

  async selectDefaultOut(): Promise<void> {
    await this.rtc.setAudioOutput('default', this.remoteRef?.nativeElement);
    const el = this.remoteRef?.nativeElement;
    if (el) { el.muted = false; el.volume = 1; }
  }

  outputIcon(label: string): string {
    const l = (label || '').toLowerCase();
    if (l.includes('headphone') || l.includes('наушник')) return 'headphones';
    if (l.includes('earpiece')  || l.includes('трубка'))  return 'phone_in_talk';
    if (l.includes('bluetooth')) return 'bluetooth_audio';
    return 'volume_up';
  }

  outputLabel(d: MediaDeviceInfo): string {
    if (!d.label) return 'Динамик';
    const l = d.label.toLowerCase();
    if (l.includes('earpiece') || l.includes('трубка'))   return 'Трубка';
    if (l.includes('headphone') || l.includes('наушник')) return 'Наушники';
    if (l.includes('bluetooth')) return 'Bluetooth';
    if (l.includes('speaker')  || l.includes('динамик'))  return 'Громкоговоритель';
    return d.label;
  }

  // ── Назначение стрима в <video> — без лишних play() вызовов ────────────────

  private setLocal(stream: MediaStream | null): void {
    const el = this.localRef?.nativeElement;
    if (!el) return;
    el.muted = true;
    el.volume = 0;
    if (stream && el.srcObject !== stream) {
      el.srcObject = stream;
    } else if (!stream) {
      el.srcObject = null;
    }
  }

  private setRemote(stream: MediaStream | null): void {
    const el = this.remoteRef?.nativeElement;
    if (!el) return;
    if (stream) {
      el.muted  = this.rtc.isSilent();
      el.volume = this.rtc.isSilent() ? 0 : 1;
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      // Всегда вызываем play() — браузер обработает повторные вызовы
      el.play().catch(() => { /* autoplay policy — не критично */ });
      const oid = this.rtc.activeOutputId();
      if (oid && oid !== 'default' && 'setSinkId' in el) {
        (el as any).setSinkId(oid).catch(() => {});
      }
    } else {
      el.srcObject = null;
    }
  }
}
