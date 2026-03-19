import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSliderModule } from '@angular/material/slider';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

declare var pdfjsLib: any;

@Component({
  selector: 'app-pdf-viewer',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule, MatSliderModule, MatInputModule
  ],
  template: `
    <div class="pdf-viewer-container">
      <div class="pdf-header">
        <h2>{{ fileName }}</h2>
        <button mat-icon-button (click)="closeDialog()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="pdf-controls">
        <button mat-icon-button [disabled]="currentPage <= 1" (click)="previousPage()">
          <mat-icon>navigate_before</mat-icon>
        </button>
        
        <div class="page-input">
          <input matInput type="number" [(ngModel)]="currentPage" 
                 (change)="onPageChange()" min="1" [max]="totalPages" 
                 placeholder="Стр.">
          <span> / {{ totalPages }}</span>
        </div>
        
        <button mat-icon-button [disabled]="currentPage >= totalPages" (click)="nextPage()">
          <mat-icon>navigate_next</mat-icon>
        </button>

        <div class="spacer"></div>

        <button mat-icon-button (click)="zoomOut()" [disabled]="zoom <= 50">
          <mat-icon>zoom_out</mat-icon>
        </button>

        <span class="zoom-level">{{ zoom }}%</span>

        <button mat-icon-button (click)="zoomIn()" [disabled]="zoom >= 200">
          <mat-icon>zoom_in</mat-icon>
        </button>

        <button mat-icon-button (click)="downloadPdf()">
          <mat-icon>download</mat-icon>
        </button>
      </div>

      <div class="pdf-content">
        <div *ngIf="loading" class="loading">
          <mat-spinner diameter="40"></mat-spinner>
          <p>Загрузка PDF...</p>
        </div>

        <div *ngIf="!loading && renderError" class="error">
          <mat-icon>error_outline</mat-icon>
          <p>{{ renderError }}</p>
          <button mat-button (click)="downloadPdf()">
            <mat-icon>download</mat-icon>
            Скачать вместо просмотра
          </button>
        </div>

        <canvas #pdfCanvas *ngIf="!loading && !renderError" 
                [style.max-width]="'100%'" 
                [style.width.%]="100"
                [style.transform]="'scale(' + (zoom / 100) + ')'">
        </canvas>
      </div>
    </div>
  `,
  styles: [`
    .pdf-viewer-container {
      display: flex;
      flex-direction: column;
      height: 80vh;
      width: 90vw;
      background: #f5f5f5;
      border-radius: 8px;
      overflow: hidden;
    }

    .pdf-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      background: white;
      border-bottom: 1px solid #ddd;
      flex-shrink: 0;
    }

    .pdf-header h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }

    .pdf-controls {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      background: white;
      border-bottom: 1px solid #ddd;
      flex-wrap: wrap;
    }

    .page-input {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .page-input input {
      width: 50px;
      padding: 4px 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 12px;
    }

    .zoom-level {
      font-size: 12px;
      color: #666;
      min-width: 40px;
      text-align: center;
    }

    .spacer {
      flex: 1;
    }

    .pdf-content {
      flex: 1;
      overflow: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #e8e8e8;
      padding: 16px;
    }

    canvas {
      background: white;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      transform-origin: center;
      transition: transform 0.2s ease;
    }

    .loading,
    .error {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      color: #666;
    }

    .error {
      color: #d32f2f;
    }

    .error mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
    }
  `]
})
export class PdfViewerComponent implements OnInit {
  fileName: string = '';
  currentPage: number = 1;
  totalPages: number = 0;
  zoom: number = 100;
  loading = true;
  renderError: string = '';
  pdf: any = null;

  constructor(
    public dialogRef: MatDialogRef<PdfViewerComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { fileUrl: string; fileName: string },
    private snackBar: MatSnackBar,
    private http: HttpClient
  ) {
    this.fileName = data.fileName;
    // Загружаем PDF.js если еще не загружен
    this.loadPdfLibrary();
  }

  ngOnInit(): void {
    this.loadPdf();
  }

  // Method to handle errors
  private handleError(error: any): void {
    console.error('Error loading PDF:', error);
    this.renderError = 'Не удалось загрузить PDF файл.';
    this.loading = false;
    this.snackBar.open('Ошибка загрузки PDF', 'OK', { duration: 3000 });
  }

  private loadPdfLibrary(): void {
    if (!(window as any).pdfjsLib) {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      };
      document.head.appendChild(script);
    }
  }

  private loadPdf(): void {
    const pdfjsLib = (window as any).pdfjsLib;
    if (!pdfjsLib) {
      setTimeout(() => this.loadPdf(), 100);
      return;
    }

    // Скачиваем PDF как ArrayBuffer
    this.http.get(this.data.fileUrl, { responseType: 'arraybuffer' })
      .subscribe({
        next: (response: ArrayBuffer) => {
          // Инициализируем PDF с полученными данными
          const loadingTask = pdfjsLib.getDocument({ data: response });

          loadingTask.promise.then((pdf: any) => {
            this.pdf = pdf;
            this.totalPages = pdf.numPages;
            this.loading = false;
            this.renderPage(this.currentPage);
          }).catch((error: any) => {
            this.handleError(error);
          });
        },
        error: (error) => {
          this.handleError(error);
        }
      });
  }

  private renderPage(pageNum: number): void {
    if (!this.pdf || pageNum < 1 || pageNum > this.totalPages) return;

    const pdfjsLib = (window as any).pdfjsLib;
    this.pdf.getPage(pageNum).then((page: any) => {
      const scale = this.zoom / 100;
      const viewport = page.getViewport({ scale });

      const canvas = document.querySelector('canvas') as HTMLCanvasElement;
      if (!canvas) return;

      const context = canvas.getContext('2d');
      if (!context) return;

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const renderContext = {
        canvasContext: context,
        viewport: viewport
      };

      page.render(renderContext).promise
        .catch((error: any) => {
          console.error('Error rendering page:', error);
          this.renderError = 'Ошибка при отображении страницы';
        });
    });
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.renderPage(this.currentPage);
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.renderPage(this.currentPage);
    }
  }

  onPageChange(): void {
    const page = Math.max(1, Math.min(this.totalPages, this.currentPage));
    this.currentPage = page;
    this.renderPage(page);
  }

  zoomIn(): void {
    if (this.zoom < 200) {
      this.zoom += 10;
      this.renderPage(this.currentPage);
    }
  }

  zoomOut(): void {
    if (this.zoom > 50) {
      this.zoom -= 10;
      this.renderPage(this.currentPage);
    }
  }

  downloadPdf(): void {
    const link = document.createElement('a');
    link.href = this.data.fileUrl;
    link.download = this.fileName;
    link.click();
  }

  closeDialog(): void {
    this.dialogRef.close();
  }
}


