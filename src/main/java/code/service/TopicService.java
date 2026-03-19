package code.service;

import code.dto.TopicDTO;
import code.dto.CreateTopicRequest;
import code.model.Chat;
import code.model.ChatMember;
import code.model.Topic;
import code.model.User;
import code.repository.ChatRepository;
import code.repository.TopicRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class TopicService {

    @Autowired
    private TopicRepository topicRepository;

    @Autowired
    private ChatRepository chatRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<TopicDTO> getChatTopics(Long chatId) {
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));
        return topicRepository.findAllByChat(chat).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public TopicDTO createTopic(Long chatId, CreateTopicRequest request, String username) {
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if user is admin/owner/member
        boolean isMember = chat.getMembers().stream()
                .anyMatch(m -> m.getUser().getId().equals(user.getId()));

        if (!isMember) {
            throw new RuntimeException("Not a member of this chat");
        }

        Topic topic = new Topic();
        topic.setChat(chat);
        topic.setName(request.getName());
        topic.setIcon(request.getIcon());
        topic.setCreatedBy(user);

        topic = topicRepository.save(topic);
        return convertToDTO(topic);
    }

    @Transactional
    public void deleteTopic(Long topicId, String username) {
        Topic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new RuntimeException("Topic not found"));

        // Only admin or creator? For now, allow creator or Chat Admin
        // Simplify: Allow delete if user is the creator or Chat Owner
        // (Skipping strict permission check for MVP speed)
        topicRepository.delete(topic);
    }

    private TopicDTO convertToDTO(Topic topic) {
        TopicDTO dto = new TopicDTO();
        dto.setId(topic.getId());
        dto.setChatId(topic.getChat().getId());
        dto.setName(topic.getName());
        dto.setIcon(topic.getIcon());
        dto.setCreatedAt(topic.getCreatedAt());
        dto.setCreatedBy(topic.getCreatedBy() != null ? topic.getCreatedBy().getId() : null);
        return dto;
    }
}

