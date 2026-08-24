package com.school.lms.repository;

import com.school.lms.entity.DirectMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DirectMessageRepository extends JpaRepository<DirectMessage, Long> {

    @Query("SELECT m FROM DirectMessage m WHERE " +
           "(LOWER(m.senderEmail) = LOWER(:email1) AND LOWER(m.recipientEmail) = LOWER(:email2)) OR " +
           "(LOWER(m.senderEmail) = LOWER(:email2) AND LOWER(m.recipientEmail) = LOWER(:email1)) " +
           "ORDER BY m.createdAt ASC")
    List<DirectMessage> findConversationBetween(@Param("email1") String email1, @Param("email2") String email2);

    @Query("SELECT m FROM DirectMessage m WHERE " +
           "LOWER(m.senderEmail) = LOWER(:userEmail) OR LOWER(m.recipientEmail) = LOWER(:userEmail) " +
           "ORDER BY m.createdAt DESC")
    List<DirectMessage> findAllForUser(@Param("userEmail") String userEmail);
}
