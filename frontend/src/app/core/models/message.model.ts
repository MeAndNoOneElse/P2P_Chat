export interface Reaction {
  emoji: string;
  count: number;
  userIds: number[];
}

export interface Attachment {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
  type: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'VOICE' | 'CIRCLE' | 'FILE';
}

export interface Message {
  id?: number;
  content?: string;
  fileUrl?: string; // Deprecated
  messageType?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'FILE' | 'STICKER' | 'AUDIO' | 'VOICE' | 'CIRCLE' | 'SYSTEM';
  sentAt?: string;
  updatedAt?: string;
  senderId: number;
  senderUsername: string;
  chatId: number;
  isRead?: boolean;
  isPinned?: boolean;
  viewsCount?: number;
  replyToId?: number;
  replyToUsername?: string;
  replyToContent?: string;
  forwardFromId?: number;
  forwardFromTitle?: string;
  attachments?: Attachment[];
  reactions?: Reaction[];
}

export interface SendMessageRequest {
  chatId: number;
  content?: string;
  messageType?: string;
  replyToId?: number;
  attachmentIds?: number[];
  fileUrl?: string; // Legacy
}
