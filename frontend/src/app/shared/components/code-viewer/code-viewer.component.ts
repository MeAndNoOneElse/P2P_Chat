import { Component, Inject, OnInit, Pipe, PipeTransform } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Pipe({
  name: 'sanitizeHtml',
  standalone: true
})
export class SanitizeHtmlPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(value: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(value);
  }
}

@Component({
  selector: 'app-code-viewer',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, SanitizeHtmlPipe],
  template: `
    <div class="code-viewer-container">
      <div class="code-header">
        <h2>{{ fileName }}</h2>
        <button mat-icon-button (click)="closeDialog()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="code-content" *ngIf="!loading; else loadingState">
        <pre><code [innerHTML]="highlightedCode | sanitizeHtml"></code></pre>
      </div>

      <ng-template #loadingState>
        <div class="loading">
          <mat-spinner diameter="40"></mat-spinner>
          <p>Загрузка кода...</p>
        </div>
      </ng-template>

      <div class="code-actions">
        <button mat-button (click)="copyCode()">
          <mat-icon>content_copy</mat-icon>
          Копировать
        </button>
        <button mat-button (click)="downloadCode()">
          <mat-icon>download</mat-icon>
          Скачать
        </button>
      </div>
    </div>
  `,
  styles: [`
    .code-viewer-container {
      display: flex;
      flex-direction: column;
      height: 80vh;
      width: 90vw;
      background: #1e1e1e;
      color: #d4d4d4;
      border-radius: 8px;
      overflow: hidden;
    }

    .code-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      background: #252526;
      border-bottom: 1px solid #3e3e42;
      flex-shrink: 0;
    }

    .code-header h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #ce9178;
    }

    .code-header button {
      color: #d4d4d4;
    }

    .code-content {
      flex: 1;
      overflow: auto;
      padding: 16px;
      background: #1e1e1e;
    }

    pre {
      margin: 0;
      font-family: 'Courier New', monospace;
      font-size: 13px;
      line-height: 1.6;
      white-space: pre-wrap;
      word-wrap: break-word;
      color: #d4d4d4;
    }

    code {
      color: inherit;
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      gap: 16px;
      color: #858585;
    }

    .code-actions {
      display: flex;
      gap: 8px;
      padding: 12px 16px;
      background: #252526;
      border-top: 1px solid #3e3e42;
      flex-shrink: 0;
    }

    .code-actions button {
      color: #d4d4d4 !important;
    }

    .code-actions button:hover {
      background: #3e3e42 !important;
    }

    /* Syntax highlighting colors for VS Code theme */
    ::ng-deep .keyword { color: #569cd6; }
    ::ng-deep .string { color: #ce9178; }
    ::ng-deep .comment { color: #6a9955; }
    ::ng-deep .number { color: #b5cea8; }
    ::ng-deep .function { color: #dcdcaa; }
    ::ng-deep .operator { color: #d4d4d4; }
  `]
})
export class CodeViewerComponent implements OnInit {
  fileName: string = '';
  code: string = '';
  highlightedCode: string = '';
  loading = true;

  constructor(
    public dialogRef: MatDialogRef<CodeViewerComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { fileUrl: string; fileName: string },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {
    this.fileName = data.fileName;
  }

  ngOnInit(): void {
    this.loadCode();
  }

  private loadCode(): void {
    this.http.get(this.data.fileUrl, { responseType: 'text' }).subscribe({
      next: (content) => {
        this.code = content;
        this.highlightedCode = this.highlightCode(content, this.getLanguage(this.fileName));
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading code:', err);
        this.snackBar.open('Ошибка загрузки файла', 'Закрыть', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  private getLanguage(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    const languageMap: { [key: string]: string } = {
      'py': 'python',
      'java': 'java',
      'cpp': 'cpp',
      'cc': 'cpp',
      'c': 'c',
      'h': 'c',
      'hpp': 'cpp',
      'js': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'jsx': 'javascript',
      'html': 'html',
      'css': 'css',
      'xml': 'xml',
      'json': 'json',
      'sql': 'sql',
      'sh': 'bash',
      'bash': 'bash',
      'yml': 'yaml',
      'yaml': 'yaml'
    };
    return languageMap[ext] || 'text';
  }

  private highlightCode(code: string, language: string): string {
    // Basic syntax highlighting for common languages
    let highlighted = this.escapeHtml(code);

    if (language === 'python') {
      highlighted = highlighted
        .replace(/\b(def|class|import|from|return|if|else|elif|for|while|try|except|finally|with|as|pass|break|continue)\b/g, '<span class="keyword">$1</span>')
        .replace(/(#.*?)$/gm, '<span class="comment">$1</span>')
        .replace(/'([^']*)'|"([^"]*)"/g, '<span class="string">$&</span>')
        .replace(/\b(\d+)\b/g, '<span class="number">$1</span>');
    } else if (language === 'java') {
      highlighted = highlighted
        .replace(/\b(public|private|protected|static|final|class|interface|extends|implements|import|package|new|return|if|else|for|while|do|try|catch|finally|throw|throws|synchronized|volatile|abstract|native|strictfp|true|false|null|this|super)\b/g, '<span class="keyword">$1</span>')
        .replace(/(\/\/.*?)$/gm, '<span class="comment">$1</span>')
        .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>')
        .replace(/'([^']*)'|"([^"]*)"/g, '<span class="string">$&</span>')
        .replace(/\b(\d+)\b/g, '<span class="number">$1</span>');
    } else if (language === 'cpp' || language === 'c') {
      highlighted = highlighted
        .replace(/\b(int|float|double|char|void|bool|auto|const|static|extern|inline|register|typedef|unsigned|signed|long|short|struct|union|enum|class|template|namespace|using|try|catch|throw|if|else|for|while|do|return|switch|case|default|break|continue|goto|new|delete|nullptr|true|false|this|virtual|override|final|explicit|operator|friend|public|private|protected)\b/g, '<span class="keyword">$1</span>')
        .replace(/(\/\/.*?)$/gm, '<span class="comment">$1</span>')
        .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>')
        .replace(/'([^']*)'|"([^"]*)"/g, '<span class="string">$&</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="number">$1</span>');
    } else if (language === 'javascript' || language === 'typescript') {
      highlighted = highlighted
        .replace(/\b(function|const|let|var|return|if|else|for|while|do|try|catch|finally|throw|class|extends|import|export|default|async|await|yield|new|this|super|static|get|set|typeof|instanceof|in|of|delete|void|null|undefined|true|false|switch|case|break|continue)\b/g, '<span class="keyword">$1</span>')
        .replace(/(\/\/.*?)$/gm, '<span class="comment">$1</span>')
        .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>')
        .replace(/'([^']*)'|"([^"]*)"|`([^`]*)`/g, '<span class="string">$&</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="number">$1</span>');
    }

    return highlighted;
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  copyCode(): void {
    navigator.clipboard.writeText(this.code).then(() => {
      this.snackBar.open('Код скопирован в буфер обмена', 'Закрыть', { duration: 2000 });
    });
  }

  downloadCode(): void {
    const blob = new Blob([this.code], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.fileName;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  closeDialog(): void {
    this.dialogRef.close();
  }
}



