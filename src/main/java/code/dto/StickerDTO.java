package code.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StickerDTO {
    private Long id;
    private Long packId;
    private String fileUrl;
    private String emojiCode;
}

