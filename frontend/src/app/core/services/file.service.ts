import { Injectable } from '@angular/core';
import { HttpClient, HttpEventType, HttpRequest } from '@angular/common/http';
import { Observable, map, throwError, Subject } from 'rxjs';
import { catchError, retry, finalize } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

import { Attachment } from '../models/message.model';
import { UploadManagerService } from './upload-manager.service';

// Use same backend DTO, slightly different naming in TS
export type FileUploadResponse = Attachment;

export interface UploadProgress {
  progress: number;   // 0-100
  speed: string;      // напр. "1.2 МБ/с"
  done: boolean;
  response?: Attachment;
  error?: string;
}

export interface UploadRetryConfig {
  maxRetries: number;
  retryDelay: number; // ms
  backoffMultiplier: number;
}

@Injectable({ providedIn: 'root' })
export class FileService {
  private apiUrl = environment.apiUrl;
  private uploadCancelledSubject = new Subject<string>(); // trackId
  private defaultRetryConfig: UploadRetryConfig = {
    maxRetries: 3,
    retryDelay: 1000,
    backoffMultiplier: 2
  };

  constructor(
    public http: HttpClient,
    private uploadManager: UploadManagerService
  ) {}

  uploadFile(file: File): Observable<FileUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<FileUploadResponse>(`${this.apiUrl}/files/upload`, formData);
  }

  uploadFileWithProgress(file: File, trackId?: string): Observable<UploadProgress> {
    const formData = new FormData();
    formData.append('file', file);
    const req = new HttpRequest('POST', `${this.apiUrl}/files/upload`, formData, {
      reportProgress: true,
    });

    let startTime = Date.now();
    let lastLoaded = 0;
    let lastTime = startTime;

    return this.http.request(req).pipe(
      map(event => {
        if (event.type === HttpEventType.UploadProgress) {
          const now = Date.now();
          const dt = (now - lastTime) / 1000;
          const dl = (event.loaded - lastLoaded);
          const speedBps = dt > 0 ? dl / dt : 0;
          lastLoaded = event.loaded;
          lastTime = now;
          const progress = event.total ? Math.round(100 * event.loaded / event.total) : 0;

          if (trackId) {
            this.uploadManager.updateJobProgress(trackId, progress, this.formatSpeed(speedBps));
          }

          return { progress, speed: this.formatSpeed(speedBps), done: false };
        }
        if (event.type === HttpEventType.Response) {
          if (trackId) {
            this.uploadManager.completeJob(trackId);
          }
          return { progress: 100, speed: '', done: true, response: event.body as FileUploadResponse };
        }
        return { progress: 0, speed: '', done: false };
      }),
      catchError(err => {
        if (trackId) {
          this.uploadManager.failJob(trackId, err.error?.message || 'Ошибка загрузки');
        }
        return throwError(() => err);
      })
    );
  }

  uploadFileWithRetry(
    file: File,
    trackId?: string,
    config: UploadRetryConfig = this.defaultRetryConfig
  ): Observable<UploadProgress> {
    const formData = new FormData();
    formData.append('file', file);
    const req = new HttpRequest('POST', `${this.apiUrl}/files/upload`, formData, {
      reportProgress: true,
    });

    let startTime = Date.now();
    let lastLoaded = 0;
    let lastTime = startTime;
    let retryCount = 0;

    const attemptUpload = (): Observable<UploadProgress> => {
      return this.http.request(req).pipe(
        map(event => {
          if (event.type === HttpEventType.UploadProgress) {
            if (trackId && this.uploadManager.isJobCancelled(trackId)) {
              throw new Error('Upload cancelled by user');
            }

            const now = Date.now();
            const dt = (now - lastTime) / 1000;
            const dl = (event.loaded - lastLoaded);
            const speedBps = dt > 0 ? dl / dt : 0;
            lastLoaded = event.loaded;
            lastTime = now;
            const progress = event.total ? Math.round(100 * event.loaded / event.total) : 0;

            if (trackId) {
              this.uploadManager.updateJobProgress(trackId, progress, this.formatSpeed(speedBps));
            }

            return { progress, speed: this.formatSpeed(speedBps), done: false };
          }
          if (event.type === HttpEventType.Response) {
            if (trackId) {
              this.uploadManager.completeJob(trackId);
            }
            return { progress: 100, speed: '', done: true, response: event.body as FileUploadResponse };
          }
          return { progress: 0, speed: '', done: false };
        }),
        catchError(err => {
          if (trackId && this.uploadManager.isJobCancelled(trackId)) {
            return throwError(() => new Error('Upload cancelled'));
          }

          if (retryCount < config.maxRetries) {
            retryCount++;
            const delay = config.retryDelay * Math.pow(config.backoffMultiplier, retryCount - 1);
            console.log(`Retry attempt ${retryCount} for ${file.name} in ${delay}ms`);
            return new Observable<UploadProgress>(subscriber => {
              setTimeout(() => {
                attemptUpload().subscribe(subscriber);
              }, delay);
            });
          }

          if (trackId) {
            this.uploadManager.failJob(trackId, err.error?.message || 'Ошибка загрузки после нескольких попыток');
          }
          return throwError(() => err);
        })
      );
    };

    return attemptUpload();
  }

  cancelUpload(trackId: string): void {
    this.uploadManager.cancelJob(trackId);
    this.uploadCancelledSubject.next(trackId);
  }

  isUploadCancelled(trackId: string): Observable<boolean> {
    return this.uploadCancelledSubject.pipe(
      map(id => id === trackId)
    );
  }

  private formatSpeed(bps: number): string {
    if (bps < 1024) return `${bps.toFixed(0)} Б/с`;
    if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(1)} КБ/с`;
    return `${(bps / (1024 * 1024)).toFixed(1)} МБ/с`;
  }

  getMessageType(mimeType: string): 'IMAGE' | 'VIDEO' | 'FILE' {
    if (mimeType.startsWith('image/')) return 'IMAGE';
    if (mimeType.startsWith('video/')) return 'VIDEO';
    return 'FILE';
  }

  /**
   * Скачать файл с дешифровкой (если файл зашифрован на сервере)
   * Сервер вернёт поток зашифрованных данных или расшифрованные
   */
  downloadFile(fileHash: string, fileName: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/files/download/${fileHash}`, {
      responseType: 'blob'
    }).pipe(
      catchError(err => {
        console.error('Download failed:', err);
        return throwError(() => new Error('Ошибка скачивания файла'));
      })
    );
  }

  /**
   * Получить файл как Blob - ВСЕГДА использовать responseType blob!
   * Это гарантирует что браузер НЕ будет парсить content как text/html или text/plain
   */
  getFileAsBlob(fileUrl: string): Observable<Blob> {
    return this.http.get(fileUrl, {
      responseType: 'blob'
    }).pipe(
      catchError(err => {
        console.error('Get file as blob failed:', err);
        return throwError(() => new Error('Ошибка загрузки файла'));
      })
    );
  }
}
