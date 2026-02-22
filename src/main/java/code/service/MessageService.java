package code.service;

import code.dto.MessageDTO;
import code.dto.SendMessageRequest;
import code.model.Conversation;
import code.model.Message;
import code.model.User;
import code.repository.ConversationRepository;
import code.repository.MessageRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class MessageService {

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private ConversationRepository conversationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Transactional
    public MessageDTO sendMessage(SendMessageRequest request, String username) {
        User sender = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Conversation conversation = conversationRepository.findById(request.getConversationId())
                .orElseThrow(() -> new RuntimeException("Conversation not found"));

        if (!conversation.getParticipants().contains(sender)) {
            throw new RuntimeException("User is not a participant in this conversation");
        }

        Message message = new Message();
        message.setContent(request.getContent());
        message.setSender(sender);
        message.setConversation(conversation);
        message.setRead(false);

        message = messageRepository.save(message);

        MessageDTO messageDTO = convertToDTO(message);

        // Send notification via WebSocket to all participants
        conversation.getParticipants().forEach(participant -> {
            if (!participant.getId().equals(sender.getId())) {
                messagingTemplate.convertAndSendToUser(
                        participant.getUsername(),
                        "/queue/messages",
                        messageDTO
                );
            }
        });

        return messageDTO;
    }

    public List<MessageDTO> getConversationMessages(Long conversationId) {
        return messageRepository.findByConversationIdOrderBySentAtAsc(conversationId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    private MessageDTO convertToDTO(Message message) {
        MessageDTO dto = new MessageDTO();
        dto.setId(message.getId());
        dto.setContent(message.getContent());
        dto.setSentAt(message.getSentAt());
        dto.setSenderId(message.getSender().getId());
        dto.setSenderUsername(message.getSender().getUsername());
        dto.setConversationId(message.getConversation().getId());
        dto.setRead(message.isRead());
        return dto;
    }
}

