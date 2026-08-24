package com.school.lms.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatContactDto {
    private Long id;
    private String fullName;
    private String email;
    private String role; // "Student", "Parent", "Mentor"
    private String roleCode; // "ROLE_STUDENT", "ROLE_PARENT", "ROLE_TEACHER"
    private String institution; // e.g. "Green Park School"
    private Integer gradeNumber; // e.g. 3
    private String section;
    private String lastMessage;
    private String lastMessageTime;
    private int unreadCount;
}
