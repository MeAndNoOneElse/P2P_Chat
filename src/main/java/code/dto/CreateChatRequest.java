package code.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateChatRequest {
    private Long targetUserId;
    private String title;
    private String description;
    private String type; // PRIVATE, GROUP, CHANNEL
}
