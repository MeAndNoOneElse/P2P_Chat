-- Migration script to update database schema (PostgreSQL)

-- 1. Update Chats table
ALTER TABLE chats ADD COLUMN IF NOT EXISTS title VARCHAR(100);
ALTER TABLE chats ADD COLUMN IF NOT EXISTS description VARCHAR(255);
ALTER TABLE chats ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(255);
ALTER TABLE chats ADD COLUMN IF NOT EXISTS chat_type VARCHAR(20) DEFAULT 'PRIVATE';
ALTER TABLE chats ADD COLUMN IF NOT EXISTS link VARCHAR(100);
ALTER TABLE chats ADD COLUMN IF NOT EXISTS auto_delete_seconds INTEGER DEFAULT 0;
ALTER TABLE chats ADD COLUMN IF NOT EXISTS last_message_id BIGINT;
ALTER TABLE chats ADD COLUMN IF NOT EXISTS heavy_file_auto_delete_seconds INTEGER DEFAULT 0;
ALTER TABLE chats ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT FALSE;

-- 2. Update Chat Members table (Breaking Change: Composite PK to Surrogate PK)
ALTER TABLE chat_members DROP CONSTRAINT IF EXISTS chat_members_pkey;

ALTER TABLE chat_members ADD COLUMN IF NOT EXISTS id BIGSERIAL PRIMARY KEY;
ALTER TABLE chat_members ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'MEMBER';
ALTER TABLE chat_members ADD COLUMN IF NOT EXISTS joined_at TIMESTAMP DEFAULT NOW();
ALTER TABLE chat_members ADD COLUMN IF NOT EXISTS last_read_message_id BIGINT;
ALTER TABLE chat_members ADD COLUMN IF NOT EXISTS is_muted BOOLEAN DEFAULT FALSE;

-- 3. Update Messages table
ALTER TABLE messages ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_id BIGINT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS forward_from_id BIGINT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS views_count INTEGER DEFAULT 0;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS topic_id BIGINT REFERENCES topics(id) ON DELETE SET NULL;

-- 4. Update Users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(50);

-- 5. Full Text Search for Messages
ALTER TABLE messages ADD COLUMN IF NOT EXISTS search_vector tsvector;
CREATE INDEX IF NOT EXISTS messages_search_idx ON messages USING GIN(search_vector);

-- 6. Stickers Tables
CREATE TABLE IF NOT EXISTS sticker_packs (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    author_id BIGINT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stickers (
    id BIGSERIAL PRIMARY KEY,
    pack_id BIGINT REFERENCES sticker_packs(id) ON DELETE CASCADE,
    file_path VARCHAR(255) NOT NULL,
    emoji_code VARCHAR(20)
);

-- 7. Chat Settings & Topics
CREATE TABLE IF NOT EXISTS topics (
    id BIGSERIAL PRIMARY KEY,
    chat_id BIGINT REFERENCES chats(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW(),
    created_by BIGINT REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_messages_topic_id ON messages(topic_id);

-- 8. Chat Folders
CREATE TABLE IF NOT EXISTS chat_folders (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS folder_chats (
    folder_id BIGINT REFERENCES chat_folders(id) ON DELETE CASCADE,
    chat_id BIGINT REFERENCES chats(id) ON DELETE CASCADE,
    order_index INTEGER DEFAULT 0,
    PRIMARY KEY (folder_id, chat_id)
);
