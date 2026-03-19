import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { StickerService } from '../../../core/services/sticker.service';
import { StickerPack, Sticker } from '../../../core/models/sticker.model';

@Component({
  selector: 'app-create-sticker-pack-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>Create Sticker Pack</h2>
    <mat-dialog-content>
      <div class="step-1" *ngIf="!createdPack">
        <mat-form-field appearance="fill" class="full-width">
          <mat-label>Pack Name</mat-label>
          <input matInput [(ngModel)]="packName" placeholder="My Cool Stickers">
        </mat-form-field>
        <button mat-raised-button color="primary" (click)="createPack()" [disabled]="!packName">
          Create Pack
        </button>
      </div>

      <div class="step-2" *ngIf="createdPack">
        <h3>{{ createdPack.name }}</h3>
        <p>Add stickers to your pack</p>
        
        <div class="stickers-grid">
          <div *ngFor="let s of createdPack.stickers" class="sticker-item">
            <img [src]="s.fileUrl" class="sticker-img">
          </div>
          
          <div class="add-sticker-btn" (click)="fileInput.click()">
            <mat-icon>add</mat-icon>
            <input #fileInput type="file" hidden (change)="onFileSelected($event)" accept="image/*,video/*">
          </div>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Done</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .full-width { width: 100%; }
    .stickers-grid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 16px;
    }
    .sticker-item { 
      width: 60px; height: 60px; border-radius: 8px; overflow: hidden; background: #f0f0f0;
    }
    .sticker-img { width: 100%; height: 100%; object-fit: contain; }
    .add-sticker-btn {
      width: 60px; height: 60px; border-radius: 8px; border: 2px dashed #ccc;
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .add-sticker-btn:hover { background: #f9f9f9; border-color: #999; }
  `]
})
export class CreateStickerPackDialogComponent {
  packName = '';
  createdPack: StickerPack | null = null;

  constructor(
    private stickerService: StickerService,
    private dialogRef: MatDialogRef<CreateStickerPackDialogComponent>
  ) {}

  createPack(): void {
    if (!this.packName) return;
    this.stickerService.createPack(this.packName).subscribe(pack => {
      this.createdPack = pack;
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file && this.createdPack) {
      this.stickerService.addSticker(this.createdPack.id, file).subscribe(sticker => {
        if (this.createdPack) {
            this.createdPack.stickers.push(sticker);
        }
      });
    }
  }
}

