package code.service;

import code.model.Chat;
import code.model.Message;
import code.model.User;
import code.repository.ChatMemberRepository;
import code.repository.ChatRepository;
import code.repository.MessageRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.annotation.PostConstruct;
import java.util.Collections;
import java.util.HashSet;
import java.util.Optional;

@Service
public class SystemChatService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ChatRepository chatRepository;

    @Autowired
    private ChatMemberRepository chatMemberRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ChatService chatService;

    private static final String SYSTEM_USERNAME = "System";

    @PostConstruct
    public void init() {
        if (!userRepository.existsByUsername(SYSTEM_USERNAME)) {
            User systemUser = new User();
            systemUser.setUsername(SYSTEM_USERNAME);
            systemUser.setPassword(passwordEncoder.encode("system_secure_pass_" + System.currentTimeMillis())); // Random pass
            systemUser.setEmail("system@chat.internal");
            systemUser.setBio("Official System Notifications");
            // Set role/admin if needed
            userRepository.save(systemUser);
        }
    }

    @Transactional
    public void sendWelcomeMessage(User newUser) {
        User systemUser = userRepository.findByUsername(SYSTEM_USERNAME)
                .orElse(null);

        if (systemUser == null) {
            // Should be initialized in @PostConstruct, but safe check
            init();
            systemUser = userRepository.findByUsername(SYSTEM_USERNAME)
                    .orElseThrow(() -> new RuntimeException("System user not found"));
        }

        if (newUser.getUsername().equals(SYSTEM_USERNAME)) return;

        // Create Chat - Private System Chat
        Chat chat = new Chat();
        chat.setType(Chat.ChatType.PRIVATE);
        chat.setTitle("System Notifications");
        chat.setDescription("Official System Information");
        chat = chatRepository.save(chat);

        // Add System Member
        code.model.ChatMember mem1 = new code.model.ChatMember();
        mem1.setChat(chat);
        mem1.setUser(systemUser);
        mem1.setRole(code.model.ChatMember.Role.OWNER);
        chatMemberRepository.save(mem1);

        // Add New User Member
        code.model.ChatMember mem2 = new code.model.ChatMember();
        mem2.setChat(chat);
        mem2.setUser(newUser);
        mem2.setRole(code.model.ChatMember.Role.MEMBER);
        chatMemberRepository.save(mem2);

        // Send Welcome Message
        String content = "Welcome to P2P Chat! 🚀\n\n" +
                "Here are some features you can explore:\n" +
                "- **Markdown Support**: You can use **bold**, *italic*, `code` and more!\n" +
                "- **Secure**: Your messages and files are encrypted.\n" +
                "- **Groups & Channels**: Create communities.\n" +
                "- **Stickers**: Send fun stickers.\n\n" +
                "Enjoy your stay!";

        Message message = new Message();
        message.setChat(chat);
        message.setSender(systemUser);
        message.setContent(content);
        message.setMessageType(Message.MessageType.TEXT);
        messageRepository.save(message); // Encryption handled by @Convert

        chat.setLastMessage(message);
        chatRepository.save(chat);
    }
}


