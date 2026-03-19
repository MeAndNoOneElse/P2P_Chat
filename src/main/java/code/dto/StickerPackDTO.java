package code.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StickerPackDTO {
    private Long id;
    private String name;
    private String authorName;
    private List<StickerDTO> stickers;
}

