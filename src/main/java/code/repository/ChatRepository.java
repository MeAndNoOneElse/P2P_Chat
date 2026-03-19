package code.repository;

import code.model.Chat;
import code.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatRepository extends JpaRepository<Chat, Long> {

    @Query("SELECT c FROM Chat c JOIN c.members m WHERE m.user = :user AND c.type = 'PRIVATE'")
    List<Chat> findPrivateChatsByUser(@Param("user") User user);

    @Query("SELECT c FROM Chat c JOIN c.members m WHERE m.user = :user")
    List<Chat> findAllChatsByUser(@Param("user") User user);

    @Query("SELECT c FROM Chat c WHERE c.type = 'PRIVATE' AND " +
           "(SELECT COUNT(m) FROM ChatMember m WHERE m.chat = c AND (m.user = :user1 OR m.user = :user2)) = 2")
    Optional<Chat> findExistingPrivateChat(@Param("user1") User user1, @Param("user2") User user2);

    Optional<Chat> findByLink(String link);
}

