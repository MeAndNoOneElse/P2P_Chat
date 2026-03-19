package code.service;

import code.dto.ChatDTO;
import code.dto.ChatSettingsDTO;
import code.dto.MessageDTO;
import code.dto.UserDTO;
import code.model.Chat;
import code.model.ChatMember;
import code.model.Message;
import code.model.User;
import code.model.Attachment;
import code.dto.AttachmentDTO;
import code.repository.ChatMemberRepository;
import code.repository.ChatRepository;
import code.repository.MessageRepository;
import code.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ChatService {

    @Autowired
    private ChatRepository chatRepository;

    @Autowired
    private ChatMemberRepository chatMemberRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Transactional
    public ChatDTO createOrGetChat(String currentUsername, Long targetUserId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Current user not found"));
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("Target user not found"));

        // Check if private chat exists
        Optional<Chat> existing = chatRepository.findExistingPrivateChat(currentUser, targetUser);
        if (existing.isPresent()) {
            return convertToDTO(existing.get(), currentUser);
        }

        Chat chat = new Chat();
        chat.setType(Chat.ChatType.PRIVATE);
        chat = chatRepository.save(chat);

        // Add members
        ChatMember member1 = ChatMember.builder()
                .chat(chat)
                .user(currentUser)
                .role(ChatMember.Role.OWNER)
                .build();
        ChatMember member2 = ChatMember.builder()
                .chat(chat)
                .user(targetUser)
                .role(ChatMember.Role.MEMBER)
                .build();

        chatMemberRepository.save(member1);
        chatMemberRepository.save(member2);

        return convertToDTO(chat, currentUser);
    }

    @Transactional(readOnly = true)
    public List<ChatDTO> getUserChats(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Find chats via ChatRepository query which joins members
        return chatRepository.findAllChatsByUser(user).stream()
                .map(chat -> convertToDTO(chat, user))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ChatDTO getChatById(Long chatId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));
        return convertToDTO(chat, user);
    }

    @Transactional
    public ChatDTO createGroup(String username, String title, String description, String typeStr) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Chat.ChatType type = Chat.ChatType.valueOf(typeStr);
        Chat chat = new Chat();
        chat.setType(type);
        chat.setTitle(title);
        chat.setDescription(description);

        // Save chat first
        chat = chatRepository.save(chat);

        // Add creator as owner
        ChatMember member = ChatMember.builder()
                .chat(chat)
                .user(user)
                .role(ChatMember.Role.valueOf("OWNER")) // Assuming Role enum has OWNER
                .build();

        chatMemberRepository.save(member);

        return convertToDTO(chat, user);
    }

    @Transactional
    public ChatDTO addMember(Long chatId, Long userId, String currentUsername) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        // Verify currentUser is OWNER or ADMIN
        boolean isAuthorized = chat.getMembers().stream()
                .anyMatch(m -> m.getUser().getId().equals(currentUser.getId()) &&
                        (m.getRole() == ChatMember.Role.OWNER || m.getRole() == ChatMember.Role.ADMIN));

        if (!isAuthorized) {
            throw new RuntimeException("Only admins can add members");
        }

        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Target user not found"));

        // Check if already member
        boolean isAlreadyMember = chat.getMembers().stream()
                .anyMatch(m -> m.getUser().getId().equals(targetUser.getId()));

        if (isAlreadyMember) {
            throw new RuntimeException("User is already a member");
        }

        ChatMember newMember = ChatMember.builder()
                .chat(chat)
                .user(targetUser)
                .role(ChatMember.Role.MEMBER)
                .build();

        chatMemberRepository.save(newMember);
        chat.getMembers().add(newMember); // update in memory for DTO conversion

        return convertToDTO(chat, currentUser);
    }

    @Transactional
    public ChatDTO updateChatSettings(Long chatId, ChatSettingsDTO settings, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        if (!chat.getMembers().stream().anyMatch(m -> m.getUser().getId().equals(user.getId()) && (m.getRole() == ChatMember.Role.OWNER || m.getRole() == ChatMember.Role.ADMIN))) {
             throw new RuntimeException("Not authorized");
        }

        if (settings.getTitle() != null) chat.setTitle(settings.getTitle());
        if (settings.getAutoDeleteSeconds() != null) chat.setAutoDeleteSeconds(settings.getAutoDeleteSeconds());
        if (settings.getHeavyFileAutoDeleteSeconds() != null) chat.setHeavyFileAutoDeleteSeconds(settings.getHeavyFileAutoDeleteSeconds());
        if (settings.getIsPublic() != null) chat.setIsPublic(settings.getIsPublic());

        chat = chatRepository.save(chat);
        return convertToDTO(chat, user);
    }

    @Transactional(readOnly = true)
    public List<AttachmentDTO> getChatAttachments(Long chatId, String typeStr, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        if (!chat.getMembers().stream().anyMatch(m -> m.getUser().getId().equals(user.getId()))) {
            throw new RuntimeException("Not a member");
        }

        List<Message> messages = messageRepository.findAllByChatId(chatId); // Should ideally be filtered query

        // Filter in memory for MVP (better: query DB)
        Attachment.AttachmentType type = typeStr != null ? Attachment.AttachmentType.valueOf(typeStr) : null;

        return messages.stream()
                .flatMap(m -> m.getAttachments().stream())
                .filter(a -> type == null || a.getType() == type)
                .map(this::convertAttachmentToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public void updateMemberRole(Long chatId, Long targetUserId, String roleStr, String username) {
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        // Check if current user is Owner/Admin
        ChatMember currentMember = chat.getMembers().stream()
                .filter(m -> m.getUser().getId().equals(currentUser.getId()))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Not member"));

        if (currentMember.getRole() != ChatMember.Role.OWNER && currentMember.getRole() != ChatMember.Role.ADMIN) {
            throw new RuntimeException("Not authorized");
        }

        ChatMember targetMember = chat.getMembers().stream()
                .filter(m -> m.getUser().getId().equals(targetUserId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Target user not found in chat"));

        ChatMember.Role newRole = ChatMember.Role.valueOf(roleStr);
        targetMember.setRole(newRole);
        chatMemberRepository.save(targetMember);
    }

    public ChatDTO convertToDTO(Chat chat, User currentUser) {
        ChatDTO dto = new ChatDTO();
        dto.setId(chat.getId());
        dto.setType(chat.getType().name());
        dto.setCreatedAt(chat.getCreatedAt());
        dto.setAvatarUrl(chat.getAvatarUrl());
        dto.setLink(chat.getLink());
        dto.setDescription(chat.getDescription());
        dto.setAutoDeleteSeconds(chat.getAutoDeleteSeconds());
        dto.setHeavyFileAutoDeleteSeconds(chat.getHeavyFileAutoDeleteSeconds());
        dto.setIsPublic(chat.getIsPublic());

        // Determine title
        if (chat.getType() == Chat.ChatType.PRIVATE) {
            // Find the other member
            Optional<ChatMember> otherMember = chat.getMembers().stream()
                    .filter(m -> !m.getUser().getId().equals(currentUser.getId()))
                    .findFirst();
            if (otherMember.isPresent()) {
                dto.setTitle(otherMember.get().getUser().getUsername());
                // Maybe set avatar to other user's avatar if chat avatar is null
                if (dto.getAvatarUrl() == null) {
                    dto.setAvatarUrl(otherMember.get().getUser().getAvatarUrl());
                }
            } else {
                dto.setTitle("Unknown");
            }
        } else {
            dto.setTitle(chat.getTitle());
        }

        // Check current user role
        Optional<ChatMember> membership = chat.getMembers().stream()
                .filter(m -> m.getUser().getId().equals(currentUser.getId()))
                .findFirst();
        dto.setMember(membership.isPresent());
        dto.setRole(membership.map(m -> m.getRole().name()).orElse(null));

        // Limited members info (e.g. top 5 or just count)
        dto.setMembersCount(chat.getMembers().size());

        // Convert members to DTOs
        List<UserDTO> memberDTOs = chat.getMembers().stream()
                .map(m -> {
                    User u = m.getUser();
                    UserDTO udto = new UserDTO();
                    udto.setId(u.getId());
                    udto.setUsername(u.getUsername());
                    udto.setEmail(u.getEmail());
                    udto.setOnline(Boolean.TRUE.equals(u.getOnline()));
                    udto.setLastSeen(u.getLastSeen());
                    udto.setAvatarUrl(u.getAvatarUrl());
                    return udto;
                })
                .collect(Collectors.toList());
        dto.setMembers(memberDTOs);

        // Last message
        if (chat.getLastMessage() != null) {
             dto.setLastMessage(convertMessageToDTO(chat.getLastMessage()));
        } else {
            // Fallback to query
            List<Message> lastMsgs = messageRepository.findTop50ByChatIdOrderBySentAtDesc(chat.getId());
            if (!lastMsgs.isEmpty()) {
                dto.setLastMessage(convertMessageToDTO(lastMsgs.get(0)));
            }
        }

        return dto;
    }

    private MessageDTO convertMessageToDTO(Message m) {
        MessageDTO dto = new MessageDTO();
        dto.setId(m.getId());
        dto.setContent(m.getContent());
        dto.setMessageType(m.getMessageType() != null ? m.getMessageType().name() : "TEXT");
        dto.setSentAt(m.getSentAt());
        dto.setSenderId(m.getSender().getId());
        dto.setSenderUsername(m.getSender().getUsername());
        dto.setChatId(m.getChat().getId());
        dto.setRead(Boolean.TRUE.equals(m.getIsRead()));
        return dto;
    }

    private AttachmentDTO convertAttachmentToDTO(Attachment attachment) {
        return AttachmentDTO.builder()
                .id(attachment.getId())
                .fileName(attachment.getFileName())
                .fileType(attachment.getFileType())
                .fileSize(attachment.getFileSize())
                .fileUrl("/api/files/" + attachment.getFileName())
                .type(attachment.getType() != null ? attachment.getType().name() : "FILE")
                .build();
    }
}
