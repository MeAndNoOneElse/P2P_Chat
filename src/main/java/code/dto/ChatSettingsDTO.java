package code.dto;

import lombok.Data;

@Data
public class ChatSettingsDTO {
    private String title;
    private Integer autoDeleteSeconds;
    private Integer heavyFileAutoDeleteSeconds;
    private Boolean isPublic;
}

