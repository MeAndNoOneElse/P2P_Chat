package code.controller;

import code.dto.ChatFolderDTO;
import code.dto.CreateFolderRequest;
import code.service.ChatFolderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/folders")
public class ChatFolderController {

    @Autowired
    private ChatFolderService chatFolderService;

    @GetMapping
    public ResponseEntity<List<ChatFolderDTO>> getUserFolders(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(chatFolderService.getUserFolders(userDetails.getUsername()));
    }

    @PostMapping
    public ResponseEntity<ChatFolderDTO> createFolder(@RequestBody CreateFolderRequest request,
                                                      @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(chatFolderService.createFolder(request, userDetails.getUsername()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFolder(@PathVariable Long id,
                                             @AuthenticationPrincipal UserDetails userDetails) {
        chatFolderService.deleteFolder(id, userDetails.getUsername());
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/chats")
    public ResponseEntity<ChatFolderDTO> updateFolderChats(@PathVariable Long id,
                                                           @RequestBody List<Long> chatIds,
                                                           @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(chatFolderService.updateFolderChats(id, chatIds, userDetails.getUsername()));
    }
}

