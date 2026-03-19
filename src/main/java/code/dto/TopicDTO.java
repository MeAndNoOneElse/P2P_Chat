package code.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class TopicDTO {
    private Long id;
    private Long chatId;
    private String name;
    private String icon;
    private LocalDateTime createdAt;
    private Long createdBy;
}

