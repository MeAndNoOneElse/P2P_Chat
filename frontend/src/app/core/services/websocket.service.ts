import { Injectable, signal, OnDestroy } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import { Subject, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class WebsocketService implements OnDestroy {
  private client: Client | null = null;
  private subscriptions = new Map<string, StompSubscription>();
  isConnected = signal(false);

  private messageSubjects = new Map<string, Subject<any>>();
  // Интервалы ожидания подключения (чтобы их можно было отменить)
  private pendingIntervals = new Map<string, ReturnType<typeof setInterval>>();

  constructor(private authService: AuthService) {}

  connect(): void {
    if (this.client?.active) return;

    const token = this.authService.getToken();

    // Строим WebSocket URL: если задан wsUrl — используем его,
    // иначе берём текущий хост и меняем протокол на ws/wss
    const wsBase = environment.wsUrl
      ? environment.wsUrl
      : window.location.origin.replace(/^http/, 'ws');

    this.client = new Client({
      brokerURL: `${wsBase}/ws`,
      connectHeaders: {
        Authorization: `Bearer ${token}`
      },
      reconnectDelay: 3000,
      // Heartbeat: согласуется с сервером (10с) — предотвращает разрыв idle-соединения
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        this.isConnected.set(true);
        console.log('WebSocket connected');
        // Отменяем все ожидающие интервалы
        this.pendingIntervals.forEach((interval) => clearInterval(interval));
        this.pendingIntervals.clear();
        // Восстанавливаем все подписки (и новые, и после реконнекта)
        this.messageSubjects.forEach((subject, topic) => {
          if (!subject.closed && !this.subscriptions.has(topic)) {
            this._doSubscribe(topic);
          }
        });
      },
      onDisconnect: () => {
        this.isConnected.set(false);
        // Сбрасываем STOMP подписки, но сохраняем Subjects для переподписки при реконнекте
        this.subscriptions.clear();
        console.log('WebSocket disconnected');
      },
      onStompError: (frame) => {
        console.error('STOMP error', frame);
      }
    });

    this.client.activate();
  }

  disconnect(): void {
    this.pendingIntervals.forEach(interval => clearInterval(interval));
    this.pendingIntervals.clear();
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.subscriptions.clear();
    this.client?.deactivate();
    this.isConnected.set(false);
  }

  subscribe(topic: string): Observable<any> {
    // Пересоздаём Subject если он был завершён или его нет
    const existing = this.messageSubjects.get(topic);
    if (!existing || existing.closed) {
      this.messageSubjects.set(topic, new Subject<any>());
    }

    if (this.client?.active && !this.subscriptions.has(topic)) {
      this._doSubscribe(topic);
    } else if (!this.client?.active && !this.pendingIntervals.has(topic)) {
      // Ждём подключения через onConnect — не используем интервал
      // Но как fallback оставляем интервал на случай если onConnect уже прошёл
      const checkInterval = setInterval(() => {
        if (this.client?.active) {
          clearInterval(checkInterval);
          this.pendingIntervals.delete(topic);
          if (!this.subscriptions.has(topic)) {
            this._doSubscribe(topic);
          }
        }
      }, 300);
      this.pendingIntervals.set(topic, checkInterval);
    }

    return this.messageSubjects.get(topic)!.asObservable();
  }

  private _doSubscribe(topic: string): void {
    // Убеждаемся что Subject существует и не завершён
    if (!this.messageSubjects.has(topic) || this.messageSubjects.get(topic)!.closed) {
      this.messageSubjects.set(topic, new Subject<any>());
    }
    const sub = this.client!.subscribe(topic, (msg: IMessage) => {
      const subject = this.messageSubjects.get(topic);
      if (subject && !subject.closed) {
        try {
          subject.next(JSON.parse(msg.body));
        } catch (e) {
          console.error('Failed to parse WS message', e);
        }
      }
    });
    this.subscriptions.set(topic, sub);
    console.log('Subscribed to', topic);
  }

  unsubscribe(topic: string): void {
    // Отменяем отложенный интервал
    const interval = this.pendingIntervals.get(topic);
    if (interval) {
      clearInterval(interval);
      this.pendingIntervals.delete(topic);
    }
    // Отписываемся от STOMP, но НЕ завершаем Subject — он может быть переиспользован
    const sub = this.subscriptions.get(topic);
    if (sub) {
      sub.unsubscribe();
      this.subscriptions.delete(topic);
    }
    // Завершаем Subject только при полной отписке
    const subject = this.messageSubjects.get(topic);
    if (subject) {
      subject.complete();
      this.messageSubjects.delete(topic);
    }
  }

  subscribeToCallSignals(chatId: number): void {
    this.subscribe(`/topic/call/${chatId}`);
  }

  send(destination: string, body: any): void {
    if (this.client?.active) {
      this.client.publish({
        destination,
        body: JSON.stringify(body)
      });
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}

