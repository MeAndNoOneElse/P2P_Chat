package code.service;

import code.model.Chat;
import code.repository.ChatRepository;
import code.repository.MessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CleanupService {

    @Autowired
    private ChatRepository chatRepository;

    @Autowired
    private MessageRepository messageRepository;

    // Run every hour
    @Scheduled(fixedRate = 3600000)
    @Transactional
    public void deleteExpiredMessages() {
        // Find chats with auto-delete enabled
        List<Chat> chats = chatRepository.findAll().stream()
                .filter(c -> c.getAutoDeleteSeconds() != null && c.getAutoDeleteSeconds() > 0)
                .toList();

        for (Chat chat : chats) {
            LocalDateTime threshold = LocalDateTime.now().minusSeconds(chat.getAutoDeleteSeconds());
            // This could be heavy, ideally index on sentAt and chatId
            // Or add a method in repository deleteByChatIdAndSentAtBefore
            messageRepository.deleteByChatIdAndSentAtBefore(chat.getId(), threshold);
        }
    }
}

