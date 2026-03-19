package code.controller;

import code.dto.CreateTopicRequest;
import code.dto.TopicDTO;
import code.service.TopicService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/chats/{chatId}/topics")
public class TopicController {

    @Autowired
    private TopicService topicService;

    @GetMapping
    public ResponseEntity<List<TopicDTO>> getTopics(@PathVariable Long chatId) {
        return ResponseEntity.ok(topicService.getChatTopics(chatId));
    }

    @PostMapping
    public ResponseEntity<TopicDTO> createTopic(@PathVariable Long chatId,
                                                @RequestBody CreateTopicRequest request,
                                                @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(topicService.createTopic(chatId, request, userDetails.getUsername()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTopic(@PathVariable Long id,
                                            @AuthenticationPrincipal UserDetails userDetails) {
        topicService.deleteTopic(id, userDetails.getUsername());
        return ResponseEntity.ok().build();
    }
}

