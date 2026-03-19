import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { ChatFolderService } from '../../../core/services/chat-folder.service';
import { ChatService } from '../../../core/services/chat.service';
import { ChatFolder } from '../../../core/models/chat-folder.model';
import { Chat } from '../../../core/models/chat.model';

@Component({
  selector: 'app-manage-folders-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule,
    MatButtonModule, MatFormFieldModule, MatInputModule,
    MatListModule, MatIconModule, MatSelectModule
  ],
  template: `
    <h2 mat-dialog-title>Manage Folders</h2>
    <mat-dialog-content>
      <div *ngIf="!isCreating" class="folders-list">
         <mat-list>
            <mat-list-item *ngFor="let folder of folders">
               <mat-icon matListItemIcon>folder</mat-icon>
               <div matListItemTitle>{{ folder.name }}</div>
               <button mat-icon-button (click)="deleteFolder(folder.id)">
                  <mat-icon color="warn">delete</mat-icon>
               </button>
            </mat-list-item>
         </mat-list>
         <button mat-button class="add-btn" (click)="isCreating = true">
            <mat-icon>add</mat-icon> Create New Folder
         </button>
      </div>

      <div *ngIf="isCreating" class="create-form">
         <mat-form-field appearance="outline">
            <mat-label>Folder Name</mat-label>
            <input matInput [(ngModel)]="newFolderName">
         </mat-form-field>
         
         <mat-form-field appearance="outline">
            <mat-label>Icon (Emoji)</mat-label>
            <input matInput [(ngModel)]="newFolderIcon" placeholder="📁">
         </mat-form-field>

         <mat-form-field appearance="outline">
            <mat-label>Select Chats</mat-label>
            <mat-select multiple [(ngModel)]="selectedChatIds">
               <mat-option *ngFor="let chat of availableChats" [value]="chat.id">
                  {{ chat.title || 'Private Chat' }}
               </mat-option>
            </mat-select>
         </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">{{ isCreating ? 'Cancel' : 'Close' }}</button>
      <button mat-raised-button color="primary" *ngIf="isCreating" 
              [disabled]="!newFolderName" (click)="createFolder()">
         Create
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .folders-list { min-height: 200px; }
    .add-btn { width: 100%; margin-top: 10px; }
    .create-form { display: flex; flex-direction: column; gap: 10px; padding-top: 10px; }
    mat-form-field { width: 100%; }
  `]
})
export class ManageFoldersDialogComponent implements OnInit {
  folders: ChatFolder[] = [];
  availableChats: Chat[] = [];

  isCreating = false;
  newFolderName = '';
  newFolderIcon = '📁';
  selectedChatIds: number[] = [];

  constructor(
    private dialogRef: MatDialogRef<ManageFoldersDialogComponent>,
    private folderService: ChatFolderService,
    private chatService: ChatService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  ngOnInit() {
      this.loadFolders();
      this.loadChats();
  }

  loadFolders() {
      this.folderService.getUserFolders().subscribe(list => this.folders = list);
  }

  loadChats() {
      this.chatService.getChats().subscribe((list: Chat[]) => this.availableChats = list);
  }

  createFolder() {
      this.folderService.createFolder({
          name: this.newFolderName,
          icon: this.newFolderIcon,
          chatIds: this.selectedChatIds
      }).subscribe(() => {
          this.isCreating = false;
          this.newFolderName = '';
          this.selectedChatIds = [];
          this.loadFolders();
      });
  }

  deleteFolder(id: number) {
      if(confirm('Delete folder?')) {
          this.folderService.deleteFolder(id).subscribe(() => this.loadFolders());
      }
  }

  onCancel() {
      if (this.isCreating) {
          this.isCreating = false;
      } else {
          this.dialogRef.close(true); // Close and refresh parent
      }
  }
}

