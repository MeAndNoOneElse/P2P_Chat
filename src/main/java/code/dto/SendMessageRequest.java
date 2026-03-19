package code.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SendMessageRequest {
    @NotNull(message = "Chat ID is required")
    private Long chatId;

    private String content;

    private String fileUrl;

    private String messageType = "TEXT";

    private Long replyToId;

    private java.util.List<Long> attachmentIds;
}
