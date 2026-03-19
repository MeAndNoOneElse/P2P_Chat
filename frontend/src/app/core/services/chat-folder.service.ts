import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatFolder, CreateFolderRequest } from '../models/chat-folder.model';

@Injectable({
  providedIn: 'root'
})
export class ChatFolderService {
  private apiUrl = `${environment.apiUrl}/folders`;

  constructor(private http: HttpClient) {}

  getUserFolders(): Observable<ChatFolder[]> {
    return this.http.get<ChatFolder[]>(this.apiUrl);
  }

  createFolder(request: CreateFolderRequest): Observable<ChatFolder> {
    return this.http.post<ChatFolder>(this.apiUrl, request);
  }

  deleteFolder(folderId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${folderId}`);
  }

  updateFolderChats(folderId: number, chatIds: number[]): Observable<ChatFolder> {
    return this.http.put<ChatFolder>(`${this.apiUrl}/${folderId}/chats`, chatIds);
  }
}

