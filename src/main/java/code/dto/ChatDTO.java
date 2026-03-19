package code.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatDTO {
    private Long id;
    private String title;
    private String description;
    private String avatarUrl;
    private String type; // PRIVATE, GROUP, CHANNEL
    private String link;
    private LocalDateTime createdAt;
    // For list view we might just need members count or limited list
    private List<UserDTO> members;
    private int membersCount;
    private MessageDTO lastMessage;
    // private Long createdById; // Removed as it might be ambiguous in groups or managed via roles
    private boolean isMember; // To know if current user is member
    private String role; // OWNER, ADMIN, MEMBER

    // Settings
    private Integer autoDeleteSeconds;
    private Integer heavyFileAutoDeleteSeconds;
    private Boolean isPublic;
}
