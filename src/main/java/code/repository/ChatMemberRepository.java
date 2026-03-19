package code.repository;

import code.model.Chat;
import code.model.ChatMember;
import code.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatMemberRepository extends JpaRepository<ChatMember, Long> {
    List<ChatMember> findByUser(User user);
    List<ChatMember> findByChat(Chat chat);
    Optional<ChatMember> findByChatAndUser(Chat chat, User user);
    boolean existsByChatAndUser(Chat chat, User user);
}

