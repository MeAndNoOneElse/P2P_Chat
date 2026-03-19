import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ChatService } from '../../../core/services/chat.service';

@Component({
  selector: 'app-create-group-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule,
    MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule
  ],
  template: `
    <h2 mat-dialog-title>Create New Chat</h2>
    <mat-dialog-content>
      <div class="form-container">
        <mat-form-field appearance="outline">
          <mat-label>Chat Type</mat-label>
          <mat-select [(ngModel)]="type">
            <mat-option value="GROUP">Group</mat-option>
            <mat-option value="CHANNEL">Channel</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Title</mat-label>
          <input matInput [(ngModel)]="title" placeholder="e.g. My Team">
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <textarea matInput [(ngModel)]="description" rows="3"></textarea>
        </mat-form-field>
        
        <p class="hint" *ngIf="type === 'CHANNEL'">
          Channels are for broadcasting messages to unlimited audiences.
        </p>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" 
              [disabled]="!title.trim()"
              (click)="createChat()">
        Create
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-container { display: flex; flex-direction: column; gap: 12px; min-width: 320px; padding-top: 8px; }
    .hint { font-size: 12px; color: #666; margin: 0; }
  `]
})
export class CreateGroupDialogComponent {
  title = '';
  description = '';
  type: 'GROUP' | 'CHANNEL' = 'GROUP';

  constructor(
    private dialogRef: MatDialogRef<CreateGroupDialogComponent>,
    private chatService: ChatService
  ) {}

  createChat(): void {
    if (!this.title.trim()) return;

    // Assuming createGroup exists in ChatService, or use createChat generic
    // Currently ChatService might only have createOrGetChat(userId)
    // We need to implement createGroup in ChatService

    // Temporary logic until Service is updated
    this.chatService.createGroup({
      title: this.title,
      description: this.description,
      type: this.type
    }).subscribe({
      next: (chat) => this.dialogRef.close(chat),
      error: (err) => console.error(err)
    });
  }
}

