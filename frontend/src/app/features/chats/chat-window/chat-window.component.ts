import {
  Component, Input, Output, EventEmitter,
  OnInit, OnDestroy, OnChanges, SimpleChanges,
  signal, ViewChild, ElementRef, AfterViewChecked
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MarkdownModule } from 'ngx-markdown';
import { Chat } from '../../../core/models/chat.model';
import { Message, Attachment, Reaction } from '../../../core/models/message.model';
import { MessageService } from '../../../core/services/message.service';
import { WebsocketService } from '../../../core/services/websocket.service';
import { AuthService } from '../../../core/services/auth.service';
import { FileService } from '../../../core/services/file.service';
import { ReactionService } from '../../../core/services/reaction.service';
import { PushNotificationService } from '../../../core/services/push-notification.service';
import { StickerPickerComponent } from '../sticker-picker/sticker-picker.component';
import { AddMemberDialogComponent } from '../add-member-dialog/add-member-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { ChatService } from '../../../core/services/chat.service';
import { ChatInfoComponent } from '../chat-info/chat-info.component';
import { FilePreviewDialogComponent } from '../../../shared/components/file-preview-dialog/file-preview-dialog.component';
import { FileManagerDialogComponent } from '../../../shared/components/file-manager-dialog/file-manager-dialog.component';
import { AttachmentDisplayComponent } from '../../../shared/components/attachment-display/attachment-display.component';
import { UploadProgressIndicatorComponent } from '../../../shared/components/upload-progress-indicator/upload-progress-indicator.component';

@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DatePipe,
    MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatProgressBarModule,
    MatTooltipModule, MatMenuModule, MatSnackBarModule,
    MarkdownModule, StickerPickerComponent, AddMemberDialogComponent,
    AttachmentDisplayComponent, UploadProgressIndicatorComponent
  ],
  template: `
    <div class="chat-container-flex">
    <div class="chat-window" (click)="showStickers = false">
      <!-- Header -->
      <div class="chat-header" (click)="toggleInfo()">

        <button mat-icon-button (click)="back.emit(); $event.stopPropagation()" class="back-btn">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <div class="header-avatar" [style.background-image]="chat.avatarUrl ? 'url(' + chat.avatarUrl + ')' : ''">
          <span *ngIf="!chat.avatarUrl">{{ chatName.charAt(0).toUpperCase() }}</span>
        </div>
        <div class="header-info">
          <span class="header-name">{{ chatName }}</span>
          <span class="header-status" [class.online]="isOtherOnline" *ngIf="chat.type === 'PRIVATE'">
            {{ isOtherOnline ? 'онлайн' : 'не в сети' }}
          </span>
          <span class="header-status" *ngIf="chat.type !== 'PRIVATE'">
            {{ chat.membersCount }} участников
          </span>
        </div>
        <div class="header-actions">
           <!-- Pinned message preview if any -->
           <div *ngIf="pinnedMessage()" class="pinned-msg-preview" (click)="scrollToMessage(pinnedMessage()!.id!)">
             <div class="pinned-line"></div>
             <div class="pinned-content">
               <div class="pinned-title">Pinned Message</div>
               <div class="pinned-text">{{ pinnedMessage()!.content || 'Attachment' }}</div>
             </div>
             <button mat-icon-button (click)="unpinMessage(pinnedMessage()!.id!); $event.stopPropagation()">
               <mat-icon>close</mat-icon>
             </button>
           </div>
           
           <button mat-icon-button [matMenuTriggerFor]="chatMenu" (click)="$event.stopPropagation()">
             <mat-icon>more_vert</mat-icon>
           </button>
           <mat-menu #chatMenu="matMenu">
             <button mat-menu-item (click)="toggleInfo()">
               <mat-icon>info</mat-icon> Информация о чате
             </button>
             <button mat-menu-item (click)="clearHistory()">Очистить историю</button>
             <button mat-menu-item (click)="deleteChat()">Delete Chat</button>
             <button mat-menu-item *ngIf="chat.type === 'GROUP' && isOwnerOrAdmin" (click)="addMember()">Add Member</button>
             <button mat-menu-item *ngIf="chat.type === 'GROUP'" (click)="leaveGroup()">Покинуть группу</button>
           </mat-menu>
        </div>
      </div>

      <!-- Messages -->
      <div class="messages-container" #messagesContainer>
        <div *ngIf="loading" class="loading-msgs">
          <mat-spinner diameter="32"></mat-spinner>
        </div>

        <ng-container *ngFor="let msg of messages()">
          <div class="message-wrapper"
               [class.sent]="msg.senderId === myId"
               [class.received]="msg.senderId !== myId"
               [id]="'msg-' + msg.id">

            <div class="message-bubble"
                 [class.sent]="msg.senderId === myId"
                 [class.received]="msg.senderId !== myId"
                 [class.sticker-bubble]="msg.messageType === 'STICKER'"
                 (contextmenu)="onRightClick($event, msg)">

              <!-- Reply Context -->
              <div *ngIf="msg.replyToId" class="reply-context" (click)="scrollToMessage(msg.replyToId)">
                <div class="reply-line"></div>
                <div class="reply-content">
                  <div class="reply-author">{{ msg.replyToUsername }}</div>
                  <div class="reply-text">{{ msg.replyToContent || 'Attachment' }}</div>
                </div>
              </div>

              <!-- Forward Context -->
              <div *ngIf="msg.forwardFromId" class="forward-header">
                Forwarded from <b>{{ msg.forwardFromTitle || 'Unknown' }}</b>
              </div>

              <div *ngIf="msg.senderId !== myId && chat.type !== 'PRIVATE'" class="msg-sender">{{ msg.senderUsername }}</div>

              <!-- Sticker -->
              <span *ngIf="msg.messageType === 'STICKER' && !isStickerImage(msg.content)" class="msg-sticker">{{ msg.content }}</span>
              <img *ngIf="msg.messageType === 'STICKER' && isStickerImage(msg.content)" [src]="msg.content" class="sticker-img-display" alt="sticker">
              
              <!-- Attachments Gallery -->
              <div *ngIf="msg.attachments && msg.attachments.length > 0" class="attachments-grid">
                <div *ngFor="let att of msg.attachments" class="att-item">
                  <img *ngIf="att.type === 'IMAGE'" [src]="att.fileUrl" (click)="openImage(att.fileUrl)" class="att-img" alt="attachment">
                  <video *ngIf="att.type === 'VIDEO'" [src]="att.fileUrl" controls class="att-video"></video>
                  <audio *ngIf="att.type === 'AUDIO' || att.type === 'VOICE'" [src]="att.fileUrl" controls class="att-audio"></audio>
                  <a *ngIf="att.type === 'DOCUMENT'" [href]="att.fileUrl" target="_blank" class="att-file">
                    <mat-icon>insert_drive_file</mat-icon>
                    <div class="att-file-info">
                      <span class="att-name">{{ att.fileName }}</span>
                      <span class="att-size">{{ formatFileSize(att.fileSize) }}</span>
                    </div>
                  </a>
                </div>
              </div>

              <!-- Legacy Single File -->
              <div *ngIf="!msg.attachments?.length && msg.fileUrl">
                 <img *ngIf="msg.messageType === 'IMAGE'" [src]="msg.fileUrl" class="att-img" (click)="openImage(msg.fileUrl)" alt="image">
              </div>

              <!-- Text Content (Markdown) -->
              <div *ngIf="msg.content && msg.messageType !== 'STICKER'" class="msg-text">
                <markdown [data]="msg.content"></markdown>
              </div>

              <div class="msg-meta">
                <span class="msg-time">{{ msg.sentAt | date:'HH:mm' }}</span>
                <mat-icon *ngIf="msg.senderId === myId" class="read-icon">
                  {{ msg.isRead ? 'done_all' : 'done' }}
                </mat-icon>
              </div>
            </div>
          </div>
        </ng-container>
      </div>
      
      <!-- Hidden Context Menu Trigger -->
      <div style="position: fixed"
           [style.left]="contextMenuPosition.x"
           [style.top]="contextMenuPosition.y"
           [matMenuTriggerFor]="msgContextMenu">
      </div>
      <mat-menu #msgContextMenu="matMenu">
        <button mat-menu-item (click)="startReply(selectedMsg!)">
          <mat-icon>reply</mat-icon> Reply
        </button>
        <button mat-menu-item (click)="forwardMessage(selectedMsg!)">
          <mat-icon>forward</mat-icon> Forward
        </button>
        <button mat-menu-item (click)="pinMessage(selectedMsg!)">
          <mat-icon>push_pin</mat-icon> Pin
        </button>
        <button mat-menu-item (click)="copyText(selectedMsg!.content!)">
          <mat-icon>content_copy</mat-icon> Copy
        </button>
      </mat-menu>

      <!-- Input Area -->
      <app-upload-progress-indicator></app-upload-progress-indicator>
      
      <div class="input-area" (click)="$event.stopPropagation()">
        
        <!-- Reply Preview -->
        <div *ngIf="replyingTo" class="reply-preview-bar">
          <mat-icon>reply</mat-icon>
          <div class="reply-info">
            <span class="reply-to-name">Reply to {{ replyingTo.senderUsername }}</span>
            <span class="reply-to-text">{{ replyingTo.content || 'Attachment' }}</span>
          </div>
          <button mat-icon-button (click)="cancelReply()"><mat-icon>close</mat-icon></button>
        </div>
        
        <!-- File Preview -->
        <div *ngIf="selectedFiles.length > 0" class="file-preview-bar">
           <div *ngFor="let file of selectedFiles; let i = index" class="preview-item">
              <mat-icon class="preview-icon">{{ getFileIcon(file) }}</mat-icon>
              <div class="preview-info">
                 <span class="preview-name" [title]="file.name">{{ file.name }}</span>
                 <span class="preview-size">{{ formatFileSize(file.size) }}</span>
              </div>
              <button mat-icon-button class="remove-btn" (click)="removeFile(i)">
                 <mat-icon>close</mat-icon>
              </button>
           </div>
        </div>

        <!-- Upload Progress -->
        <div *ngIf="uploadProgress > 0 && uploadProgress < 100" class="upload-progress">
          <mat-progress-bar mode="determinate" [value]="uploadProgress"></mat-progress-bar>
        </div>

        <div class="input-row">
          <button mat-icon-button (click)="toggleStickers($event)" [class.active-btn]="showStickers">
            <mat-icon>emoji_emotions</mat-icon>
          </button>
          
          <button mat-icon-button (click)="fileInput.click()">
            <mat-icon>attach_file</mat-icon>
          </button>
          
          <button mat-icon-button (click)="isPreviewMode = !isPreviewMode" [class.active-btn]="isPreviewMode" title="Markdown Preview">
            <mat-icon>{{ isPreviewMode ? 'visibility_off' : 'visibility' }}</mat-icon>
            <span style="font-size: 10px; position:absolute; bottom: 2px;">MD</span>
          </button>
          
          <input #fileInput type="file" multiple hidden (change)="onFileSelected($event)">
          
          <div class="input-container">
              <textarea *ngIf="!isPreviewMode" 
                        class="msg-input-native"
                        [(ngModel)]="messageText"
                        (keyup.ctrl.enter)="sendMessage()"
                        placeholder="Message (Markdown supported)..."
                        rows="2"></textarea>
              
              <div *ngIf="isPreviewMode" class="markdown-preview">
                  <markdown [data]="messageText || '*Preview empty*'"></markdown>
              </div>
          </div>
                    
          <button class="send-btn" (click)="sendMessage()" [disabled]="!messageText.trim() && selectedFiles.length === 0">
            <mat-icon>send</mat-icon>
          </button>
        </div>
        
        <!-- Sticker Picker -->
        <div *ngIf="showStickers" class="sticker-popup" (click)="$event.stopPropagation()">
          <app-sticker-picker (stickerSelected)="sendSticker($event)"></app-sticker-picker>
        </div>
      </div>
    </div>
    </div>
    
    <!-- Lightbox -->
    <div *ngIf="lightboxUrl" class="lightbox" (click)="lightboxUrl = null">
      <img [src]="lightboxUrl" class="lightbox-img" alt="full size">
    </div>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .chat-container-flex { display: flex; height: 100%; width: 100%; overflow: hidden; }
    .chat-window { flex: 1; display: flex; flex-direction: column; height: 100%; background: #f0f2f5; position: relative; min-width: 0;}
    .chat-header {
      cursor: pointer;
      flex-shrink: 0; height: 60px; background: white; border-bottom: 1px solid #ddd;
      display: flex; align-items: center; padding: 0 16px; gap: 12px; z-index: 10;
    }
    .header-avatar {
      width: 40px; height: 40px; border-radius: 50%; background: #ccc;
      display: flex; align-items: center; justify-content: center; background-size: cover;
      color: white; font-weight: bold;
    }
    .header-info { flex: 1; display: flex; flex-direction: column; }
    .header-name { font-weight: 600; font-size: 16px; }
    .header-status { font-size: 12px; color: #666; }
    .header-status.online { color: #4caf50; }
    
    .messages-container {
      flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 8px;
    }
    .message-wrapper { display: flex; flex-direction: column; max-width: 70%; }
    .message-wrapper.sent { align-self: flex-end; align-items: flex-end; }
    .message-wrapper.received { align-self: flex-start; align-items: flex-start; }
    
    .message-bubble {
      background: white; padding: 8px 12px; border-radius: 12px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.1); position: relative;
      min-width: 120px;
    }
    .message-bubble.sent { background: #e3f2fd; border-bottom-right-radius: 4px; }
    .message-bubble.received { border-bottom-left-radius: 4px; }
    
    .msg-sender { font-size: 11px; font-weight: 700; color: #e91e63; margin-bottom: 4px; }
    .msg-text { word-wrap: break-word; white-space: pre-wrap; font-size: 14px; }
    .msg-meta { display: flex; justify-content: flex-end; align-items: center; gap: 4px; font-size: 10px; color: #999; margin-top: 4px; }
    .read-icon { font-size: 14px; width: 14px; height: 14px; }

    .reply-context {
      border-left: 3px solid #3f51b5; background: rgba(63, 81, 181, 0.1);
      padding: 4px 8px; margin-bottom: 6px; border-radius: 4px; cursor: pointer;
    }
    .reply-author { font-size: 11px; font-weight: 700; color: #3f51b5; }
    .reply-text { font-size: 12px; color: #555; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    
    .reply-preview-bar {
      display: flex; align-items: center; gap: 10px; padding: 8px 16px;
      background: #f5f5f5; border-top: 1px solid #ddd;
    }
    .reply-info { flex: 1; display: flex; flex-direction: column; font-size: 12px; }
    .reply-to-name { font-weight: 700; color: #3f51b5; }

    .attachments-grid { display: grid; gap: 4px; margin-bottom: 4px; }
    .att-img { max-width: 100%; border-radius: 8px; cursor: pointer; }
    .att-file { display: flex; align-items: center; gap: 8px; background: #f5f5f5; padding: 8px; border-radius: 8px; text-decoration: none; color: #333; }
    .att-file-info { display: flex; flex-direction: column; font-size: 12px; }
    
    .input-area { background: white; border-top: 1px solid #ddd; display: flex; flex-direction: column; }
    .input-row { display: flex; align-items: flex-end; gap: 8px; padding: 8px 16px; }
    .msg-input-native {
      flex: 1; border: 1px solid #ddd; border-radius: 18px; padding: 8px 12px;
      resize: none; outline: none; font-family: inherit;
    }
    .send-btn { background: #3f51b5; color: white; border: none; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    
    .pinned-msg-preview {
      display: flex; align-items: center; gap: 8px; cursor: pointer; background: #f9f9f9; padding: 4px 12px; border-radius: 16px; font-size: 12px; margin-right: auto;
    }
    .pinned-line { width: 3px; height: 24px; background: #3f51b5; }
    .pinned-content { display: flex; flex-direction: column; }
    .pinned-title { font-weight: 700; color: #3f51b5; }
    
    .lightbox { position: fixed; inset: 0; background: rgba(0,0,0,0.9); display: flex; align-items: center; justify-content: center; z-index: 1000; }
    .lightbox-img { max-width: 90vw; max-height: 90vh; }
    
    .sticker-popup { position: absolute; bottom: 70px; left: 10px; z-index: 100; }

    .file-preview-bar {
      display: flex; flex-direction: column; gap: 4px; padding: 12px 16px;
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); border-top: 2px solid #667eea;
    }
    .files-preview-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 0; font-size: 13px; color: #333; font-weight: 500;
    }
    .files-count {
      display: flex; align-items: center; gap: 6px;
    }
    .files-count mat-icon {
      font-size: 16px; width: 16px; height: 16px;
    }
    .manage-files-btn {
      font-size: 12px; height: 28px; padding: 0 8px; color: #667eea;
    }
    .preview-item {
      display: flex; align-items: center; justify-content: space-between;
      background: white; padding: 8px 12px; border-radius: 6px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.1); gap: 8px;
    }
    .preview-icon {
      font-size: 18px; color: #667eea; flex-shrink: 0;
    }
    .preview-info {
      flex: 1; display: flex; flex-direction: column; min-width: 0;
    }
    .preview-name {
      font-size: 13px; font-weight: 500; color: #333;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .preview-size {
      font-size: 11px; color: #999;
    }
    .remove-btn {
      color: #e91e63; flex-shrink: 0;
    }

    .upload-progress {
      height: 3px; margin: 0;
    }
  `]
})
export class ChatWindowComponent implements OnInit, OnDestroy, OnChanges, AfterViewChecked {
  @Input() chat!: Chat;
  @Output() back = new EventEmitter<void>();
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('msgContextMenu') msgContextMenu: any;

  messages = signal<Message[]>([]);
  loading = false;
  messageText = '';
  selectedFiles: File[] = [];
  uploadProgress = 0;
  showStickers = false;
  isPreviewMode = false;
  lightboxUrl: string | null = null;

  replyingTo: Message | null = null;
  pinnedMessage = signal<Message | null>(null);

  contextMenuPosition = { x: '0px', y: '0px' };
  selectedMsg: Message | null = null;

  // showInfo = false; // Moved to dialog

  private subscription?: Subscription;
  private reactionSub?: Subscription;
  private currentChatId: number | null = null;
  private shouldScroll = false;

  get myId(): number | undefined { return this.authService.currentUser()?.id; }
  get chatName(): string { return this.chat.title || 'Unknown'; }
  get isOtherOnline(): boolean {
     if (this.chat.type === 'PRIVATE') {
        const other = this.chat.members.find(m => m.id !== this.myId);
        return other?.online ?? false;
     }
     return false;
  }

  get isOwnerOrAdmin(): boolean {
    const myRole = this.chat.role;
    return myRole === 'OWNER' || myRole === 'ADMIN';
  }

  constructor(
    private messageService: MessageService,
    private wsService: WebsocketService,
    private authService: AuthService,
    private fileService: FileService,
    private reactionService: ReactionService,
    private pushService: PushNotificationService,
    private dialog: MatDialog,
    private chatService: ChatService
  ) {}

  ngOnInit(): void { this.initChat(); }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['chat'] && !changes['chat'].firstChange) {
       this.resetAndLoad();
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) { this.scrollToBottom(); this.shouldScroll = false; }
  }

  private initChat(): void {
    this.currentChatId = this.chat.id;
    this.loadMessages();
    this.subscribeToMessages();
    this.subscribeToReactions();
  }

  private resetAndLoad(): void {
    this.subscription?.unsubscribe();
    this.reactionSub?.unsubscribe();
    if (this.currentChatId) this.wsService.unsubscribe(`/topic/chat/${this.currentChatId}`);
    this.messages.set([]);
    this.initChat();
  }

  loadMessages(): void {
    this.loading = true;
    this.messageService.getChatMessages(this.chat.id).subscribe({
      next: (msgs) => {
        this.messages.set(msgs);
        this.loading = false;
        const pinned = msgs.find(m => m.isPinned);
        if (pinned) this.pinnedMessage.set(pinned);
        this.shouldScroll = true;
      },
      error: () => this.loading = false
    });
  }

  subscribeToMessages(): void {
    this.subscription = this.wsService.subscribe(`/topic/chat/${this.chat.id}`)
      .subscribe((msg: Message) => {
        this.messages.update(msgs => [...msgs, msg]);
        this.shouldScroll = true;
      });
  }

  subscribeToReactions(): void {
    this.reactionSub = this.wsService.subscribe(`/topic/chat/${this.chat.id}/reactions`)
      .subscribe((event: { messageId: number; reactions: Reaction[] }) => {
        this.messages.update(msgs => msgs.map(m =>
          m.id === event.messageId ? { ...m, reactions: event.reactions } : m
        ));
      });
  }

  sendMessage(): void {
    if ((!this.messageText.trim() && this.selectedFiles.length === 0)) return;

    if (this.selectedFiles.length > 0) {
      this.sendWithAttachments();
    } else {
      this.sendTextMessage();
    }
  }

  private sendTextMessage(): void {
    const content = this.messageText.trim();
    this.messageText = ''; // optimistic clear
    this.messageService.sendMessage({
      chatId: this.chat.id,
      content: content,
      replyToId: this.replyingTo?.id
    }).subscribe({
      next: () => {
        this.replyingTo = null;
      },
      error: () => {
        this.messageText = content; // restore on error
      }
    });
  }

  private sendWithAttachments(): void {
    if (this.selectedFiles.length === 0) return;

    this.uploadProgress = 1;
    let completed = 0;
    const total = this.selectedFiles.length;
    const attachmentIds: number[] = [];

    // Determine type from first file roughly
    let messageType = 'FILE';
    if (this.selectedFiles[0].type.startsWith('image/')) messageType = 'IMAGE';
    else if (this.selectedFiles[0].type.startsWith('video/')) messageType = 'VIDEO';

    const uploadNext = (index: number) => {
        if (index >= total) {
            this.uploadProgress = 100;
            this.messageService.sendMessage({
              chatId: this.chat.id,
              content: this.messageText,
              attachmentIds: attachmentIds,
              messageType: messageType,
              replyToId: this.replyingTo?.id
            }).subscribe(() => {
              this.selectedFiles = [];
              this.messageText = '';
              this.uploadProgress = 0;
              this.replyingTo = null;
            });
            return;
        }

        const file = this.selectedFiles[index];
        this.fileService.uploadFileWithProgress(file).subscribe({
            next: (event) => {
                if (event.done && event.response) {
                    attachmentIds.push(event.response.id!);
                    completed++;
                    this.uploadProgress = Math.round((completed / total) * 100);
                    // Slight delay to smoother UX or straight to next
                    uploadNext(index + 1);
                } else if (event.progress) {
                    // Calculate weighted progress if needed, but per-file chunks is fine
                    const step = 100 / total;
                    const base = index * step;
                    this.uploadProgress = base + (event.progress * step / 100);
                }
            },
            error: (err) => {
                console.error(err);
                alert('Upload failed for ' + file.name);
                this.uploadProgress = 0;
            }
        });
    };

    uploadNext(0);
  }

  startReply(msg: Message): void {
    this.replyingTo = msg;
  }

  cancelReply(): void {
    this.replyingTo = null;
  }

  pinMessage(msg: Message): void {
    // Call backend to pin - not implemented in service yet
  }

  unpinMessage(msgId: number): void {
    // Call backend to unpin
  }

  forwardMessage(msg: Message): void {
    // Open forward dialog
  }

  copyText(text: string): void {
    navigator.clipboard.writeText(text);
  }

  scrollToMessage(id: number): void {
    const el = document.getElementById('msg-' + id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  onRightClick(event: MouseEvent, msg: Message): void {
    event.preventDefault();
    this.contextMenuPosition.x = event.clientX + 'px';
    this.contextMenuPosition.y = event.clientY + 'px';
    this.selectedMsg = msg;
  }

  openImage(url: string): void { this.lightboxUrl = url; }
  toggleStickers(e: any): void { this.showStickers = !this.showStickers; }
  sendSticker(emoji: string): void {
    this.messageService.sendMessage({
      chatId: this.chat.id, content: emoji, messageType: 'STICKER'
    }).subscribe();
    this.showStickers = false;
  }
  formatFileSize(bytes: number): string { return (bytes / 1024).toFixed(1) + ' KB'; }
  clearHistory(): void {}
  deleteChat(): void {}
  leaveGroup(): void {}

  addMember(): void {
    this.openAddMemberDialog();
  }

  openAddMemberDialog(): void {
    const dialogRef = this.dialog.open(AddMemberDialogComponent, {
      width: '400px'
    });

    dialogRef.afterClosed().subscribe(selectedUser => {
      if (selectedUser) {
        this.chatService.addMember(this.chat.id, selectedUser.id).subscribe({
            next: () => {
                alert('Member added successfully');
            },
            error: (err: any) => alert('Failed to add member: ' + (err.error?.message || 'Unknown error'))
        });
      }
    });
  }

  toggleInfo(): void {
      const dialogRef = this.dialog.open(ChatInfoComponent, {
          width: '400px',
          height: '80vh',
          maxHeight: '90vh',
          panelClass: 'chat-info-dialog-container',
          data: { chat: this.chat }
      });

      dialogRef.afterClosed().subscribe((updatedChat: Chat | undefined) => {
          if (updatedChat) {
              this.onChatUpdated(updatedChat);
          }
      });
  }

  onChatUpdated(updatedChat: Chat): void {
      // Propagate update or just update local ref?
      // Input is immutable-ish but we can emit back to parent or just update local
      // Better to rely on service or parent, but for now:
      Object.assign(this.chat, updatedChat);
  }

  private scrollToBottom(): void {
    try { const el = this.messagesContainer.nativeElement; el.scrollTop = el.scrollHeight; } catch {}
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.reactionSub?.unsubscribe();
  }

  isStickerImage(content: string | undefined): boolean {
      if (!content) return false;
      return content.startsWith('http') || content.startsWith('/api/');
  }

  getFileIcon(file: File): string {
      if (file.type.startsWith('image/')) return 'image';
      if (file.type.startsWith('video/')) return 'videocam';
      if (file.type.startsWith('audio/')) return 'audiotrack';
      return 'insert_drive_file';
  }

  removeFile(index: number): void {
      this.selectedFiles.splice(index, 1);
  }

  onFileSelected(event: any): void {
     const files = Array.from(event.target.files) as File[];
     this.selectedFiles = [...this.selectedFiles, ...files];
     // Reset input so same file can be selected again
     event.target.value = '';
  }
}
