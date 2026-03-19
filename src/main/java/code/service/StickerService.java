package code.service;

import code.dto.AttachmentDTO;
import code.dto.StickerDTO;
import code.dto.StickerPackDTO;
import code.model.Sticker;
import code.model.StickerPack;
import code.model.User;
import code.repository.StickerPackRepository;
import code.repository.StickerRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.beans.factory.annotation.Value;

import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class StickerService {
    @Autowired
    private StickerPackRepository stickerPackRepository;
    @Autowired
    private StickerRepository stickerRepository;
    @Autowired
    private FileStorageService fileStorageService;
    @Autowired
    private UserRepository userRepository;

    @Value("${app.base-url:http://localhost:8080}")
    private String baseUrl;

    @Transactional
    public StickerPackDTO createPack(String name, String username) {
        User author = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        StickerPack pack = new StickerPack();
        pack.setName(name);
        pack.setAuthor(author);

        pack = stickerPackRepository.save(pack);
        return convertToDTO(pack);
    }

    @Transactional
    public StickerDTO addSticker(Long packId, MultipartFile file, String emoji, String username) throws IOException {
        StickerPack pack = stickerPackRepository.findById(packId)
                .orElseThrow(() -> new RuntimeException("Pack not found"));

        AttachmentDTO attachment = fileStorageService.storeFile(file, username);

        Sticker sticker = new Sticker();
        sticker.setPack(pack);
        sticker.setFilePath(attachment.getFileHash());
        sticker.setEmojiCode(emoji);

        sticker = stickerRepository.save(sticker);
        return convertToDTO(sticker);
    }

    @Transactional(readOnly = true)
    public List<StickerPackDTO> getAllPacks() {
        return stickerPackRepository.findAll().stream()
            .map(this::convertToDTO)
            .collect(Collectors.toList());
    }

    private StickerPackDTO convertToDTO(StickerPack pack) {
        return StickerPackDTO.builder()
            .id(pack.getId())
            .name(pack.getName())
            .authorName(pack.getAuthor() != null ? pack.getAuthor().getUsername() : "Unknown")
            .stickers(pack.getStickers().stream().map(this::convertToDTO).collect(Collectors.toList()))
            .build();
    }

    private StickerDTO convertToDTO(Sticker sticker) {
        return StickerDTO.builder()
            .id(sticker.getId())
            .packId(sticker.getPack().getId())
            .fileUrl(baseUrl + "/api/files/" + sticker.getFilePath())
            .emojiCode(sticker.getEmojiCode())
            .build();
    }
}
