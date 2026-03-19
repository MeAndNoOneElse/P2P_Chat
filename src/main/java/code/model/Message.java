package code.model;

import code.security.AttributeEncryptor;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import lombok.EqualsAndHashCode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "messages")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Message {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Encrypted content
    @Convert(converter = AttributeEncryptor.class)
    @Column(columnDefinition = "TEXT")
    private String content;

    @Column(name = "file_url")
    private String fileUrl; // Deprecated, but keep for backward compatibility or migration to attachment

    @Enumerated(EnumType.STRING)
    @Column(name = "message_type")
    private MessageType messageType = MessageType.TEXT;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;
    
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "sender_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Chat chat;

    // Linking to Attachment entity (One-to-Many or Many-to-Many)
    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JoinTable(
        name = "message_attachments",
        joinColumns = @JoinColumn(name = "message_id"),
        inverseJoinColumns = @JoinColumn(name = "attachment_id")
    )
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private List<Attachment> attachments = new ArrayList<>();

    // Reply support
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reply_to_id")
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Message replyTo;

    // Forward support
    @Column(name = "forward_from_id") // ID of the original sender (User) or Channel (Chat)
    private Long forwardFromId;

    // Pin support
    @Column(name = "is_pinned")
    private Boolean isPinned = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "topic_id")
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Topic topic;

    // Read status for private chats (for groups, tracking is via ChatMember)
    @Column(name = "is_read")
    private Boolean isRead = false;

    // Basic view counter for channel posts
    @Column(name = "views_count")
    private Integer viewsCount = 0;

    // Reactions: Map<Emoji, Count> stored as JSON or simple collection?
    // Let's use a simpler approach: OneToMany MessageReaction entity would be cleaner for complex logic
    // But for MVP, simple transient field or we might need the reactions table back if we plan to track WHO reacted
    @OneToMany(mappedBy = "message", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private List<MessageReaction> reactions = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        sentAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum MessageType {
        TEXT, IMAGE, VIDEO, FILE, STICKER, AUDIO, VOICE, CIRCLE, SYSTEM
    }
}

