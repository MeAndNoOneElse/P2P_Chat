package code.dto;

import lombok.Data;
import java.util.List;

@Data
public class CreateFolderRequest {
    private String name;
    private String icon;
    private List<Long> chatIds;
}

