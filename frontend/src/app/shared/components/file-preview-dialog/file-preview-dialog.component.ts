import { Component, Inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FilePreviewService, FileMetadata, FilePreviewType } from '../../../core/services/file-preview.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-file-preview-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatProgressBarModule, MatListModule, MatTooltipModule,
    MatTabsModule, MatProgressSpinnerModule
  ],
  template: `
    <div class="file-preview-container">
      <div class="preview-header">
        <h2>{{ metadata?.name }}</h2>
        <button mat-icon-button (click)="dialogRef.close()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- Preview Content -->
      <div class="preview-content" [class.loading]="isLoading">
        <mat-spinner *ngIf="isLoading" diameter="60"></mat-spinner>

        <!-- IMAGE -->
        <img *ngIf="metadata?.type === 'IMAGE' && previewUrl" 
             [src]="previewUrl" alt="Image preview" class="preview-image">

        <!-- VIDEO -->
        <video *ngIf="metadata?.type === 'VIDEO' && previewUrl" 
               [src]="previewUrl" controls class="preview-video"></video>

        <!-- AUDIO -->
        <div *ngIf="metadata?.type === 'AUDIO'" class="audio-player">
          <mat-icon class="audio-icon">audiotrack</mat-icon>
          <audio *ngIf="previewUrl" [src]="previewUrl" controls class="preview-audio"></audio>
          <div class="audio-info" *ngIf="metadata && metadata.duration">
            Длительность: {{ formatDuration(metadata.duration!) }}
          </div>
        </div>

        <!-- PDF -->
        <div *ngIf="metadata?.type === 'PDF'" class="pdf-preview">
          <mat-icon class="pdf-icon">picture_as_pdf</mat-icon>
          <p>PDF файл</p>
          <p class="pdf-size">Размер: {{ formatFileSize(metadata?.size || 0) }}</p>
        </div>

        <!-- DOCUMENT -->
        <div *ngIf="metadata?.type === 'DOCUMENT'" class="doc-preview">
          <mat-icon class="doc-icon">description</mat-icon>
          <p>Документ</p>
          <p class="doc-name">{{ metadata?.name }}</p>
          <p class="doc-size">Размер: {{ formatFileSize(metadata?.size || 0) }}</p>
        </div>

        <!-- ARCHIVE -->
        <div *ngIf="metadata?.type === 'ARCHIVE'" class="archive-preview">
          <mat-icon class="archive-icon">folder_zip</mat-icon>
          <p>Архив</p>
          <p class="archive-info">{{ metadata?.name }}</p>
          <p class="archive-size">Размер: {{ formatFileSize(metadata?.size || 0) }}</p>
        </div>

        <!-- CODE -->
        <div *ngIf="metadata?.type === 'CODE'" class="code-preview">
          <mat-icon class="code-icon">code</mat-icon>
          <p>Файл кода</p>
          <p class="code-name">{{ metadata?.name }}</p>
        </div>

        <!-- UNKNOWN -->
        <div *ngIf="metadata?.type === 'UNKNOWN'" class="unknown-preview">
          <mat-icon class="unknown-icon">insert_drive_file</mat-icon>
          <p>Файл</p>
          <p class="unknown-name">{{ metadata?.name }}</p>
        </div>

        <div *ngIf="!metadata?.isPreviewable" class="not-previewable">
          <mat-icon>warning</mat-icon>
          <p>Превью недоступен</p>
          <p class="preview-hint">Файл слишком большой для предпросмотра</p>
        </div>
      </div>

      <!-- File Info -->
      <div class="file-info">
        <div class="info-row">
          <span class="info-label">Тип:</span>
          <span class="info-value">{{ metadata?.mimeType || 'unknown' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Размер:</span>
          <span class="info-value">{{ formatFileSize(metadata?.size || 0) }}</span>
        </div>
        <div class="info-row" *ngIf="metadata && metadata.duration">
          <span class="info-label">Длительность:</span>
          <span class="info-value">{{ formatDuration(metadata.duration!) }}</span>
        </div>
      </div>

      <!-- Actions -->
      <div class="preview-actions">
        <button mat-button (click)="downloadFile()">
          <mat-icon>download</mat-icon>
          Скачать
        </button>
        <button mat-raised-button color="primary" (click)="closeAndConfirm()">
          OK
        </button>
      </div>
    </div>
  `,
  styles: [`
    .file-preview-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      width: 100%;
      background: white;
      border-radius: 8px;
      overflow: hidden;
    }

    .preview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-bottom: 1px solid #ddd;
    }

    .preview-header h2 {
      margin: 0;
      font-size: 18px;
      flex: 1;
      word-break: break-word;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .preview-content {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f5f5f5;
      padding: 20px;
      position: relative;
      overflow: auto;
    }

    .preview-content.loading {
      background: #f9f9f9;
    }

    .preview-image {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .preview-video {
      max-width: 100%;
      max-height: 100%;
      border-radius: 8px;
    }

    .audio-player {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }

    .audio-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #45B7D1;
    }

    .preview-audio {
      width: 100%;
      max-width: 400px;
    }

    .audio-info {
      font-size: 14px;
      color: #666;
    }

    .pdf-preview, .doc-preview, .archive-preview, .code-preview, .unknown-preview {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      text-align: center;
      color: #666;
    }

    .pdf-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #FFA07A;
    }

    .doc-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #98D8C8;
    }

    .archive-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #F7DC6F;
    }

    .code-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #BB8FCE;
    }

    .unknown-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #95A5A6;
    }

    .pdf-size, .doc-name, .doc-size, .archive-info, .archive-size, .code-name, .unknown-name {
      font-size: 12px;
      color: #999;
    }

    .not-previewable {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      color: #e74c3c;
    }

    .not-previewable mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
    }

    .preview-hint {
      font-size: 12px;
      color: #999;
    }

    .file-info {
      padding: 16px;
      background: #f9f9f9;
      border-top: 1px solid #e0e0e0;
      border-bottom: 1px solid #e0e0e0;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      padding: 6px 0;
    }

    .info-label {
      font-weight: 600;
      color: #333;
      margin-right: 12px;
    }

    .info-value {
      color: #666;
      word-break: break-all;
    }

    .preview-actions {
      display: flex;
      gap: 8px;
      padding: 16px;
      justify-content: flex-end;
      background: white;
    }

    .preview-actions button {
      min-width: 100px;
    }
  `]
})
export class FilePreviewDialogComponent implements OnInit, OnDestroy {
  metadata: FileMetadata | null = null;
  previewUrl: string | null = null;
  isLoading = true;
  private destroy$ = new Subject<void>();

  constructor(
    public dialogRef: MatDialogRef<FilePreviewDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { file: File },
    private filePreviewService: FilePreviewService
  ) {}

  ngOnInit(): void {
    this.loadFileMetadata();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async loadFileMetadata(): Promise<void> {
    try {
      this.metadata = await this.filePreviewService.getFileMetadata(this.data.file);

      if (this.metadata.isPreviewable) {
        const previewUrl = this.filePreviewService.createPreview(this.data.file);
        if (previewUrl) {
          // DomSanitizer already provides us with the URL in the metadata
          this.previewUrl = URL.createObjectURL(this.data.file);
        }
      }
    } catch (error) {
      console.error('Error loading file metadata:', error);
    } finally {
      this.isLoading = false;
    }
  }

  formatFileSize(bytes: number): string {
    return this.filePreviewService.formatFileSize(bytes);
  }

  formatDuration(seconds: number | undefined): string {
    if (!seconds) return '0:00';
    return this.filePreviewService.formatDuration(seconds);
  }

  downloadFile(): void {
    const url = URL.createObjectURL(this.data.file);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.data.file.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  closeAndConfirm(): void {
    this.dialogRef.close(this.data.file);
  }
}




