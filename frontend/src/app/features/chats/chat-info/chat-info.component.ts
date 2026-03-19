import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatMenuModule } from '@angular/material/menu';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Chat } from '../../../core/models/chat.model';
import { ChatService } from '../../../core/services/chat.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-chat-info',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule,
    MatButtonModule, MatIconModule, MatTabsModule,
    MatFormFieldModule, MatInputModule, MatSlideToggleModule,
    MatExpansionModule, MatMenuModule
  ],
  template: `
    <div class="chat-info-dialog">
      <div class="header">
        <h3 mat-dialog-title>Chat Info</h3>
        <button mat-icon-button (click)="closeDialog()"><mat-icon>close</mat-icon></button>
      </div>

      <mat-dialog-content class="content-scroll">
        <div class="chat-profile">
          <div class="avatar-large" [style.background-image]="chat.avatarUrl ? 'url(' + chat.avatarUrl + ')' : ''">
            <span *ngIf="!chat.avatarUrl">{{ (chat.title || 'C').charAt(0).toUpperCase() }}</span>
          </div>
          
          <div class="name-section">
            <div *ngIf="!isEditingName" class="name-display">
               <h2>{{ getDisplayName() }}</h2>
               <button mat-icon-button *ngIf="chat.type !== 'PRIVATE'" (click)="isEditingName = true">
                 <mat-icon>edit</mat-icon>
               </button>
            </div>
            <div *ngIf="isEditingName && chat.type !== 'PRIVATE'" class="name-edit">
               <input [(ngModel)]="editName" class="edit-input" (keyup.enter)="saveName()">
               <button mat-icon-button (click)="saveName()"><mat-icon>check</mat-icon></button>
               <button mat-icon-button (click)="isEditingName = false"><mat-icon>close</mat-icon></button>
            </div>
            <span class="chat-type">
              <ng-container *ngIf="chat.type === 'PRIVATE'">Private Chat</ng-container>
              <ng-container *ngIf="chat.type === 'GROUP'">Group</ng-container>
              <ng-container *ngIf="chat.type !== 'PRIVATE' && chat.type !== 'GROUP'">Channel</ng-container>
            </span>
          </div>

          <div *ngIf="chat.type === 'PRIVATE'" class="profile-details">
             <p class="username">{{'@'}}{{ getInitialUsername() }}</p>
             <p *ngIf="getOtherUser()?.bio" class="bio">{{ getOtherUser()?.bio }}</p>
             <p *ngIf="getOtherUser()?.phoneNumber" class="phone">{{ getOtherUser()?.phoneNumber }}</p>
          </div>
          
          <div *ngIf="chat.type === 'PRIVATE'" class="common-groups-section">
             <h3>Common Groups</h3>
             <div *ngIf="commonGroups.length === 0" class="empty-state">No common groups</div>
             <div *ngFor="let g of commonGroups" class="common-group-item">
                <div class="common-avatar">{{ g.title.charAt(0) }}</div>
                <span>{{ g.title }}</span>
             </div>
          </div>
        </div>

        <mat-tab-group>
          <mat-tab label="Media">
             <div class="media-container">
                <div *ngIf="images.length > 0">
                   <h4>Images & Videos</h4>
                   <div class="media-grid">
                      <div *ngFor="let att of images" class="media-item" (click)="openMedia(att)">
                         <img *ngIf="att.type === 'IMAGE'" [src]="att.fileUrl" class="media-preview">
                         <video *ngIf="att.type === 'VIDEO'" [src]="att.fileUrl" class="media-preview"></video>
                      </div>
                   </div>
                </div>
                
                <div *ngIf="audioFiles.length > 0">
                    <h4>Audio & Voice</h4>
                    <div *ngFor="let att of audioFiles" class="audio-item">
                       <mat-icon>audiotrack</mat-icon>
                       <audio [src]="att.fileUrl" controls></audio>
                       <span class="file-date">{{ att.uploadedAt | date: 'shortDate' }}</span>
                    </div>
                </div>

                <div *ngIf="gifs.length > 0">
                    <h4>GIFs</h4>
                    <div class="media-grid">
                       <div *ngFor="let att of gifs" class="media-item">
                          <img [src]="att.fileUrl" class="media-preview">
                       </div>
                    </div>
                </div>
             </div>
          </mat-tab>
          
          <mat-tab label="Files">
             <div class="files-list">
                <div *ngFor="let att of documents" class="file-row">
                   <mat-icon class="file-icon">insert_drive_file</mat-icon>
                   <div class="file-info">
                      <a [href]="att.fileUrl" target="_blank" class="file-name">{{ att.fileName }}</a>
                      <span class="file-size">{{ formatSize(att.fileSize) }} • {{ att.uploadedAt | date: 'short' }}</span>
                   </div>
                </div>
                <div *ngIf="documents.length === 0" class="empty-state">No files</div>
             </div>
          </mat-tab>
          
          <mat-tab label="Links">
             <div class="links-list">
                <div *ngFor="let link of links" class="link-row">
                   <mat-icon>link</mat-icon>
                   <a [href]="link.url" target="_blank">{{ link.url }}</a>
                </div>
                 <div *ngIf="links.length === 0" class="empty-state">No links shared</div>
             </div>
          </mat-tab>
          
          <mat-tab label="Members" *ngIf="chat.type !== 'PRIVATE'">
             <div class="members-list">
                <div class="add-member" *ngIf="isAdminOrOwner">
                   <button mat-button (click)="addMember()">
                      <mat-icon>person_add</mat-icon> Add Member
                   </button>
                </div>
                <div *ngFor="let m of chat.members" class="member-item">
                   <div class="member-avatar">{{ m.username.charAt(0) }}</div>
                   <div class="member-info">
                      <span class="member-name">{{ m.username }}</span>
                      <span class="member-status" [class.online]="m.online">{{ m.online ? 'Online' : 'Offline' }}</span>
                   </div>
                   <span class="member-role" *ngIf="m.role">{{ m.role }}</span>
                   
                   <button mat-icon-button [matMenuTriggerFor]="memberMenu" *ngIf="isAdminOrOwner && m.id !== myId">
                      <mat-icon>more_vert</mat-icon>
                   </button>
                   <mat-menu #memberMenu="matMenu">
                      <button mat-menu-item *ngIf="chat.role === 'OWNER'" (click)="updateRole(m.id, 'ADMIN')">Promote to Admin</button>
                      <button mat-menu-item *ngIf="chat.role === 'OWNER'" (click)="updateRole(m.id, 'MEMBER')">Demote to Member</button>
                      <button mat-menu-item class="warn-text" (click)="kickMember(m.id)">Remove from group</button>
                   </mat-menu>
                </div>
             </div>
          </mat-tab>

          <mat-tab label="Settings" *ngIf="chat.type !== 'PRIVATE' && isAdminOrOwner">
            <div class="settings-list">
               <div class="setting-item">
                  <div class="setting-label">
                     <mat-icon>link</mat-icon>
                     <span>Invite Link</span>
                  </div>
                  <div class="setting-value">{{ getChatLink() }}</div>
               </div>
               
               <div class="setting-item">
                  <div class="setting-label">
                     <mat-icon>timer</mat-icon>
                     <span>Auto-delete Messages</span>
                  </div>
                  <select [(ngModel)]="autoDeleteSeconds" (change)="updateSettings()">
                      <option [value]="0">Off</option>
                      <option [value]="3600">1 Hour</option>
                      <option [value]="86400">24 Hours</option>
                      <option [value]="604800">1 Week</option>
                      <option [value]="2592000">1 Month</option>
                  </select>
               </div>

               <div class="setting-item">
                  <div class="setting-label">
                     <mat-icon>sd_storage</mat-icon>
                     <span>Heavy Files Cleanup</span>
                  </div>
                   <select [(ngModel)]="heavyFileSeconds" (change)="updateSettings()">
                      <option [value]="0">Off</option>
                      <option [value]="86400">24 Hours</option>
                      <option [value]="604800">1 Week</option>
                      <option [value]="2592000">1 Month</option>
                   </select>
               </div>
               
               <div class="setting-item">
                  <mat-slide-toggle [(ngModel)]="isPublic" (change)="updateSettings()">Public Group</mat-slide-toggle>
               </div>

               <div class="setting-item" *ngIf="chat.role === 'OWNER'">
                   <button mat-flat-button color="warn" (click)="deleteChat()">Delete Group</button>
               </div>
            </div>
          </mat-tab>
        </mat-tab-group>
      </mat-dialog-content>
    </div>
  `,
  styles: [`
    .chat-info-dialog { display: flex; flex-direction: column; height: 100%; max-height: 85vh; min-width: 360px; overflow: hidden; }
    .header { height: 56px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; border-bottom: 1px solid #eee; flex-shrink: 0; }
    .content-scroll { flex: 1; overflow-y: auto; padding: 0; }
    
    .chat-profile { padding: 24px; display: flex; flex-direction: column; align-items: center; gap: 16px; background: #f9f9f9; border-bottom: 1px solid #eee; }
    .avatar-large { width: 96px; height: 96px; border-radius: 50%; background: #ccc; display: flex; align-items: center; justify-content: center; font-size: 36px; color: white; background-size: cover; }
    
    .name-section { text-align: center; width: 100%; }
    .name-display { display: flex; align-items: center; justify-content: center; gap: 8px; }
    .name-display h2 { margin: 0; font-size: 20px; font-weight: 600; }
    .name-edit { display: flex; align-items: center; gap: 4px; justify-content: center; }
    .edit-input { font-size: 18px; padding: 4px 8px; border: 1px solid #ccc; border-radius: 4px; width: 200px; }
    .chat-type { display: block; font-size: 12px; color: #666; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.5px; }

    .profile-details { text-align: center; width: 100%; border-top: 1px solid #eee; padding-top: 12px; margin-top: 8px; }
    .username { font-size: 16px; color: #3f51b5; font-weight: 500; margin: 0; }
    .bio { margin: 4px 0; color: #555; font-style: italic; }
    .phone { margin: 4px 0; color: #777; font-size: 13px; }

    .common-groups-section { width: 100%; margin-top: 12px; text-align: left; }
    .common-groups-section h3 { font-size: 14px; margin-bottom: 8px; color: #666; }
    .common-group-item { display: flex; align-items: center; gap: 8px; padding: 6px; border-bottom: 1px solid #eee; }
    .common-avatar { width: 24px; height: 24px; border-radius: 50%; background: #ddd; display: flex; align-items: center; justify-content: center; font-size: 10px; }

    .media-container, .files-list, .links-list, .members-list, .settings-list { padding: 16px; }
    .media-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-bottom: 16px; }
    .media-item { aspect-ratio: 1; cursor: pointer; overflow: hidden; border-radius: 4px; background: #eee; }
    .media-preview { width: 100%; height: 100%; object-fit: cover; }
    
    .audio-item { display: flex; align-items: center; gap: 8px; padding: 8px; background: #f5f5f5; border-radius: 8px; margin-bottom: 8px; }
    .file-date { font-size: 10px; color: #777; margin-left: auto; }
    
    .file-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
    .file-icon { color: #666; }
    .file-info { display: flex; flex-direction: column; }
    .file-name { font-weight: 500; text-decoration: none; color: #333; }
    .file-size { font-size: 11px; color: #888; }
    
    .link-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
    .link-row a { color: #007bff; text-decoration: none; word-break: break-all; }
    
    .member-item { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
    .member-avatar { width: 40px; height: 40px; border-radius: 50%; background: #e0e0e0; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #555; }
    .member-info { flex: 1; display: flex; flex-direction: column; }
    .member-name { font-weight: 500; }
    .member-status { font-size: 12px; color: #999; }
    .member-status.online { color: #4caf50; }
    .member-role { font-size: 10px; background: #e0e0e0; padding: 2px 6px; border-radius: 4px; color: #555; }
    
    .setting-item { display: flex; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #f0f0f0; gap: 12px; }
    .setting-label { display: flex; align-items: center; gap: 12px; color: #333; }
    .setting-value { color: #666; font-size: 12px; }
    .warn-text { color: #f44336; }
    .empty-state { text-align: center; color: #999; font-style: italic; padding: 20px; }
  `]
})
export class ChatInfoComponent implements OnInit {
  chat!: Chat;
  isEditingName = false;
  editName = '';

  // Settings
  autoDeleteSeconds = 0;
  heavyFileSeconds = 0;
  isPublic = false;

  attachments: any[] = [];
  images: any[] = [];
  audioFiles: any[] = [];
  gifs: any[] = [];
  documents: any[] = [];
  links: any[] = [];
  commonGroups: any[] = [];

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private dialogRef: MatDialogRef<ChatInfoComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
      if (data && data.chat) {
          this.chat = data.chat;
      }
  }

  ngOnInit() {
      this.editName = this.chat.title || '';
      this.loadAttachments();
      // Init settings from chat object
      this.autoDeleteSeconds = this.chat.autoDeleteSeconds || 0;
      this.heavyFileSeconds = this.chat.heavyFileAutoDeleteSeconds || 0;
      this.isPublic = this.chat.isPublic || false;
  }

  loadAttachments() {
      this.chatService.getChatAttachments(this.chat.id).subscribe(atts => {
          this.attachments = atts;
          // Could filter into images/files here if needed
          // this.images = atts.filter(a => a.type === 'IMAGE' || a.type === 'VIDEO');
      });
  }

  saveName() {
      this.chatService.updateChatSettings(this.chat.id, { title: this.editName }).subscribe(updated => {
          this.chat = updated;
          this.isEditingName = false;
      });
  }

  updateSettings() {
      const payload = {
          autoDeleteSeconds: +this.autoDeleteSeconds,
          heavyFileAutoDeleteSeconds: +this.heavyFileSeconds,
          isPublic: this.isPublic
      };
      this.chatService.updateChatSettings(this.chat.id, payload).subscribe(updated => {
          this.chat = updated;
      });
  }

  updateRole(memberId: number, newRole: string) {
      if(confirm('Change role to ' + newRole + '?')) {
          this.chatService.updateMemberRole(this.chat.id, memberId, newRole).subscribe(() => {
              alert('Role updated');
          });
      }
  }

  kickMember(memberId: number) {
      if (confirm('Are you sure you want to remove this member?')) {
          this.chatService.removeMember(this.chat.id, memberId).subscribe(() => {
              this.chat.members = this.chat.members.filter(m => m.id !== memberId);
          });
      }
  }

  deleteChat() {
      if (confirm('Are you sure you want to delete this group? This action cannot be undone.')) {
          this.chatService.deleteChat(this.chat.id).subscribe(() => {
              this.dialogRef.close();
              // Navigate away?
          });
      }
  }

  addMember() {
     // Trigger add member from parent or here?
     // Since this is a dialog, we might want to open another dialog on top or emit event
     // For simplicity, let's just close and tell parent to open add member dialog?
     // Or better, implement add member inside this dialog or separate component
     alert('Please use the chat menu for now to add members');
  }

  formatSize(bytes: number): string {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  openMedia(att: any) {
      window.open(att.fileUrl, '_blank');
  }

  get isAdminOrOwner(): boolean {
      return this.chat.role === 'OWNER' || this.chat.role === 'ADMIN';
  }

  get myId(): number | undefined {
      return this.authService.currentUser()?.id;
  }

  getOtherUser(): any {
      if (this.chat.type === 'PRIVATE') {
          const myId = this.authService.currentUser()?.id;
          return this.chat.members ? this.chat.members.find((m: any) => m.id !== myId) : null;
      }
      return null;
  }

  getDisplayName(): string {
      if (this.chat.type === 'PRIVATE') {
          const u = this.getOtherUser();
          return u ? (u.username) : (this.chat.title || '');
      }
      return this.chat.title || '';
  }

  getInitialUsername(): string {
      const u = this.getOtherUser();
      return u ? u.username : this.chat.title || '';
  }

  getChatLink(): string {
      return this.chat.link || 'None';
  }

  closeDialog() {
      this.dialogRef.close(this.chat);
  }
}



