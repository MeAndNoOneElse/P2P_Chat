import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Message, SendMessageRequest } from '../models/message.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class MessageService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getChatMessages(chatId: number): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/messages/chat/${chatId}`);
  }

  sendMessage(request: SendMessageRequest): Observable<Message> {
    return this.http.post<Message>(`${this.apiUrl}/messages`, request);
  }

  pinMessage(messageId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/messages/${messageId}/pin`, {});
  }

  unpinMessage(messageId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/messages/${messageId}/unpin`, {});
  }
}
