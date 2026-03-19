import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Chat } from '../models/chat.model';
@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = `${environment.apiUrl}/chats`;
  activeChat = signal<Chat | null>(null);
  constructor(private http: HttpClient) {}
  getChats(): Observable<Chat[]> {
    return this.http.get<Chat[]>(this.apiUrl);
  }
  getChatById(id: number): Observable<Chat> {
    return this.http.get<Chat>(`${this.apiUrl}/${id}`);
  }
  createOrGetChat(targetUserId: number): Observable<Chat> {
    return this.http.post<Chat>(this.apiUrl, { targetUserId });
  }
  createGroup(data: { title: string, description?: string, type: 'GROUP' | 'CHANNEL' }): Observable<Chat> {
    return this.http.post<Chat>(this.apiUrl, data);
  }
  updateChatSettings(chatId: number, settings: any): Observable<Chat> {
    return this.http.put<Chat>(`${this.apiUrl}/${chatId}`, settings).pipe(
        tap(updated => {
            if (this.activeChat()?.id === chatId) {
                this.activeChat.set(updated);
            }
        })
    );
  }
  addMember(chatId: number, userId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${chatId}/members`, { userId });
  }
  removeMember(chatId: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${chatId}/members/${userId}`);
  }
  updateMemberRole(chatId: number, userId: number, role: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${chatId}/members/${userId}/role`, { role });
  }
  deleteChat(chatId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${chatId}`);
  }
  leaveGroup(chatId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${chatId}/leave`, {});
  }
  getChatAttachments(chatId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${chatId}/attachments`);
  }
  setActiveChat(chat: Chat | null) {
    this.activeChat.set(chat);
  }
}
