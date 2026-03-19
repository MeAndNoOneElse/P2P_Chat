package code.dto;

import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data
@Builder
public class ChatFolderDTO {
    private Long id;
    private String name;
    private String icon;
    private List<ChatDTO> chats;
}

