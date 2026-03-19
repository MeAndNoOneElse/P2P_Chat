package code.controller;

import code.dto.MessageDTO;
import code.dto.SendMessageRequest;
import code.service.MessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    @Autowired
    private MessageService messageService;

    @PostMapping
    public ResponseEntity<MessageDTO> sendMessage(
            @RequestBody SendMessageRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            MessageDTO message = messageService.sendMessage(request, userDetails.getUsername());
            return ResponseEntity.ok(message);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/chat/{chatId}")
    public ResponseEntity<List<MessageDTO>> getChatMessages(@PathVariable Long chatId) {
        return ResponseEntity.ok(messageService.getChatMessages(chatId));
    }

    @MessageMapping("/chat/{chatId}/send")
    public void sendMessageViaWebSocket(
            @Payload SendMessageRequest request,
            @DestinationVariable String chatId,
            Principal principal) {
        request.setChatId(Long.parseLong(chatId));
        messageService.sendMessage(request, principal.getName());
    }

    @PostMapping("/{messageId}/pin")
    public ResponseEntity<Void> pinMessage(@PathVariable Long messageId, @AuthenticationPrincipal UserDetails userDetails) {
        messageService.pinMessage(messageId, userDetails.getUsername());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{messageId}/unpin")
    public ResponseEntity<Void> unpinMessage(@PathVariable Long messageId, @AuthenticationPrincipal UserDetails userDetails) {
        messageService.unpinMessage(messageId, userDetails.getUsername());
        return ResponseEntity.ok().build();
    }
}
