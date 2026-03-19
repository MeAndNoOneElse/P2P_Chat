import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../core/services/chat.service';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { WebsocketService } from '../../core/services/websocket.service';
import { PushNotificationService } from '../../core/services/push-notification.service';
import { Chat } from '../../core/models/chat.model';
import { User } from '../../core/models/user.model';
import { ChatWindowComponent } from './chat-window/chat-window.component';
import { SettingsPanelComponent } from '../settings/settings-panel.component';
import { MatDialog } from '@angular/material/dialog';
import { CreateGroupDialogComponent } from './create-group-dialog/create-group-dialog.component';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { MatMenuModule } from '@angular/material/menu';
import { ChatFolder } from '../../core/models/chat-folder.model';
import { ChatFolderService } from '../../core/services/chat-folder.service';
import { ManageFoldersDialogComponent } from './manage-folders-dialog/manage-folders-dialog.component';

@Component({
  selector: 'app-chats-layout',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatSidenavModule, MatToolbarModule, MatListModule,
    MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatBadgeModule, MatDividerModule, MatTooltipModule,
    ChatWindowComponent, SettingsPanelComponent, MatDialogModule, MatTabsModule, MatMenuModule
  ],
  template: `
    <!-- Settings Panel -->
    <app-settings-panel *ngIf="showSettings" (closed)="showSettings = false"></app-settings-panel>

    <div class="chat-layout">
      <!-- Sidebar -->
      <div class="sidebar" [class.hidden-mobile]="activeChat()">
        <!-- Header -->
        <div class="sidebar-header">
          <span class="app-title">💬 UM Chat</span>
          <button mat-icon-button (click)="createGroup()" matTooltip="Создать группу">
            <mat-icon>group_add</mat-icon>
          </button>
          <button mat-icon-button (click)="showSettings = true" matTooltip="Настройки">
            <mat-icon>settings</mat-icon>
          </button>
          <button mat-icon-button (click)="authService.logout()" matTooltip="Выйти">
            <mat-icon>logout</mat-icon>
          </button>
        </div>

        <!-- Search -->
        <div class="search-box">
          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Поиск пользователей</mat-label>
            <input matInput [(ngModel)]="searchQuery" (ngModelChange)="onSearch($event)"
                   placeholder="username или email">
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
        </div>

        <!-- Search Results -->
        <div *ngIf="searchResults().length > 0" class="search-results">
          <div class="section-label">Найдено</div>
          <mat-list>
            <mat-list-item *ngFor="let user of searchResults()"
                          (click)="startChatWith(user)" class="user-item">
              <div matListItemTitle class="user-item-content">
                <div class="avatar" [class.online]="user.online">
                  {{ user.username.charAt(0).toUpperCase() }}
                </div>
                <div class="user-info">
                  <span class="username">{{ user.username }}</span>
                  <span class="email">{{ user.email }}</span>
                </div>
              </div>
            </mat-list-item>
          </mat-list>
          <mat-divider></mat-divider>
        </div>

        <!-- Chats List -->
        <div class="chats-section">
          <div class="section-label">Чаты</div>
          <mat-list class="chats-list">
            <mat-list-item *ngFor="let chat of filteredChats()"
                          (click)="selectChat(chat)"
                          [class.active-chat]="activeChat()?.id === chat.id"
                          class="chat-item">
              <div matListItemTitle class="chat-item-content">
                <div class="avatar" 
                     [class.online]="chat.type === 'PRIVATE' && getOtherMember(chat)?.online"
                     [style.background-image]="getChatAvatar(chat) ? 'url(' + getChatAvatar(chat) + ')' : ''">
                  <span *ngIf="!getChatAvatar(chat)">{{ getChatName(chat).charAt(0).toUpperCase() }}</span>
                </div>
                <div class="chat-info">
                  <div class="chat-name">
                    <mat-icon *ngIf="chat.type === 'GROUP'" style="font-size:14px;height:14px;width:14px;vertical-align:middle">group</mat-icon>
                    <mat-icon *ngIf="chat.type === 'CHANNEL'" style="font-size:14px;height:14px;width:14px;vertical-align:middle">campaign</mat-icon>
                    {{ getChatName(chat) }}
                  </div>
                  <div class="last-msg">{{ chat.lastMessage?.content || (chat.lastMessage?.messageType === 'IMAGE' ? '📷 Фото' : (chat.lastMessage ? '📎 Вложение' : 'Нет сообщений')) }}</div>
                </div>
              </div>
            </mat-list-item>
          </mat-list>

          <div *ngIf="filteredChats().length === 0" class="empty-chats">
            <mat-icon>chat_bubble_outline</mat-icon>
            <p>Найдите пользователей и начните чат</p>
          </div>
        </div>

        <!-- Folders -->
        <div class="folders-section">
          <div class="section-label">Папки</div>
          <mat-list class="folders-list">
            <mat-list-item *ngFor="let folder of folders(); let i = index"
                          (click)="onFolderChange(i)"
                          [class.active-folder]="selectedFolderIndex === i"
                          class="folder-item">
              <div matListItemTitle class="folder-item-content">
                <div class="folder-icon">
                  <mat-icon>folder</mat-icon>
                </div>
                <div class="folder-info">
                  <span class="folder-name">{{ folder.name }}</span>
                  <span class="folder-count">{{ folder.chats.length }} чатов</span>
                </div>
              </div>
            </mat-list-item>
          </mat-list>

          <div *ngIf="folders().length === 0" class="empty-folders">
            <mat-icon>folder_open</mat-icon>
            <p>Создайте папки для организации чатов</p>
          </div>

          <div class="manage-folders">
            <button mat-raised-button color="primary" (click)="manageFolders()">
              <mat-icon>edit</mat-icon>
              Управление папками
            </button>
          </div>
        </div>

        <!-- Share link -->
        <div class="share-link">
          <button mat-stroked-button color="primary" (click)="copyShareLink()" class="share-btn">
            <mat-icon>link</mat-icon>
            Поделиться ссылкой
          </button>
          <div *ngIf="linkCopied" class="copied-msg">Ссылка скопирована!</div>
        </div>
      </div>

      <!-- Chat Window -->
      <div class="chat-area" [class.hidden-mobile]="!activeChat()">
        <app-chat-window
          *ngIf="activeChat()"
          [chat]="activeChat()!"
          (back)="onBack()">
        </app-chat-window>

        <div *ngIf="!activeChat()" class="no-chat-selected">
          <mat-icon class="big-icon">chat</mat-icon>
          <h2>Выберите чат</h2>
          <p>Найдите пользователя и начните общаться</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .chat-layout {
      display: flex; height: 100vh; overflow: hidden;
      background: #f0f2f5;
    }

    /* ── Sidebar ── */
    .sidebar {
      width: 320px; min-width: 320px; max-width: 320px;
      border-right: 1px solid #e0e0e0;
      display: flex; flex-direction: column;
      background: white; overflow: hidden;
      flex-shrink: 0;
    }

    .sidebar-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 8px 0 16px; height: 60px;
      background: #3f51b5; color: white;
      flex-shrink: 0;
    }
    .app-title { font-size: 18px; font-weight: 700; }
    .sidebar-header button { color: white !important; }

    .search-box { padding: 10px 12px 4px; flex-shrink: 0; }
    .search-field { width: 100%; }

    .search-results { overflow-y: auto; max-height: 220px; flex-shrink: 0; }

    .section-label {
      font-size: 11px; color: #999; text-transform: uppercase;
      padding: 6px 16px 2px; font-weight: 700; letter-spacing: 0.8px;
    }

    .user-item, .chat-item { cursor: pointer; }
    .user-item:hover { background: #f5f7ff; }

    .user-item-content, .chat-item-content {
      display: flex; align-items: center; gap: 12px; padding: 4px 0;
    }

    .avatar {
      width: 42px; height: 42px; border-radius: 50%;
      background: #3f51b5; color: white;
      display: flex; align-items: center; justify-content: center;
      font-size: 17px; font-weight: 700; flex-shrink: 0; position: relative;
    }
    .avatar.online::after {
      content: ''; position: absolute; bottom: 1px; right: 1px;
      width: 11px; height: 11px; background: #4caf50;
      border-radius: 50%; border: 2px solid white;
    }

    .user-info, .chat-info { overflow: hidden; flex: 1; }
    .username, .chat-name { font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .email, .last-msg { font-size: 12px; color: #999; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .chats-section { flex: 1; overflow: hidden; display: flex; flex-direction: column; min-height: 0; }
    .chats-list { flex: 1; overflow-y: auto; }

    .chat-item { border-radius: 10px; margin: 2px 8px; }
    .chat-item:hover { background: #f5f7ff; }
    .chat-item.active-chat { background: #e8eaf6; }

    .folders-section {
      padding: 0 16px; flex-shrink: 0;
      border-top: 1px solid #eee;
    }
    .folders-list {
      max-height: 200px; overflow-y: auto;
      margin: 8px 0;
    }
    .folder-item {
      cursor: pointer;
      transition: background 0.2s;
    }
    .folder-item:hover {
      background: #f5f7ff;
    }
    .folder-item.active-folder {
      background: #e8eaf6;
    }

    .folder-icon {
      width: 24px; height: 24px;
      display: flex; align-items: center; justify-content: center;
      margin-right: 12px;
      color: #3f51b5;
    }

    .folder-info {
      display: flex; flex-direction: column; overflow: hidden;
    }
    .folder-name {
      font-weight: 600; font-size: 14px;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .folder-count {
      font-size: 12px; color: #999;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }

    .empty-chats, .empty-folders {
      flex: 1; display: flex; flex-direction: column;
      align-items: center; justify-content: center; color: #ccc; gap: 10px; padding: 24px;
    }
    .empty-chats mat-icon, .empty-folders mat-icon {
      font-size: 52px; height: 52px; width: 52px;
    }
    .empty-chats p, .empty-folders p {
      font-size: 13px; text-align: center; color: #aaa;
      margin: 0;
    }

    .manage-folders {
      display: flex; justify-content: center; padding: 12px 0;
    }
    .manage-folders button {
      width: 100%;
      max-width: 240px;
    }

    .share-link {
      padding: 10px 14px; border-top: 1px solid #eee;
      display: flex; flex-direction: column; gap: 4px; flex-shrink: 0;
    }
    .share-btn { width: 100%; }
    .copied-msg { font-size: 12px; color: #4caf50; text-align: center; }

    /* ── Chat area ── */
    .chat-area {
      flex: 1; display: flex; flex-direction: column;
      overflow: hidden; min-width: 0;
    }

    .no-chat-selected {
      flex: 1; display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      color: #ccc; gap: 14px;
    }
    .big-icon { font-size: 88px; height: 88px; width: 88px; }
    .no-chat-selected h2 { color: #aaa; margin: 0; font-weight: 400; }
    .no-chat-selected p  { color: #bbb; font-size: 14px; margin: 0; }

    /* ── Tablet (768–1024px) ── */
    @media (max-width: 960px) {
      .sidebar { width: 280px; min-width: 280px; max-width: 280px; }
    }

    /* ── Mobile (<= 768px): показываем либо сайдбар, либо чат ── */
    @media (max-width: 768px) {
      .sidebar {
        width: 100%; min-width: 100%; max-width: 100%;
        position: absolute; top: 0; left: 0; right: 0; bottom: 0; z-index: 10;
      }
      .chat-area {
        position: absolute; top: 0; left: 0; right: 0; bottom: 0; z-index: 10;
      }
      .hidden-mobile { display: none !important; }
    }
  `]
})
export class ChatsLayoutComponent implements OnInit, OnDestroy {
  chats = signal<Chat[]>([]);
  searchResults = signal<User[]>([]);
  folders = signal<ChatFolder[]>([]);
  selectedFolderIndex = 0;
  activeChat = signal<Chat | null>(null);
  searchQuery = '';
  linkCopied = false;
  showSettings = false;
  private searchTimeout: any;
  private popstateHandler = () => {
    if (this.activeChat()) {
      // Закрываем чат вместо ухода со страницы
      this.activeChat.set(null);
      this.chatService.setActiveChat(null);
      this.loadChats();
      // Возвращаем запись в историю, чтобы следующий popstate снова попал сюда
      history.pushState(null, '', '/chats');
    } else {
      // Чат не открыт — остаёмся на /chats
      history.pushState(null, '', '/chats');
    }
  };

  constructor(
    private chatService: ChatService,
    private userService: UserService,
    public authService: AuthService, // public for template
    private wsService: WebsocketService,
    private pushService: PushNotificationService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private folderService: ChatFolderService
  ) {}

  ngOnInit(): void {
    this.wsService.connect();
    this.loadChats();
    this.loadFolders();

    // Добавляем запись в историю и слушаем кнопку "Назад"
    history.pushState(null, '', '/chats');
    window.addEventListener('popstate', this.popstateHandler);

    // Handle /join/:userId route
    this.route.paramMap.subscribe((params: any) => {
      const userId = params.get('userId');
      if (userId) this.startChatWithId(Number(userId));
    });
  }

  loadChats(): void {
    this.chatService.getChats().subscribe({
      next: (chats) => this.chats.set(chats),
      error: (err) => console.error('Failed to load chats', err)
    });
  }

  loadFolders() {
      this.folderService.getUserFolders().subscribe(folders => {
          this.folders.set(folders);
      });
  }

  onSearch(query: string): void {
    clearTimeout(this.searchTimeout);
    if (!query.trim()) {
      this.searchResults.set([]);
      return;
    }
    this.searchTimeout = setTimeout(() => {
      this.userService.searchUsers(query).subscribe({
        next: (users) => this.searchResults.set(users),
        error: () => this.searchResults.set([])
      });
    }, 300);
  }

  startChatWith(user: User): void {
    this.chatService.createOrGetChat(user.id).subscribe({
      next: (chat) => {
        this.searchQuery = '';
        this.searchResults.set([]);
        // Update chats list
        const existing = this.chats().find(c => c.id === chat.id);
        if (!existing) {
          this.chats.update(chats => [chat, ...chats]);
        }
        this.selectChat(chat);
      }
    });
  }

  startChatWithId(userId: number): void {
    this.chatService.createOrGetChat(userId).subscribe({
      next: (chat) => this.selectChat(chat)
    });
  }

  selectChat(chat: Chat): void {
    this.activeChat.set(chat);
    this.chatService.setActiveChat(chat);
  }

  onBack(): void {
    this.activeChat.set(null);
    this.chatService.setActiveChat(null);
    this.loadChats(); // Refresh to show last messages
  }

  getChatName(chat: Chat): string {
    if (chat.type !== 'PRIVATE') {
      return chat.title || 'Group';
    }
    const myId = this.authService.currentUser()?.id;
    const other = chat.members.find(m => m.id !== myId);
    return other?.username || 'Unknown';
  }

  getChatAvatar(chat: Chat): string | null {
    if (chat.avatarUrl) return chat.avatarUrl;
    if (chat.type === 'PRIVATE') {
       const other = this.getOtherMember(chat);
       return other?.avatarUrl || null;
    }
    return null;
  }

  getOtherMember(chat: Chat): User | undefined {
    const myId = this.authService.currentUser()?.id;
    return chat.members.find(m => m.id !== myId);
  }

  copyShareLink(): void {
    const myId = this.authService.currentUser()?.id;
    const url = `${window.location.origin}/join/${myId}`;
    navigator.clipboard.writeText(url).then(() => {
      this.linkCopied = true;
      setTimeout(() => this.linkCopied = false, 2000);
    });
  }

  createGroup(): void {
    const dialogRef = this.dialog.open(CreateGroupDialogComponent, {
      width: '90vw',
      maxWidth: '400px',
      height: 'auto',
      maxHeight: '90vh'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.chats.update(chats => [result, ...chats]);
        this.selectChat(result);
      }
    });
  }

  manageFolders() {
      const dialogRef = this.dialog.open(ManageFoldersDialogComponent, {
          width: '90vw',
          maxWidth: '500px',
          height: 'auto',
          maxHeight: '90vh',
          data: { folders: this.folders() }
      });
      dialogRef.afterClosed().subscribe(() => this.loadFolders());
  }

  onFolderChange(index: number) {
      this.selectedFolderIndex = index;
  }

  // Filter chats based on selected folder
  filteredChats(): Chat[] {
      const allChats = this.chats();
      if (this.selectedFolderIndex === 0) {
          return allChats;
      }
      const folder = this.folders()[this.selectedFolderIndex - 1]; // -1 because 0 is "All"
      if (!folder || !folder.chats) return [];

      const folderChatIds = new Set(folder.chats.map((c: any) => c.id));
      return allChats.filter(c => folderChatIds.has(c.id));
  }

  ngOnDestroy(): void {
    window.removeEventListener('popstate', this.popstateHandler);
    this.wsService.disconnect();
  }
}

