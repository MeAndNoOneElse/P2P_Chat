import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FilePreviewService, FileMetadata } from '../../../core/services/file-preview.service';
import { FilePreviewDialogComponent } from '../file-preview-dialog/file-preview-dialog.component';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-file-manager-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatProgressBarModule, MatListModule, MatTooltipModule,
    MatProgressSpinnerModule,
    DragDropModule
  ],
  template: `
    <div class="file-manager-container">
      <div class="manager-header">
        <h2>Управление файлами ({{ files.length }})</h2>
        <button mat-icon-button (click)="dialogRef.close()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="manager-content">
        <!-- Drop Zone -->
        <div class="drop-zone" 
             (dragover)="onDragOver($event)"
             (dragleave)="onDragLeave()"
             (drop)="onDrop($event)"
             [class.dragging]="isDragging">
          <mat-icon>cloud_upload</mat-icon>
          <p>Перетащите файлы сюда или нажмите кнопку ниже</p>
          <input type="file" multiple hidden #fileInput (change)="onFileSelected($event)">
          <button mat-raised-button color="primary" (click)="fileInput.click()">
            <mat-icon>add</mat-icon>
            Добавить файлы
          </button>
        </div>

        <!-- Files List -->
        <div class="files-list" *ngIf="files.length > 0">
          <div cdkDropList 
               [cdkDropListData]="files"
               class="file-list-container"
               (cdkDropListDropped)="drop($event)">
            <div *ngFor="let file of files; let i = index"
                 cdkDrag
                 class="file-item"
                 [class.loading]="loadingMetadata.has(file.name)">

              <div class="file-icon-wrapper" [style.background-color]="getFileColor(file)">
                <mat-icon class="file-icon">{{ getFileIcon(file) }}</mat-icon>
              </div>

              <div class="file-info">
                <div class="file-name" [title]="file.name">{{ file.name }}</div>
                <div class="file-meta">
                  <span class="file-size">{{ formatFileSize(file.size) }}</span>
                  <span class="file-type" *ngIf="getMetadata(file)">
                    {{ getMetadata(file)?.type }}
                  </span>
                </div>
              </div>

              <div class="file-actions">
                <button mat-icon-button 
                        (click)="previewFile(file)"
                        [disabled]="!canPreview(file)"
                        matTooltip="Просмотр">
                  <mat-icon>preview</mat-icon>
                </button>
                <button mat-icon-button 
                        (click)="removeFile(i)"
                        matTooltip="Удалить">
                  <mat-icon color="warn">delete</mat-icon>
                </button>
              </div>

              <mat-spinner *ngIf="loadingMetadata.has(file.name)" 
                          diameter="24"
                          class="file-spinner"></mat-spinner>
            </div>
          </div>

          <!-- Summary -->
          <div class="files-summary">
            <div class="summary-stat">
              <span class="stat-label">Всего файлов:</span>
              <span class="stat-value">{{ files.length }}</span>
            </div>
            <div class="summary-stat">
              <span class="stat-label">Общий размер:</span>
              <span class="stat-value">{{ getTotalSize() }}</span>
            </div>
            <div class="summary-stat" *ngIf="getPreviewableCount() > 0">
              <span class="stat-label">Можно просмотреть:</span>
              <span class="stat-value">{{ getPreviewableCount() }}/{{ files.length }}</span>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div class="empty-state" *ngIf="files.length === 0">
          <mat-icon>inbox</mat-icon>
          <p>Файлы не добавлены</p>
        </div>
      </div>

      <!-- Actions -->
      <div class="manager-actions">
        <button mat-button (click)="clearAll()" [disabled]="files.length === 0">
          Очистить все
        </button>
        <button mat-raised-button color="primary" (click)="closeAndConfirm()">
          Готово ({{ files.length }} файлов)
        </button>
      </div>
    </div>
  `,
  styles: [`
    .file-manager-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      width: 100%;
      background: white;
      border-radius: 8px;
      overflow: hidden;
    }

    .manager-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-bottom: 1px solid #ddd;
    }

    .manager-header h2 {
      margin: 0;
      font-size: 18px;
    }

    .manager-content {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .drop-zone {
      border: 2px dashed #ccc;
      border-radius: 8px;
      padding: 32px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      cursor: pointer;
      transition: all 0.3s ease;
      background: #f9f9f9;
      min-height: 150px;
    }

    .drop-zone.dragging {
      border-color: #667eea;
      background: #f0f4ff;
      box-shadow: 0 0 20px rgba(102, 126, 234, 0.1);
    }

    .drop-zone mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: #999;
    }

    .drop-zone.dragging mat-icon {
      color: #667eea;
    }

    .drop-zone p {
      color: #666;
      margin: 0;
      text-align: center;
    }

    .files-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .file-list-container {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .file-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: white;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      transition: all 0.2s ease;
      position: relative;
      cursor: move;
    }

    .file-item:hover {
      background: #f9f9f9;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .file-item.loading {
      opacity: 0.7;
    }

    .file-icon-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 8px;
      flex-shrink: 0;
    }

    .file-icon {
      color: white;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .file-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      gap: 4px;
    }

    .file-name {
      font-weight: 500;
      font-size: 14px;
      color: #333;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .file-meta {
      display: flex;
      gap: 12px;
      font-size: 12px;
      color: #999;
    }

    .file-size {
      font-weight: 600;
    }

    .file-type {
      padding: 2px 6px;
      background: #f0f0f0;
      border-radius: 3px;
      color: #666;
    }

    .file-actions {
      display: flex;
      gap: 4px;
      flex-shrink: 0;
    }

    .file-spinner {
      position: absolute;
      right: 12px;
    }

    .files-summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      padding: 12px;
      background: #f9f9f9;
      border-radius: 8px;
      margin-top: 8px;
    }

    .summary-stat {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
    }

    .stat-label {
      color: #666;
      font-weight: 500;
    }

    .stat-value {
      color: #333;
      font-weight: 700;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 40px;
      color: #999;
      text-align: center;
      flex: 1;
    }

    .empty-state mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      opacity: 0.3;
    }

    .manager-actions {
      display: flex;
      gap: 8px;
      padding: 16px;
      justify-content: flex-end;
      background: #f9f9f9;
      border-top: 1px solid #e0e0e0;
    }

    .manager-actions button {
      min-width: 120px;
    }
  `]
})
export class FileManagerDialogComponent implements OnInit {
  files: File[] = [];
  isDragging = false;
  loadingMetadata = new Set<string>();
  fileMetadata = new Map<string, any>();

  constructor(
    public dialogRef: MatDialogRef<FileManagerDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { files?: File[] },
    private filePreviewService: FilePreviewService,
    private dialog: MatDialog
  ) {
    if (data?.files) {
      this.files = [...data.files];
      this.loadAllMetadata();
    }
  }

  ngOnInit(): void {}

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(): void {
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const files = event.dataTransfer?.files;
    if (files) {
      this.addFiles(Array.from(files));
    }
  }

  onFileSelected(event: any): void {
    const files = Array.from(event.target.files) as File[];
    this.addFiles(files);
    event.target.value = '';
  }

  private addFiles(newFiles: File[]): void {
    for (const file of newFiles) {
      // Check for duplicates
      if (!this.files.find(f => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified)) {
        this.files.push(file);
        this.loadFileMetadata(file);
      }
    }
  }

  private loadAllMetadata(): void {
    for (const file of this.files) {
      this.loadFileMetadata(file);
    }
  }

  private async loadFileMetadata(file: File): Promise<void> {
    this.loadingMetadata.add(file.name);
    try {
      const metadata = await this.filePreviewService.getFileMetadata(file);
      this.fileMetadata.set(file.name, metadata);
    } catch (error) {
      console.error('Error loading metadata:', error);
    } finally {
      this.loadingMetadata.delete(file.name);
    }
  }

  previewFile(file: File): void {
    if (!this.canPreview(file)) return;

    this.dialog.open(FilePreviewDialogComponent, {
      width: '80vw',
      maxWidth: '900px',
      height: '80vh',
      data: { file }
    });
  }

  canPreview(file: File): boolean {
    const metadata = this.fileMetadata.get(file.name);
    return metadata?.isPreviewable ?? false;
  }

  removeFile(index: number): void {
    const file = this.files[index];
    this.fileMetadata.delete(file.name);
    this.files.splice(index, 1);
  }

  clearAll(): void {
    if (confirm('Очистить все файлы?')) {
      this.files = [];
      this.fileMetadata.clear();
    }
  }

  drop(event: CdkDragDrop<File[]>): void {
    if (event.previousIndex !== event.currentIndex) {
      const [item] = this.files.splice(event.previousIndex, 1);
      this.files.splice(event.currentIndex, 0, item);
    }
  }

  getFileIcon(file: File): string {
    const metadata = this.fileMetadata.get(file.name);
    if (metadata?.type) {
      return this.filePreviewService.getFileIcon(metadata.type);
    }
    return 'insert_drive_file';
  }

  getFileColor(file: File): string {
    const metadata = this.fileMetadata.get(file.name);
    if (metadata?.type) {
      return this.filePreviewService.getFileColor(metadata.type);
    }
    return '#95A5A6';
  }

  getMetadata(file: File): any {
    return this.fileMetadata.get(file.name);
  }

  formatFileSize(bytes: number): string {
    return this.filePreviewService.formatFileSize(bytes);
  }

  getTotalSize(): string {
    const total = this.files.reduce((sum, file) => sum + file.size, 0);
    return this.filePreviewService.formatFileSize(total);
  }

  getPreviewableCount(): number {
    return this.files.filter(f => this.canPreview(f)).length;
  }

  closeAndConfirm(): void {
    this.dialogRef.close(this.files);
  }
}



