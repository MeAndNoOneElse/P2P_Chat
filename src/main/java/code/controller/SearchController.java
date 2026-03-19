package code.controller;

import code.dto.MessageDTO;
import code.dto.UserDTO;
import code.service.SearchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/search")
public class SearchController {

    @Autowired
    private SearchService searchService;

    @GetMapping("/users")
    public ResponseEntity<List<UserDTO>> searchUsers(@RequestParam String query,
                                                     @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(searchService.searchUsers(query, userDetails.getUsername()));
    }

    @GetMapping("/chat/{chatId}/messages")
    public ResponseEntity<List<MessageDTO>> searchMessages(@PathVariable Long chatId,
                                                           @RequestParam String query) {
        return ResponseEntity.ok(searchService.searchMessages(chatId, query));
    }
}

