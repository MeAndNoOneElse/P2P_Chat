package code.controller;

import code.dto.ChatDTO;
import code.dto.ChatSettingsDTO;
import code.dto.CreateChatRequest;
import code.service.ChatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/chats")
public class ChatController {

    @Autowired
    private ChatService chatService;

    @PostMapping
    public ResponseEntity<ChatDTO> createChat(
            @RequestBody CreateChatRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            if (request.getTargetUserId() != null) {
                ChatDTO chat = chatService.createOrGetChat(userDetails.getUsername(), request.getTargetUserId());
                return ResponseEntity.ok(chat);
            } else if (request.getTitle() != null && request.getType() != null) {
                ChatDTO chat = chatService.createGroup(userDetails.getUsername(), request.getTitle(), request.getDescription(), request.getType());
                return ResponseEntity.ok(chat);
            }
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping
    public ResponseEntity<List<ChatDTO>> getMyChats(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(chatService.getUserChats(userDetails.getUsername()));
    }

    @GetMapping("/{chatId}")
    public ResponseEntity<ChatDTO> getChatById(@PathVariable Long chatId, @AuthenticationPrincipal UserDetails userDetails) {
        try {
            return ResponseEntity.ok(chatService.getChatById(chatId, userDetails.getUsername()));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{chatId}/members")
    public ResponseEntity<ChatDTO> addMember(
            @PathVariable Long chatId,
            @RequestBody CreateChatRequest request, // reusing request or creating new DTO
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            if (request.getTargetUserId() == null) {
                return ResponseEntity.badRequest().build();
            }
            ChatDTO chat = chatService.addMember(chatId, request.getTargetUserId(), userDetails.getUsername());
            return ResponseEntity.ok(chat);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}/settings")
    public ResponseEntity<ChatDTO> updateChatSettings(@PathVariable Long id,
                                                      @RequestBody ChatSettingsDTO settings,
                                                      @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(chatService.updateChatSettings(id, settings, userDetails.getUsername()));
    }

    @GetMapping("/{id}/attachments")
    public ResponseEntity<List<code.dto.AttachmentDTO>> getChatAttachments(@PathVariable Long id,
                                                                           @RequestParam(required = false) String type,
                                                                           @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(chatService.getChatAttachments(id, type, userDetails.getUsername()));
    }

    @PutMapping("/{chatId}/members/{userId}/role")
    public ResponseEntity<Void> updateMemberRole(@PathVariable Long chatId,
                                                 @PathVariable Long userId,
                                                 @RequestParam String role,
                                                 @AuthenticationPrincipal UserDetails userDetails) {
        chatService.updateMemberRole(chatId, userId, role, userDetails.getUsername());
        return ResponseEntity.ok().build();
    }
}
