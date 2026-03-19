export interface ChatFolder {
  id: number;
  name: string;
  icon?: string;
  chats: any[]; // Chat[] but simplify to avoid circular dep if needed
}

export interface CreateFolderRequest {
  name: string;
  icon?: string;
  chatIds?: number[];
}

