package code.service;

import code.dto.AttachmentDTO;
import code.dto.MessageDTO;
import code.dto.SendMessageRequest;
import code.model.Attachment;
import code.model.Chat;
import code.model.Message;
import code.model.User;
import code.repository.ChatMemberRepository;
import code.repository.ChatRepository;
import code.repository.MessageRepository;
import code.repository.UserRepository;
import code.repository.AttachmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MessageService {

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private ChatRepository chatRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ChatMemberRepository chatMemberRepository;

    @Autowired
    private AttachmentRepository attachmentRepository;

    @Autowired
    private FileStorageService fileStorageService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ReactionService reactionService;

    @Transactional
    public MessageDTO sendMessage(SendMessageRequest request, String username) {
        User sender = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Chat chat = chatRepository.findById(request.getChatId())
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        boolean isMember = chatMemberRepository.existsByChatAndUser(chat, sender);
        if (!isMember) {
            throw new RuntimeException("User is not a member of this chat");
        }

        Message message = new Message();
        message.setContent(request.getContent());
        message.setSender(sender);
        message.setChat(chat);

        if (request.getMessageType() != null) {
            try {
                message.setMessageType(Message.MessageType.valueOf(request.getMessageType().toUpperCase()));
            } catch (IllegalArgumentException e) {
                message.setMessageType(Message.MessageType.TEXT);
            }
        }

        if (request.getReplyToId() != null) {
            Message replyTo = messageRepository.findById(request.getReplyToId())
                    .orElse(null);
            if (replyTo != null && replyTo.getChat().getId().equals(chat.getId())) {
                message.setReplyTo(replyTo);
            }
        }

        if (request.getAttachmentIds() != null && !request.getAttachmentIds().isEmpty()) {
            List<Attachment> attachments = attachmentRepository.findAllById(request.getAttachmentIds());
            message.setAttachments(attachments);
        } else if (request.getFileUrl() != null) {
            message.setFileUrl(request.getFileUrl());
        }

        message = messageRepository.save(message);

        chat.setLastMessage(message);
        chatRepository.save(chat);

        MessageDTO messageDTO = convertToDTO(message);

        messagingTemplate.convertAndSend("/topic/chat/" + chat.getId(), messageDTO);

        return messageDTO;
    }

    @Transactional(readOnly = true)
    public List<MessageDTO> getChatMessages(Long chatId) {
        return messageRepository.findByChatIdOrderBySentAtAsc(chatId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public MessageDTO convertToDTO(Message message) {
        MessageDTO dto = new MessageDTO();
        dto.setId(message.getId());
        dto.setContent(message.getContent());
        dto.setFileUrl(message.getFileUrl());
        dto.setMessageType(message.getMessageType() != null ? message.getMessageType().name() : "TEXT");
        dto.setSentAt(message.getSentAt());
        dto.setSenderId(message.getSender().getId());
        dto.setSenderUsername(message.getSender().getUsername());
        dto.setChatId(message.getChat().getId());
        dto.setRead(Boolean.TRUE.equals(message.getIsRead()));
        dto.setPinned(Boolean.TRUE.equals(message.getIsPinned()));
        dto.setViewsCount(message.getViewsCount() != null ? message.getViewsCount() : 0);

        if (message.getReplyTo() != null) {
            dto.setReplyToId(message.getReplyTo().getId());
            dto.setReplyToUsername(message.getReplyTo().getSender().getUsername());
            dto.setReplyToContent(message.getReplyTo().getContent());
        }

        if (message.getForwardFromId() != null) {
            dto.setForwardFromId(message.getForwardFromId());
        }

        if (message.getAttachments() != null) {
            List<AttachmentDTO> attDtos = message.getAttachments().stream()
                .map(att -> fileStorageService.convertToDTO(att))
                .collect(Collectors.toList());
            dto.setAttachments(attDtos);
        }

        if (message.getId() != null) {
            dto.setReactions(reactionService.getReactionsForMessage(message.getId()));
        } else {
            dto.setReactions(Collections.emptyList());
        }
        return dto;
    }

    @Transactional
    public void pinMessage(Long messageId, String username) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Message not found"));
        message.setIsPinned(true);
        messageRepository.save(message);
    }

    @Transactional
    public void unpinMessage(Long messageId, String username) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Message not found"));
        message.setIsPinned(false);
        messageRepository.save(message);
    }
}
