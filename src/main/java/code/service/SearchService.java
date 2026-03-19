package code.service;

import code.dto.MessageDTO;
import code.dto.UserDTO;
import code.model.Message;
import code.model.User;
import code.repository.MessageRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SearchService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private MessageService messageService;

    public List<UserDTO> searchUsers(String query, String currentUsername) {
        return userService.searchUsers(query, currentUsername);
    }

    public List<MessageDTO> searchMessages(Long chatId, String query) {
        if (query == null || query.trim().isEmpty()) {
            return Collections.emptyList();
        }
        return messageRepository.searchMessagesInChat(chatId, query).stream()
                .map(messageService::convertToDTO) // Reusing conversion logic
                .collect(Collectors.toList());
    }
}

