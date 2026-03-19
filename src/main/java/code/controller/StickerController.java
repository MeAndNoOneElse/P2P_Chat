package code.controller;

import code.dto.StickerDTO;
import code.dto.StickerPackDTO;
import code.service.StickerService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/stickers")
public class StickerController {

    @Autowired
    private StickerService stickerService;

    @GetMapping("/packs")
    public ResponseEntity<List<StickerPackDTO>> getAllPacks() {
        return ResponseEntity.ok(stickerService.getAllPacks());
    }

    @PostMapping("/packs")
    public ResponseEntity<StickerPackDTO> createPack(@RequestParam String name,
                                                     @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(stickerService.createPack(name, userDetails.getUsername()));
    }

    @PostMapping("/packs/{id}/stickers")
    public ResponseEntity<StickerDTO> addSticker(@PathVariable Long id,
                                                 @RequestParam("file") MultipartFile file,
                                                 @RequestParam(value = "emoji", required = false) String emoji,
                                                 @AuthenticationPrincipal UserDetails userDetails) throws IOException {
        return ResponseEntity.ok(stickerService.addSticker(id, file, emoji, userDetails.getUsername()));
    }
}

