export interface Sticker {
  id: number;
  packId: number;
  fileUrl: string;
  emojiCode?: string;
}

export interface StickerPack {
  id: number;
  name: string;
  authorName: string;
  stickers: Sticker[];
}

