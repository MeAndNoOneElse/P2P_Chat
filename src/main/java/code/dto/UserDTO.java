package code.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserDTO {
    private Long id;
    private String username;
    private String email;
    private boolean online;
    private LocalDateTime lastSeen;
    private String bio;
    private String avatarUrl;
    private String phoneNumber;
}
