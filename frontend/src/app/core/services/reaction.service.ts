import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Reaction {
  emoji: string;
  count: number;
  userIds: number[];
}

@Injectable({ providedIn: 'root' })
export class ReactionService {
  private api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  toggle(messageId: number, emoji: string): Observable<Reaction[]> {
    return this.http.post<Reaction[]>(`${this.api}/reactions/${messageId}`, { emoji });
  }
}

