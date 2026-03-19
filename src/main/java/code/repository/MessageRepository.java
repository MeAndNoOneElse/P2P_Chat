package code.repository;

import code.model.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("SELECT m FROM Message m JOIN FETCH m.sender WHERE m.chat.id = :chatId ORDER BY m.sentAt ASC")
    List<Message> findByChatIdOrderBySentAtAsc(@Param("chatId") Long chatId);

    @Query("SELECT m FROM Message m JOIN FETCH m.sender WHERE m.chat.id = :chatId ORDER BY m.sentAt DESC")
    List<Message> findTop50ByChatIdOrderBySentAtDesc(@Param("chatId") Long chatId);

    @Query("SELECT m FROM Message m JOIN FETCH m.sender WHERE m.chat.id = :chatId AND LOWER(m.content) LIKE LOWER(CONCAT('%', :query, '%')) ORDER BY m.sentAt DESC")
    List<Message> searchMessagesInChat(@Param("chatId") Long chatId, @Param("query") String query);

    List<Message> findAllByChatId(Long chatId);

    @Modifying
    @Query("DELETE FROM Message m WHERE m.chat.id = :chatId AND m.sentAt < :date")
    void deleteByChatIdAndSentAtBefore(@Param("chatId") Long chatId, @Param("date") java.time.LocalDateTime date);
}
