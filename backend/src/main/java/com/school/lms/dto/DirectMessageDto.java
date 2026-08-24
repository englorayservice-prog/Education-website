package com.school.lms.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DirectMessageDto {
    private Long id;
    private String senderEmail;
    private String senderName;
    private String senderRole;
    private String recipientEmail;
    private String recipientName;
    private String recipientRole;
    private String textContent;
    private String attachmentType;
    private String attachmentUrl;
    private String attachmentName;
    private String attachmentSize;
    private LocalDateTime createdAt;
    private String formattedTime;
}
