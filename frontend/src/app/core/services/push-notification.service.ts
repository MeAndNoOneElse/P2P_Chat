import { Injectable, signal } from '@angular/core';

export type NotifyPermission = 'default' | 'granted' | 'denied';

@Injectable({ providedIn: 'root' })
export class PushNotificationService {
  permission = signal<NotifyPermission>('default');
  messagesEnabled = signal<boolean>(true);

  constructor() {
    this.permission.set((Notification?.permission ?? 'default') as NotifyPermission);
    const m = localStorage.getItem('um-notify-msgs');
    if (m !== null) this.messagesEnabled.set(m === 'true');
  }

  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) return false;
    const result = await Notification.requestPermission();
    this.permission.set(result as NotifyPermission);
    return result === 'granted';
  }

  showMessageNotification(senderName: string, text: string): void {
    if (!this.messagesEnabled() || this.permission() !== 'granted') return;
    this.show(`💬 ${senderName}`, text || 'Новое сообщение', 'message');
  }


  setMessagesEnabled(v: boolean): void {
    this.messagesEnabled.set(v);
    localStorage.setItem('um-notify-msgs', String(v));
  }

  private show(title: string, body: string, tag: string): void {
    if (document.visibilityState === 'visible') return; // страница активна — не нужно
    try {
      new Notification(title, { body, tag, icon: '/favicon.ico', badge: '/favicon.ico' });
    } catch {}
  }
}


