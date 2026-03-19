import { Injectable } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

export type FilePreviewType = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'PDF' | 'DOCUMENT' | 'ARCHIVE' | 'CODE' | 'UNKNOWN';

export interface FileMetadata {
  name: string;
  type: FilePreviewType;
  size: number;
  mimeType: string;
  previewUrl?: string;
  isPreviewable: boolean;
  duration?: number; // для видео/аудио
}

@Injectable({ providedIn: 'root' })
export class FilePreviewService {
  // Максимальные размеры для предпросмотра (в байтах)
  private readonly MAX_IMAGE_SIZE = 50 * 1024 * 1024; // 50 МБ
  private readonly MAX_VIDEO_PREVIEW_SIZE = 500 * 1024 * 1024; // 500 МБ
  private readonly MAX_AUDIO_SIZE = 100 * 1024 * 1024; // 100 МБ
  private readonly MAX_PDF_SIZE = 100 * 1024 * 1024; // 100 МБ

  private previewCache = new Map<string, SafeResourceUrl>();
  private metadataCache = new Map<string, FileMetadata>();

  constructor(private sanitizer: DomSanitizer) {}

  // Определить тип файла
  getFileType(mimeType: string, filename: string): FilePreviewType {
    const lowerName = filename.toLowerCase();
    const lowerMime = mimeType.toLowerCase();

    if (lowerMime.startsWith('image/')) return 'IMAGE';
    if (lowerMime.startsWith('video/')) return 'VIDEO';
    if (lowerMime.startsWith('audio/')) return 'AUDIO';
    if (lowerMime === 'application/pdf' || lowerName.endsWith('.pdf')) return 'PDF';

    // Code files detection
    const codeExtensions = ['.py', '.java', '.cpp', '.cc', '.c', '.h', '.hpp', '.js', '.ts', '.tsx', '.jsx', '.html', '.css', '.xml', '.json', '.sql', '.sh', '.bash', '.yml', '.yaml', '.rb', '.php', '.go', '.rs', '.kt', '.scala', '.swift'];
    if (codeExtensions.some(ext => lowerName.endsWith(ext)) || lowerMime.includes('text/') || lowerMime.includes('javascript') || lowerMime.includes('xml') || lowerMime.includes('json')) {
      return 'CODE';
    }

    if (lowerMime.includes('document') || lowerMime.includes('word') || lowerMime.includes('sheet') || lowerName.endsWith('.doc') || lowerName.endsWith('.docx') || lowerName.endsWith('.xls') || lowerName.endsWith('.xlsx')) {
      return 'DOCUMENT';
    }

    if (lowerMime.includes('zip') || lowerMime.includes('rar') || lowerMime.includes('7z') || lowerMime.includes('archive') || lowerName.endsWith('.zip') || lowerName.endsWith('.rar') || lowerName.endsWith('.7z')) {
      return 'ARCHIVE';
    }

    return 'UNKNOWN';
  }

  // Получить метаданные файла
  async getFileMetadata(file: File): Promise<FileMetadata> {
    const cacheKey = `${file.name}-${file.size}-${file.lastModified}`;

    if (this.metadataCache.has(cacheKey)) {
      return this.metadataCache.get(cacheKey)!;
    }

    const type = this.getFileType(file.type, file.name);
    const isPreviewable = this.isFilePreviewable(type, file.size);

    let duration: number | undefined;
    if ((type === 'VIDEO' || type === 'AUDIO') && file.size < this.MAX_VIDEO_PREVIEW_SIZE) {
      duration = await this.getMediaDuration(file);
    }

    const metadata: FileMetadata = {
      name: file.name,
      type,
      size: file.size,
      mimeType: file.type,
      isPreviewable,
      duration
    };

    this.metadataCache.set(cacheKey, metadata);
    return metadata;
  }

  // Создать превью для файла
  createPreview(file: File): SafeResourceUrl | null {
    const type = this.getFileType(file.type, file.name);

    if (!this.isFilePreviewable(type, file.size)) {
      return null;
    }

    const cacheKey = `${file.name}-${file.size}-${file.lastModified}`;
    if (this.previewCache.has(cacheKey)) {
      return this.previewCache.get(cacheKey)!;
    }

    let previewUrl: SafeResourceUrl | null = null;

    if (type === 'IMAGE') {
      previewUrl = this.createImagePreview(file);
    } else if (type === 'VIDEO') {
      previewUrl = this.createVideoPreview(file);
    } else if (type === 'AUDIO') {
      previewUrl = this.createAudioPreview(file);
    }

    if (previewUrl) {
      this.previewCache.set(cacheKey, previewUrl);
    }

    return previewUrl;
  }

  // Проверить можно ли показать превью
  isFilePreviewable(type: FilePreviewType, size: number): boolean {
    switch (type) {
      case 'IMAGE':
        return size <= this.MAX_IMAGE_SIZE;
      case 'VIDEO':
        return size <= this.MAX_VIDEO_PREVIEW_SIZE;
      case 'AUDIO':
        return size <= this.MAX_AUDIO_SIZE;
      case 'PDF':
        return size <= this.MAX_PDF_SIZE;
      case 'CODE':
        return size <= 5 * 1024 * 1024; // 5 МБ для кода
      default:
        return false;
    }
  }

  // Получить иконку для типа файла
  getFileIcon(type: FilePreviewType): string {
    const icons: Record<FilePreviewType, string> = {
      IMAGE: 'image',
      VIDEO: 'videocam',
      AUDIO: 'audiotrack',
      PDF: 'picture_as_pdf',
      DOCUMENT: 'description',
      ARCHIVE: 'folder_zip',
      CODE: 'code',
      UNKNOWN: 'insert_drive_file'
    };
    return icons[type] || 'insert_drive_file';
  }

  // Получить цвет для типа файла
  getFileColor(type: FilePreviewType): string {
    const colors: Record<FilePreviewType, string> = {
      IMAGE: '#FF6B6B',
      VIDEO: '#4ECDC4',
      AUDIO: '#45B7D1',
      PDF: '#FFA07A',
      DOCUMENT: '#98D8C8',
      ARCHIVE: '#F7DC6F',
      CODE: '#BB8FCE',
      UNKNOWN: '#95A5A6'
    };
    return colors[type] || '#95A5A6';
  }

  // Кэш очистки
  clearCache(): void {
    this.previewCache.clear();
    this.metadataCache.clear();
  }

  // ===== Приватные методы =====

  private createImagePreview(file: File): SafeResourceUrl {
    const url = URL.createObjectURL(file);
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  private createVideoPreview(file: File): SafeResourceUrl {
    const url = URL.createObjectURL(file);
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  private createAudioPreview(file: File): SafeResourceUrl {
    const url = URL.createObjectURL(file);
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  private async getMediaDuration(file: File): Promise<number> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const media = new Audio(url);

      const cleanup = () => {
        URL.revokeObjectURL(url);
        media.removeEventListener('loadedmetadata', onLoaded);
        media.removeEventListener('error', onError);
      };

      const onLoaded = () => {
        cleanup();
        resolve(media.duration);
      };

      const onError = () => {
        cleanup();
        resolve(0);
      };

      media.addEventListener('loadedmetadata', onLoaded, { once: true });
      media.addEventListener('error', onError, { once: true });
      media.load();
    });
  }

  // Форматировать длительность (mm:ss)
  formatDuration(seconds: number): string {
    if (!seconds || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  // Форматировать размер файла
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Б';
    const k = 1024;
    const sizes = ['Б', 'КБ', 'МБ', 'ГБ'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Валидация файла
  validateFile(file: File, maxSize: number = 5 * 1024 * 1024 * 1024): { valid: boolean; error?: string } {
    if (file.size === 0) {
      return { valid: false, error: 'Файл пуст' };
    }
    if (file.size > maxSize) {
      return { valid: false, error: `Файл слишком большой (максимум ${this.formatFileSize(maxSize)})` };
    }
    if (!file.name || file.name.trim() === '') {
      return { valid: false, error: 'Имя файла пусто' };
    }
    return { valid: true };
  }
}



