import { User } from './user.model';
import { Message } from './message.model';

export type ChatType = 'PRIVATE' | 'GROUP' | 'CHANNEL';

export interface Chat {
  id: number;
  title: string;
  type: 'PRIVATE' | 'GROUP' | 'CHANNEL';
  lastMessage?: Message;
  membersCount?: number;
  avatarUrl?: string;
  members: any[]; // User[]
  role?: string;
  description?: string;
  link?: string;
  createdAt?: string;

  // Settings
  autoDeleteSeconds?: number;
  heavyFileAutoDeleteSeconds?: number;
  isPublic?: boolean;
}

export interface ChatSettings {
    title?: string;
    autoDeleteSeconds?: number;
    heavyFileAutoDeleteSeconds?: number;
    isPublic?: boolean;
}

export interface CreateChatRequest {
  targetUserId?: number;
  title?: string;
  type?: ChatType;
  description?: string;
}
