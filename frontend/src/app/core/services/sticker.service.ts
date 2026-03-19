import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Sticker, StickerPack } from '../models/sticker.model';

@Injectable({
  providedIn: 'root'
})
export class StickerService {
  private apiUrl = `${environment.apiUrl}/stickers`;

  constructor(private http: HttpClient) {}

  getAllPacks(): Observable<StickerPack[]> {
    return this.http.get<StickerPack[]>(`${this.apiUrl}/packs`);
  }

  createPack(name: string): Observable<StickerPack> {
    return this.http.post<StickerPack>(`${this.apiUrl}/packs`, null, {
      params: { name }
    });
  }

  addSticker(packId: number, file: File, emoji?: string): Observable<Sticker> {
    const formData = new FormData();
    formData.append('file', file);
    if (emoji) formData.append('emoji', emoji);

    return this.http.post<Sticker>(`${this.apiUrl}/packs/${packId}/stickers`, formData);
  }
}

