import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { UploadManagerService, UploadQueueStatus, UploadJob } from '../../../core/services/upload-manager.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { FilePreviewService } from '../../../core/services/file-preview.service';

@Component({
  selector: 'app-upload-progress-indicator',
  standalone: true,
  imports: [
    CommonModule,
    MatProgressBarModule, MatIconModule,
    MatButtonModule, MatTooltipModule
  ],
  template: `
    <div class="upload-container" *ngIf="queueStatus && queueStatus.total > 0">
      <!-- Overall Progress -->
      <div class="overall-progress">
        <div class="progress-info">
          <span class="progress-label">
            <mat-icon class="upload-icon">cloud_upload</mat-icon>
            Загрузка файлов
          </span>
          <span class="progress-stats">
            {{ queueStatus.completed }}/{{ queueStatus.total }}
          </span>
        </div>
        <mat-progress-bar 
          mode="determinate" 
          [value]="getOverallProgress()"
          class="overall-progress-bar">
        </mat-progress-bar>
        <div class="progress-percentage">{{ getOverallProgress() | number: '1.0-0' }}%</div>
      </div>

      <!-- Individual Jobs -->
      <div class="jobs-list" *ngIf="showDetailedJobs">
        <div *ngFor="let job of queueStatus.jobs" class="job-item" [class.completed]="job.status === 'completed'" [class.failed]="job.status === 'failed'">
          <div class="job-header">
            <mat-icon class="job-icon" [style.color]="getJobColor(job)">
              {{ getJobIcon(job) }}
            </mat-icon>
            <div class="job-name" [title]="job.file.name">{{ job.file.name }}</div>
            <div class="job-status">
              <span class="status-badge" [class]="job.status">{{ getStatusLabel(job.status) }}</span>
            </div>
          </div>

          <div class="job-progress" *ngIf="job.status === 'uploading'">
            <mat-progress-bar 
              mode="determinate" 
              [value]="job.progress"
              class="job-progress-bar">
            </mat-progress-bar>
            <div class="job-meta">
              <span class="job-progress-percent">{{ job.progress }}%</span>
              <span class="job-speed">{{ job.speed }}</span>
            </div>
          </div>

          <div class="job-error" *ngIf="job.status === 'failed' && job.error">
            <mat-icon>error_outline</mat-icon>
            <span>{{ job.error }}</span>
            <button mat-button class="retry-btn" (click)="retryJob(job.id)">
              Повторить
            </button>
          </div>

          <div class="job-footer">
            <span class="job-size">{{ filePreviewService.formatFileSize(job.file.size) }}</span>
            <button mat-icon-button 
              *ngIf="job.status !== 'completed'"
              (click)="cancelJob(job.id)"
              matTooltip="Отмена">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        </div>
      </div>

      <!-- Toggle detailed view -->
      <div class="toggle-details">
        <button mat-button (click)="toggleDetailedJobs()">
          <mat-icon>{{ showDetailedJobs ? 'expand_less' : 'expand_more' }}</mat-icon>
          {{ showDetailedJobs ? 'Свернуть' : 'Детали' }} ({{ queueStatus.inProgress }} загружается)
        </button>
      </div>
    </div>
  `,
  styles: [`
    .upload-container {
      padding: 12px 16px;
      background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
      border: 1px solid #e8eaf6;
      border-radius: 8px;
      margin-bottom: 12px;
    }

    .overall-progress {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 12px;
    }

    .progress-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .progress-label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
      color: #333;
      font-size: 14px;
    }

    .upload-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #667eea;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }

    .progress-stats {
      font-size: 12px;
      color: #999;
      background: white;
      padding: 2px 8px;
      border-radius: 4px;
    }

    .overall-progress-bar {
      height: 6px;
      border-radius: 3px;
    }

    .progress-percentage {
      text-align: right;
      font-size: 12px;
      color: #667eea;
      font-weight: 600;
    }

    .jobs-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 300px;
      overflow-y: auto;
      margin-bottom: 8px;
      padding: 8px 0;
      border-top: 1px solid #e8eaf6;
      padding-top: 12px;
    }

    .job-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 12px;
      background: white;
      border-radius: 6px;
      border-left: 3px solid #667eea;
      font-size: 12px;
    }

    .job-item.completed {
      border-left-color: #4caf50;
      opacity: 0.7;
    }

    .job-item.failed {
      border-left-color: #f44336;
    }

    .job-header {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .job-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    .job-name {
      flex: 1;
      font-weight: 500;
      color: #333;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .job-status {
      margin-left: auto;
    }

    .status-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .status-badge.pending {
      background: #f5f5f5;
      color: #999;
    }

    .status-badge.uploading {
      background: #e3f2fd;
      color: #1976d2;
    }

    .status-badge.completed {
      background: #e8f5e9;
      color: #388e3c;
    }

    .status-badge.failed {
      background: #ffebee;
      color: #c62828;
    }

    .status-badge.cancelled {
      background: #f3e5f5;
      color: #7b1fa2;
    }

    .job-progress {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .job-progress-bar {
      height: 4px;
      border-radius: 2px;
    }

    .job-meta {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #999;
    }

    .job-progress-percent {
      font-weight: 600;
      color: #667eea;
    }

    .job-error {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 8px;
      background: #ffebee;
      border-radius: 4px;
      color: #c62828;
    }

    .job-error mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
      flex-shrink: 0;
    }

    .job-error span {
      flex: 1;
    }

    .retry-btn {
      font-size: 11px;
      height: 24px;
      line-height: 24px;
      padding: 0 8px;
      flex-shrink: 0;
      color: #c62828 !important;
    }

    .job-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .job-size {
      color: #999;
      font-size: 11px;
    }

    .toggle-details {
      text-align: center;
      padding-top: 4px;
      border-top: 1px solid #e8eaf6;
    }

    .toggle-details button {
      font-size: 12px;
      color: #667eea;
    }
  `]
})
export class UploadProgressIndicatorComponent implements OnInit, OnDestroy {
  queueStatus: UploadQueueStatus | null = null;
  showDetailedJobs = false;

  private destroy$ = new Subject<void>();

  constructor(
    private uploadManager: UploadManagerService,
    public filePreviewService: FilePreviewService
  ) {}

  ngOnInit(): void {
    this.uploadManager.jobs$
      .pipe(takeUntil(this.destroy$))
      .subscribe(status => {
        this.queueStatus = status;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getOverallProgress(): number {
    if (!this.queueStatus || this.queueStatus.total === 0) return 0;
    return Math.round(((this.queueStatus.completed + this.queueStatus.failed) / this.queueStatus.total) * 100);
  }

  getJobIcon(job: UploadJob): string {
    switch (job.status) {
      case 'completed':
        return 'check_circle';
      case 'failed':
        return 'error';
      case 'cancelled':
        return 'cancel';
      case 'uploading':
        return 'cloud_upload';
      default:
        return 'schedule';
    }
  }

  getJobColor(job: UploadJob): string {
    switch (job.status) {
      case 'completed':
        return '#4caf50';
      case 'failed':
        return '#f44336';
      case 'cancelled':
        return '#9c27b0';
      case 'uploading':
        return '#2196f3';
      default:
        return '#ffc107';
    }
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      pending: 'Ожидание',
      uploading: 'Загрузка',
      completed: 'Готово',
      failed: 'Ошибка',
      cancelled: 'Отменено'
    };
    return labels[status] || status;
  }

  toggleDetailedJobs(): void {
    this.showDetailedJobs = !this.showDetailedJobs;
  }

  cancelJob(jobId: string): void {
    this.uploadManager.cancelJob(jobId);
  }

  retryJob(jobId: string): void {
    this.uploadManager.retryJob(jobId);
  }
}

