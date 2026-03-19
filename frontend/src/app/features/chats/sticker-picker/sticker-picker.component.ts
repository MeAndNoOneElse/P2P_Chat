import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { StickerService } from '../../../core/services/sticker.service';
import { StickerPack, Sticker } from '../../../core/models/sticker.model';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { CreateStickerPackDialogComponent } from '../create-sticker-pack-dialog/create-sticker-pack-dialog.component';

const EMOJI_PACKS: Record<string, string[]> = {
  '😀': ['😀','😂','🤣','😍','🥰','😎','🤩','😜','🤪','😏','😒','😢','😭','😤','🤯','🥳','🤔','🤫','🤭','😑'],
  '👍': ['👍','👎','👏','🙌','🤝','🤜','🤛','✊','👊','🤚','✋','🖐️','👋','🤙','💪','🦾','🖖','☝️','👆','👇'],
  '❤️': ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','☮️','🕊️'],
  '🐶': ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐧','🐦'],
  '🎉': ['🎉','🎊','🎈','🎁','🎀','🎆','🎇','✨','🌟','⭐','🔥','💥','🌈','☁️','⛅','🌤️','🌙','⚡','❄️','🌊'],
  '🍕': ['🍕','🍔','🌮','🍜','🍣','🍩','🍰','🎂','🍫','🍬','🍭','🍦','🥤','☕','🍵','🧃','🥂','🍷','🍺','🍻'],
};

@Component({
  selector: 'app-sticker-picker',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatDialogModule],
  template: `
    <div class="picker">
      <div class="pack-tabs">
        <button class="pack-tab" [class.active]="activeTab === 'emoji'" (click)="activeTab = 'emoji'">
            😀
        </button>
        <button *ngFor="let pack of packs" class="pack-tab"
                [class.active]="activeTab === 'pack-' + pack.id"
                (click)="activeTab = 'pack-' + pack.id">
          {{ pack.name.charAt(0) }}
        </button>
        <button class="pack-tab add-btn" (click)="createPack()">
           <mat-icon>add</mat-icon>
        </button>
      </div>

      <!-- Emoji Tab -->
      <div *ngIf="activeTab === 'emoji'" class="emoji-container">
          <div class="emoji-categories">
             <button *ngFor="let cat of emojiCategories" 
                     [class.active]="activeEmojiCat === cat" 
                     (click)="activeEmojiCat = cat">{{ cat }}</button>
          </div>
          <div class="stickers-grid">
            <button *ngFor="let s of currentEmojis" class="sticker-btn"
                    (click)="selectEmoji(s)">{{ s }}</button>
          </div>
      </div>

      <!-- Sticker Packs -->
      <div *ngIf="activeTab.startsWith('pack-')" class="stickers-grid images-grid">
         <div *ngFor="let s of currentPackStickers" class="sticker-img-btn" (click)="selectSticker(s)">
            <img [src]="s.fileUrl" [alt]="s.emojiCode || 'sticker'">
         </div>
         <div *ngIf="currentPackStickers.length === 0" class="empty-state">
             No stickers in this pack.
         </div>
      </div>
    </div>
  `,
  styles: [`
    .picker {
      background: var(--surface, white);
      border: 1px solid #e0e0e0; border-radius: 12px;
      box-shadow: 0 8px 24px rgba(0,0,0,.15);
      overflow: hidden; width: 300px; height: 320px;
      display: flex; flex-direction: column;
    }
    .pack-tabs {
      flex-shrink: 0;
      display: flex; gap: 4px; padding: 8px 8px 0; background: #f5f5f5;
      border-bottom: 1px solid #e0e0e0; overflow-x: auto;
    }
    .pack-tab {
      padding: 6px 10px; border: none; border-radius: 6px 6px 0 0;
      background: none; cursor: pointer; font-size: 16px;
      border-bottom: 2px solid transparent; transition: all .15s;
    }
    .pack-tab.active { border-bottom-color: var(--accent, #3f51b5); background: white; }
    .pack-tab.add-btn { margin-left: auto; }
    
    .stickers-grid {
      flex: 1; display: grid; grid-template-columns: repeat(5, 1fr);
      gap: 4px; padding: 10px; overflow-y: auto; align-content: start;
    }
    .images-grid { grid-template-columns: repeat(3, 1fr); }
    
    .sticker-btn {
      border: none; background: none; border-radius: 8px;
      font-size: 24px; line-height: 1; padding: 6px;
      cursor: pointer; transition: background .15s;
    }
    .sticker-btn:hover { background: #f0f2f5; }

    .sticker-img-btn {
        aspect-ratio: 1; display: flex; align-items: center; justify-content: center;
        cursor: pointer; border-radius: 8px; overflow: hidden;
    }
    .sticker-img-btn:hover { background: #f0f2f5; }
    .sticker-img-btn img { max-width: 100%; max-height: 100%; object-fit: contain; }

    .emoji-categories { display: flex; gap: 4px; padding: 4px; overflow-x: auto; font-size: 12px; border-bottom: 1px solid #eee; }
    .emoji-categories button { border: none; background: none; cursor: pointer; opacity: 0.6; }
    .emoji-categories button.active { opacity: 1; font-weight: bold; }
    .emoji-container { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .empty-state { grid-column: 1 / -1; text-align: center; padding: 20px; color: #999; }
  `]
})
export class StickerPickerComponent implements OnInit {
  @Output() stickerSelected = new EventEmitter<string>();

  packs: StickerPack[] = [];
  activeTab = 'emoji'; // 'emoji' or 'pack-{id}'

  emojiCategories = Object.keys(EMOJI_PACKS);
  activeEmojiCat = this.emojiCategories[0];
  emojis = EMOJI_PACKS;

  constructor(
      private stickerService: StickerService,
      private dialog: MatDialog
  ) {}

  ngOnInit() {
      this.loadPacks();
  }

  loadPacks() {
      this.stickerService.getAllPacks().subscribe(packs => {
          this.packs = packs;
      });
  }

  get currentEmojis(): string[] {
    return this.emojis[this.activeEmojiCat] || [];
  }

  get currentPackStickers(): Sticker[] {
      if (!this.activeTab.startsWith('pack-')) return [];
      const packId = +this.activeTab.split('-')[1];
      const pack = this.packs.find(p => p.id === packId);
      return pack ? pack.stickers : [];
  }

  selectEmoji(emoji: string): void {
    this.stickerSelected.emit(emoji);
  }

  selectSticker(sticker: Sticker): void {
      // Emit the URL appropriately formatted.
      // Chat window handles 'STICKER' type so it expects string.
      this.stickerSelected.emit(sticker.fileUrl);
  }

  createPack() {
      const dialogRef = this.dialog.open(CreateStickerPackDialogComponent, {
          width: '400px'
      });

      dialogRef.afterClosed().subscribe(() => {
          this.loadPacks();
      });
  }
}
