package code.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import lombok.EqualsAndHashCode;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "chats")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Chat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // For group/channel
    private String title;
    
    private String description;
    
    @Column(name = "avatar_url")
    private String avatarUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "chat_type", nullable = false)
    private ChatType type;

    // For public channels/groups
    @Column(unique = true)
    private String link; 

    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    // Auto-delete timer in seconds (0 = disabled)
    @Column(name = "auto_delete_seconds")
    private Integer autoDeleteSeconds = 0;

    @Column(name = "heavy_file_auto_delete_seconds")
    private Integer heavyFileAutoDeleteSeconds = 0;

    @Column(name = "is_public")
    private Boolean isPublic = false;

    @OneToMany(mappedBy = "chat", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Set<ChatMember> members = new HashSet<>();

    @OneToMany(mappedBy = "chat", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Set<Message> messages = new HashSet<>();
    
    // Last sent message for preview
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "last_message_id")
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Message lastMessage;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (type == null) type = ChatType.PRIVATE;
    }

    public enum ChatType {
        PRIVATE, GROUP, CHANNEL
    }
}
