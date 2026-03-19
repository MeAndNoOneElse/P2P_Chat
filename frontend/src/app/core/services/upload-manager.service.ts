import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, throwError } from 'rxjs';
import { retry, catchError, finalize } from 'rxjs/operators';

export interface UploadJob {
  id: string;
  file: File;
  progress: number; // 0-100
  speed: string;
  status: 'pending' | 'uploading' | 'completed' | 'failed' | 'cancelled';
  error?: string;
  startTime: number;
  completedTime?: number;
  fileHash?: string;
}

export interface UploadQueueStatus {
  total: number;
  completed: number;
  failed: number;
  inProgress: number;
  jobs: UploadJob[];
}

@Injectable({ providedIn: 'root' })
export class UploadManagerService {
  private jobs = new Map<string, UploadJob>();
  private jobsSubject = new BehaviorSubject<UploadQueueStatus>(this.getStatus());
  private cancelledJobs = new Set<string>();
  private jobsCache = new Map<string, UploadJob>();

  public jobs$ = this.jobsSubject.asObservable();
  public jobProgress$ = new Subject<UploadJob>();
  public jobCompleted$ = new Subject<UploadJob>();
  public jobFailed$ = new Subject<UploadJob>();

  constructor() {}

  createUploadJob(file: File): string {
    const id = this.generateId();
    const job: UploadJob = {
      id,
      file,
      progress: 0,
      speed: '0 Б/с',
      status: 'pending',
      startTime: Date.now()
    };
    this.jobs.set(id, job);
    this.updateStatus();
    return id;
  }

  getJob(id: string): UploadJob | undefined {
    return this.jobs.get(id);
  }

  getAllJobs(): UploadJob[] {
    return Array.from(this.jobs.values());
  }

  updateJobProgress(id: string, progress: number, speed: string): void {
    const job = this.jobs.get(id);
    if (job && !this.cancelledJobs.has(id)) {
      job.progress = Math.min(progress, 99); // Don't set to 100 until completed
      job.speed = speed;
      this.jobProgress$.next(job);
      this.updateStatus();
    }
  }

  completeJob(id: string): void {
    const job = this.jobs.get(id);
    if (job) {
      job.status = 'completed';
      job.progress = 100;
      job.completedTime = Date.now();
      this.jobCompleted$.next(job);
      this.jobsCache.set(id, { ...job });
      this.updateStatus();
    }
  }

  failJob(id: string, error: string): void {
    const job = this.jobs.get(id);
    if (job) {
      job.status = 'failed';
      job.error = error;
      this.jobFailed$.next(job);
      this.updateStatus();
    }
  }

  cancelJob(id: string): void {
    const job = this.jobs.get(id);
    if (job && job.status !== 'completed') {
      job.status = 'cancelled';
      this.cancelledJobs.add(id);
      this.updateStatus();
    }
  }

  retryJob(id: string): void {
    const job = this.jobs.get(id);
    if (job && job.status === 'failed') {
      job.status = 'pending';
      job.progress = 0;
      job.error = undefined;
      job.startTime = Date.now();
      this.cancelledJobs.delete(id);
      this.updateStatus();
    }
  }

  clearJob(id: string): void {
    this.jobs.delete(id);
    this.cancelledJobs.delete(id);
    this.updateStatus();
  }

  clearCompleted(): void {
    for (const [id, job] of this.jobs.entries()) {
      if (job.status === 'completed') {
        this.jobs.delete(id);
      }
    }
    this.updateStatus();
  }

  clearFailed(): void {
    for (const [id, job] of this.jobs.entries()) {
      if (job.status === 'failed') {
        this.jobs.delete(id);
      }
    }
    this.updateStatus();
  }

  isJobCancelled(id: string): boolean {
    return this.cancelledJobs.has(id);
  }

  private updateStatus(): void {
    const jobs = Array.from(this.jobs.values());
    const status: UploadQueueStatus = {
      total: jobs.length,
      completed: jobs.filter(j => j.status === 'completed').length,
      failed: jobs.filter(j => j.status === 'failed').length,
      inProgress: jobs.filter(j => j.status === 'uploading').length,
      jobs
    };
    this.jobsSubject.next(status);
  }

  private getStatus(): UploadQueueStatus {
    return {
      total: 0,
      completed: 0,
      failed: 0,
      inProgress: 0,
      jobs: []
    };
  }

  private generateId(): string {
    return `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  calculateETA(job: UploadJob): number {
    if (job.progress === 0 || job.speed === '0 Б/с') return 0;
    const remaining = 100 - job.progress;
    const speedMatch = job.speed.match(/[\d.]+/);
    if (!speedMatch) return 0;

    const speedNum = parseFloat(speedMatch[0]);
    const speedUnit = job.speed.match(/[A-Яа-я]+\/[A-Яа-я]/)?.[0] || '';

    let speedBps = speedNum;
    if (speedUnit.includes('МБ')) speedBps *= 1024 * 1024;
    else if (speedUnit.includes('КБ')) speedBps *= 1024;

    return Math.round((speedBps > 0 ? (remaining / 100) * job.file.size / speedBps : 0) * 1000);
  }
}

