package code.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MessageDTO {
    private Long id;
    private String content;
    private String fileUrl;
    private String messageType;
    private LocalDateTime sentAt;
    private Long senderId;
    private String senderUsername;
    private Long chatId;
    @JsonProperty("isRead")
    private boolean isRead;
    private boolean isPinned;
    private int viewsCount;
    private Long replyToId;
    private String replyToUsername;
    private String replyToContent; // Snippet
    private Long forwardFromId;
    private String forwardFromTitle; // User or Channel name
    private List<AttachmentDTO> attachments;
    private List<ReactionDTO> reactions;
}
