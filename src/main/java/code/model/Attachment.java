package code.model;

import code.security.AttributeEncryptor;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "attachments")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Attachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "file_type")
    private String fileType; // MIME type

    @Column(name = "file_size")
    private Long fileSize;

    // The actual path/url to file storage
    @Convert(converter = AttributeEncryptor.class)
    @Column(name = "file_path", nullable = false)
    private String filePath;

    // SHA-256 Hash for deduplication
    @Column(name = "file_hash", nullable = false)
    private String fileHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "attachment_type")
    private AttachmentType type;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploader_id")
    private User uploader;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public enum AttachmentType {
        IMAGE, VIDEO, AUDIO, DOCUMENT, VOICE, CIRCLE
    }
}
