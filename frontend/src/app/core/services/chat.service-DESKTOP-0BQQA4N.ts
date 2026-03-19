import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Chat, CreateChatRequest, ChatSettings } from '../models/chat.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private apiUrl = environment.apiUrl;

  activeChat = signal<Chat | null>(null);
  chats = signal<Chat[]>([]);

  constructor(private http: HttpClient) {}

  getChats(): Observable<Chat[]> {
    return this.http.get<Chat[]>(`${this.apiUrl}/chats`);
  }

  createOrGetChat(targetUserId: number): Observable<Chat> {
    return this.http.post<Chat>(`${this.apiUrl}/chats`, { targetUserId });
  }

  getChatById(chatId: number): Observable<Chat> {
    return this.http.get<Chat>(`${this.apiUrl}/chats/${chatId}`);
  }

  setActiveChat(chat: Chat | null): void {
    this.activeChat.set(chat);
  }

  createGroup(data: { title: string, description?: string, type: 'GROUP' | 'CHANNEL' }): Observable<Chat> {
    return this.http.post<Chat>(`${this.apiUrl}/chats`, data);
  }

  addMember(chatId: number, userId: number): Observable<Chat> {
    return this.http.post<Chat>(`${this.apiUrl}/chats/${chatId}/members`, { targetUserId: userId });
  }

  updateChatSettings(chatId: number, settings: ChatSettings): Observable<Chat> {
    return this.http.put<Chat>(`${this.apiUrl}/${chatId}/settings`, settings);
  }

  getChatAttachments(chatId: number, type?: string): Observable<any[]> {
    const params: any = {};
    if (type) params.type = type;
    return this.http.get<any[]>(`${this.apiUrl}/chats/${chatId}/attachments`, { params });
  }

  updateMemberRole(chatId: number, userId: number, role: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/chats/${chatId}/members/${userId}/role`, {}, { params: { role } });
  }
}
