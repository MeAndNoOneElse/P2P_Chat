import { User } from './user.model';
import { Message } from './message.model';

export type ChatType = 'PRIVATE' | 'GROUP' | 'CHANNEL';

export interface Chat {
  id: number;
  title?: string;
  description?: string;
  avatarUrl?: string;
  type: ChatType;
  link?: string;
  createdAt: string;
  members: User[];
  membersCount?: number;
  lastMessage?: Message;
  isMember?: boolean;
  role?: 'OWNER' | 'ADMIN' | 'MEMBER';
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

