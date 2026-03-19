import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Attachment } from '../../../core/models/message.model';
import { FilePreviewService, FilePreviewType } from '../../../core/services/file-preview.service';
import { FileService } from '../../../core/services/file.service';
import { PdfViewerComponent } from '../pdf-viewer/pdf-viewer.component';
import { CodeViewerComponent } from '../code-viewer/code-viewer.component';

@Component({
  selector: 'app-attachment-display',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule,
    MatProgressBarModule, MatTooltipModule,
    MatDialogModule
  ],
  template: `
    <div class="attachments-display">
      <!-- Gallery Grid for multiple attachments -->
      <div [ngSwitch]="attachments.length" class="attachments-container">
        
        <!-- Single attachment -->
        <div *ngSwitchCase="1" class="attachment-single">
          <ng-container *ngTemplateOutlet="attachmentTemplate; context: { $implicit: attachments[0] }"></ng-container>
        </div>

        <!-- Two attachments -->
        <div *ngSwitchCase="2" class="attachments-grid-2">
          <ng-container *ngFor="let att of attachments">
            <ng-container *ngTemplateOutlet="attachmentTemplate; context: { $implicit: att }"></ng-container>
          </ng-container>
        </div>

        <!-- 3+ attachments -->
        <div *ngSwitchDefault class="attachments-grid">
          <ng-container *ngFor="let att of attachments; let i = index">
            <div *ngIf="i < 3" class="attachment-grid-item">
              <ng-container *ngTemplateOutlet="attachmentTemplate; context: { $implicit: att }"></ng-container>
            </div>
            <div *ngIf="i === 3 && attachments.length > 4" class="attachment-overflow">
              <div class="overflow-badge">+{{ attachments.length - 3 }}</div>
              <ng-container *ngTemplateOutlet="attachmentTemplate; context: { $implicit: att }"></ng-container>
            </div>
          </ng-container>
        </div>
      </div>

      <!-- Gallery view toggle -->
      <div class="attachments-footer" *ngIf="attachments.length > 1">
        <button mat-button (click)="toggleGalleryView()" class="gallery-toggle">
          <mat-icon>{{ showGallery ? 'grid_off' : 'grid_3x3' }}</mat-icon>
          {{ showGallery ? 'Скрыть галерею' : 'Показать все' }}
        </button>
      </div>
    </div>

    <!-- Attachment Template -->
    <ng-template #attachmentTemplate let-att>
      <!-- IMAGE -->
      <div *ngIf="att.type === 'IMAGE'" class="attachment-item image-item">
        <img [src]="att.fileUrl" 
             (click)="openPreview(att)"
             class="attachment-image"
             alt="Image attachment">
        <div class="attachment-overlay">
          <button mat-icon-button (click)="openPreview(att)" matTooltip="Просмотр">
            <mat-icon>zoom_in</mat-icon>
          </button>
          <button mat-icon-button (click)="downloadAttachment(att)" matTooltip="Скачать">
            <mat-icon>download</mat-icon>
          </button>
        </div>
      </div>

      <!-- VIDEO -->
      <div *ngIf="att.type === 'VIDEO'" class="attachment-item video-item">
        <video class="attachment-video" [src]="att.fileUrl" 
               controls (click)="$event.stopPropagation()"></video>
        <div class="attachment-overlay">
          <button mat-icon-button (click)="downloadAttachment(att)" matTooltip="Скачать">
            <mat-icon>download</mat-icon>
          </button>
        </div>
      </div>

      <!-- AUDIO / VOICE -->
      <div *ngIf="att.type === 'AUDIO' || att.type === 'VOICE'" class="attachment-item audio-item">
        <div class="audio-player-wrapper">
          <mat-icon [class.voice-icon]="att.type === 'VOICE'">
            {{ att.type === 'VOICE' ? 'mic' : 'audiotrack' }}
          </mat-icon>
          <audio class="attachment-audio" [src]="att.fileUrl" controls></audio>
          <button mat-icon-button (click)="downloadAttachment(att)" matTooltip="Скачать">
            <mat-icon>download</mat-icon>
          </button>
        </div>
      </div>

      <!-- DOCUMENT / PDF / FILE / CODE -->
      <div *ngIf="att.type === 'DOCUMENT' || att.type === 'FILE'" class="attachment-item document-item">
        <div class="document-preview" style="cursor: pointer;" (click)="handleDocumentClick(att)">
          <div class="document-icon" [style.background-color]="getFileColor(att.type)">
            <mat-icon>{{ getFileIcon(att.type) }}</mat-icon>
          </div>
          <div class="document-info">
            <div class="document-name" [title]="att.fileName">{{ att.fileName }}</div>
            <div class="document-size">{{ formatFileSize(att.fileSize) }}</div>
          </div>
          <div class="document-actions">
            <button mat-icon-button *ngIf="isPdf(att.fileName)" (click)="$event.stopPropagation(); openPdfViewer(att)" matTooltip="Открыть">
              <mat-icon>open_in_new</mat-icon>
            </button>
            <button mat-icon-button *ngIf="isCode(att.fileName)" (click)="$event.stopPropagation(); openCodeViewer(att)" matTooltip="Открыть">
              <mat-icon>code</mat-icon>
            </button>
            <button mat-icon-button (click)="$event.stopPropagation(); downloadAttachment(att)" matTooltip="Скачать">
              <mat-icon>download</mat-icon>
            </button>
          </div>
        </div>
      </div>

      <!-- CIRCLE / UNKNOWN -->
      <div *ngIf="att.type === 'CIRCLE'" class="attachment-item circle-item">
        <div class="circle-wrapper">
          <mat-icon>circle</mat-icon>
          <span class="circle-label">Circle</span>
        </div>
      </div>
    </ng-template>
  `,
  styles: [`
    .attachments-display {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 8px 0;
    }

    .attachments-container {
      display: contents;
    }

    .attachment-single {
      max-width: 300px;
      width: 100%;
    }

    .attachments-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      max-width: 400px;
    }

    .attachments-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      max-width: 400px;
    }

    .attachment-grid-item {
      min-width: 0;
    }

    .attachment-item {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      background: #f5f5f5;
    }

    .image-item {
      max-width: 100%;
      aspect-ratio: 1;
    }

    .attachment-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      cursor: pointer;
      display: block;
    }

    .video-item {
      max-width: 100%;
      aspect-ratio: 16/9;
    }

    .attachment-video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .audio-item {
      padding: 12px;
      min-height: 60px;
      display: flex;
      align-items: center;
    }

    .audio-player-wrapper {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
    }

    .audio-player-wrapper mat-icon {
      font-size: 24px;
      width: 24px;
      height: 24px;
      color: #45B7D1;
      flex-shrink: 0;
    }

    .audio-player-wrapper mat-icon.voice-icon {
      color: #FF6B6B;
    }

    .attachment-audio {
      flex: 1;
      min-width: 0;
    }

    .document-item {
      padding: 12px;
    }

    .document-preview {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: white;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
    }

    .document-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 6px;
      flex-shrink: 0;
    }

    .document-icon mat-icon {
      color: white;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .document-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      gap: 2px;
    }

    .document-name {
      font-weight: 500;
      font-size: 13px;
      color: #333;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .document-size {
      font-size: 11px;
      color: #999;
    }

    .document-actions {
      display: flex;
      flex-shrink: 0;
    }

    .attachment-overlay {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      opacity: 0;
      transition: opacity 0.2s ease;
    }

    .image-item:hover .attachment-overlay,
    .video-item:hover .attachment-overlay {
      opacity: 1;
    }

    .attachment-overlay button {
      background: rgba(255, 255, 255, 0.9) !important;
      color: #333 !important;
    }

    .attachment-overflow {
      position: relative;
    }

    .overflow-badge {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.6);
      color: white;
      font-weight: bold;
      font-size: 18px;
      border-radius: 8px;
      z-index: 1;
    }

    .attachments-footer {
      display: flex;
      justify-content: center;
      padding: 4px 0;
    }

    .gallery-toggle {
      font-size: 12px;
      color: #667eea;
    }

    .circle-item {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 80px;
      padding: 12px;
    }

    .circle-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      color: #999;
    }

    .circle-wrapper mat-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
    }

    .circle-label {
      font-size: 12px;
    }
  `]
})
export class AttachmentDisplayComponent implements OnInit {
  @Input() attachments: Attachment[] = [];
  @Output() previewOpen = new EventEmitter<Attachment>();
  @Output() downloadClick = new EventEmitter<Attachment>();

  showGallery = false;

  constructor(
    private filePreviewService: FilePreviewService,
    private fileService: FileService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {}

  openPreview(att: Attachment): void {
    this.previewOpen.emit(att);
  }

  downloadAttachment(att: Attachment): void {
    this.downloadClick.emit(att);

    // CRITICAL: Use blob response type to ensure browser downloads file, not renders it
    // This prevents text/html and text/plain from being displayed instead of downloaded
    this.fileService.getFileAsBlob(att.fileUrl).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = att.fileName;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: (err) => {
        console.error('Download failed:', err);
        alert('Ошибка скачивания файла');
      }
    });
  }

  toggleGalleryView(): void {
    this.showGallery = !this.showGallery;
  }

  getFileIcon(type: any): string {
    return this.filePreviewService.getFileIcon(type);
  }

  getFileColor(type: any): string {
    return this.filePreviewService.getFileColor(type);
  }

  formatFileSize(bytes: number): string {
    return this.filePreviewService.formatFileSize(bytes);
  }

  isPdf(fileName: string): boolean {
    if (!fileName) return false;
    return fileName.toLowerCase().endsWith('.pdf');
  }

  isCode(fileName: string): boolean {
    if (!fileName) return false;
    const codeExtensions = ['.py', '.java', '.cpp', '.cc', '.c', '.h', '.hpp', '.js', '.ts', '.tsx', '.jsx', '.html', '.css', '.xml', '.json', '.sql', '.sh', '.bash', '.yml', '.yaml'];
    const ext = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
    return codeExtensions.includes(ext);
  }

  handleDocumentClick(att: Attachment): void {
    if (this.isPdf(att.fileName)) {
      this.openPdfViewer(att);
    } else if (this.isCode(att.fileName)) {
      this.openCodeViewer(att);
    } else {
      this.downloadAttachment(att);
    }
  }

  openPdfViewer(att: Attachment): void {
    this.dialog.open(PdfViewerComponent, {
      width: '90vw',
      maxWidth: '1200px',
      height: '90vh',
      data: { fileUrl: att.fileUrl, fileName: att.fileName }
    });
  }

  openCodeViewer(att: Attachment): void {
    this.dialog.open(CodeViewerComponent, {
      width: '90vw',
      maxWidth: '1200px',
      height: '90vh',
      data: { fileUrl: att.fileUrl, fileName: att.fileName }
    });
  }
}




