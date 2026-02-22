package code.service;

import code.dto.ConversationDTO;
import code.dto.MessageDTO;
import code.dto.UserDTO;
import code.model.Conversation;
import code.model.Message;
import code.model.User;
import code.repository.ConversationRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ConversationService {

    @Autowired
    private ConversationRepository conversationRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public ConversationDTO createConversation(Long userId1, Long userId2) {
        Optional<Conversation> existingConversation =
                conversationRepository.findByTwoParticipants(userId1, userId2);

        if (existingConversation.isPresent()) {
            return convertToDTO(existingConversation.get());
        }

        User user1 = userRepository.findById(userId1)
                .orElseThrow(() -> new RuntimeException("User not found"));
        User user2 = userRepository.findById(userId2)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Conversation conversation = new Conversation();
        conversation.getParticipants().add(user1);
        conversation.getParticipants().add(user2);

        conversation = conversationRepository.save(conversation);

        user1.getConversations().add(conversation);
        user2.getConversations().add(conversation);
        userRepository.save(user1);
        userRepository.save(user2);

        return convertToDTO(conversation);
    }

    public List<ConversationDTO> getUserConversations(Long userId) {
        return conversationRepository.findByParticipantId(userId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public ConversationDTO getConversationById(Long id) {
        Conversation conversation = conversationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Conversation not found"));
        return convertToDTO(conversation);
    }

    private ConversationDTO convertToDTO(Conversation conversation) {
        ConversationDTO dto = new ConversationDTO();
        dto.setId(conversation.getId());
        dto.setCreatedAt(conversation.getCreatedAt());

        List<UserDTO> participants = conversation.getParticipants().stream()
                .map(user -> {
                    UserDTO userDTO = new UserDTO();
                    userDTO.setId(user.getId());
                    userDTO.setUsername(user.getUsername());
                    userDTO.setEmail(user.getEmail());
                    userDTO.setOnline(user.isOnline());
                    userDTO.setLastSeen(user.getLastSeen());
                    return userDTO;
                })
                .collect(Collectors.toList());
        dto.setParticipants(participants);

        Optional<Message> lastMessage = conversation.getMessages().stream()
                .max(Comparator.comparing(Message::getSentAt));

        if (lastMessage.isPresent()) {
            Message msg = lastMessage.get();
            MessageDTO msgDTO = new MessageDTO();
            msgDTO.setId(msg.getId());
            msgDTO.setContent(msg.getContent());
            msgDTO.setSentAt(msg.getSentAt());
            msgDTO.setSenderId(msg.getSender().getId());
            msgDTO.setSenderUsername(msg.getSender().getUsername());
            msgDTO.setConversationId(msg.getConversation().getId());
            msgDTO.setRead(msg.isRead());
            dto.setLastMessage(msgDTO);
        }

        return dto;
    }
}

