package code.service;

import code.dto.ReactionDTO;
import code.model.Message;
import code.model.MessageReaction;
import code.model.User;
import code.repository.MessageReactionRepository;
import code.repository.MessageRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReactionService {

    @Autowired private MessageReactionRepository reactionRepository;
    @Autowired private MessageRepository messageRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private SimpMessagingTemplate messagingTemplate;

    @Transactional
    public List<ReactionDTO> toggleReaction(Long messageId, String emoji, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Message not found"));

        Optional<MessageReaction> existing =
                reactionRepository.findByMessageIdAndUserIdAndEmoji(messageId, user.getId(), emoji);

        if (existing.isPresent()) {
            reactionRepository.delete(existing.get());
        } else {
            MessageReaction reaction = new MessageReaction();
            reaction.setMessage(message);
            reaction.setUser(user);
            reaction.setEmoji(emoji);
            reactionRepository.save(reaction);
        }

        List<ReactionDTO> reactions = getReactionsForMessage(messageId);

        // Broadcast updated reactions to chat topic
        Long chatId = message.getChat().getId();
        Map<String, Object> event = new HashMap<>();
        event.put("messageId", messageId);
        event.put("reactions", reactions);
        messagingTemplate.convertAndSend("/topic/chat/" + chatId + "/reactions", event);

        return reactions;
    }

    public List<ReactionDTO> getReactionsForMessage(Long messageId) {
        List<MessageReaction> all = reactionRepository.findByMessageId(messageId);
        Map<String, List<MessageReaction>> grouped = all.stream()
                .collect(Collectors.groupingBy(MessageReaction::getEmoji));

        return grouped.entrySet().stream()
                .map(e -> new ReactionDTO(
                        e.getKey(),
                        (long) e.getValue().size(),
                        e.getValue().stream().map(r -> r.getUser().getId()).collect(Collectors.toList())
                ))
                .collect(Collectors.toList());
    }

    public List<ReactionDTO> getReactionsForMessages(List<Long> messageIds) {
        if (messageIds.isEmpty()) return Collections.emptyList();
        return reactionRepository.findByMessageIdIn(messageIds).stream()
                .collect(Collectors.groupingBy(r -> r.getMessage().getId()))
                .values().stream()
                .flatMap(reactions -> {
                    Map<String, List<MessageReaction>> grouped = reactions.stream()
                            .collect(Collectors.groupingBy(MessageReaction::getEmoji));
                    return grouped.entrySet().stream().map(e -> new ReactionDTO(
                            e.getKey(),
                            (long) e.getValue().size(),
                            e.getValue().stream().map(r -> r.getUser().getId()).collect(Collectors.toList())
                    ));
                })
                .collect(Collectors.toList());
    }
}

