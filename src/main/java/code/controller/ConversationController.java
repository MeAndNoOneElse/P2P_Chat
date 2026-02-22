package code.controller;

import code.dto.ConversationDTO;
import code.service.ConversationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/conversations")
@CrossOrigin(origins = "http://localhost:4200")
public class ConversationController {

    @Autowired
    private ConversationService conversationService;

    @PostMapping
    public ResponseEntity<ConversationDTO> createConversation(@RequestBody Map<String, Long> request) {
        try {
            Long userId1 = request.get("userId1");
            Long userId2 = request.get("userId2");
            ConversationDTO conversation = conversationService.createConversation(userId1, userId2);
            return ResponseEntity.ok(conversation);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<ConversationDTO>> getUserConversations(@PathVariable Long userId) {
        return ResponseEntity.ok(conversationService.getUserConversations(userId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ConversationDTO> getConversationById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(conversationService.getConversationById(id));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}

