package code.controller;

import code.dto.ReactionDTO;
import code.service.ReactionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reactions")
public class ReactionController {

    @Autowired
    private ReactionService reactionService;

    @PostMapping("/{messageId}")
    public ResponseEntity<List<ReactionDTO>> toggleReaction(
            @PathVariable Long messageId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        String emoji = body.get("emoji");
        List<ReactionDTO> reactions = reactionService.toggleReaction(messageId, emoji, userDetails.getUsername());
        return ResponseEntity.ok(reactions);
    }

    @GetMapping("/{messageId}")
    public ResponseEntity<List<ReactionDTO>> getReactions(@PathVariable Long messageId) {
        return ResponseEntity.ok(reactionService.getReactionsForMessage(messageId));
    }
}

