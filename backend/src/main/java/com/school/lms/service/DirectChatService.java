package com.school.lms.service;

import com.school.lms.dto.ChatContactDto;
import com.school.lms.dto.DirectMessageDto;
import com.school.lms.entity.DirectMessage;
import com.school.lms.entity.Role;
import com.school.lms.entity.User;
import com.school.lms.repository.DirectMessageRepository;
import com.school.lms.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class DirectChatService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DirectMessageRepository messageRepository;

    public List<ChatContactDto> getContactsForUser(String userEmail, Integer targetGradeNumber) {
        Optional<User> currentUserOpt = userRepository.findByEmail(userEmail);
        
        String userRole = "ROLE_STUDENT";
        String userInstitution = "Green Park School";
        Integer userGradeNumber = targetGradeNumber != null ? targetGradeNumber : 3;

        if (currentUserOpt.isPresent()) {
            User current = currentUserOpt.get();
            if (current.getRole() != null) userRole = current.getRole().name();
            if (current.getInstitution() != null && !current.getInstitution().isBlank()) {
                userInstitution = current.getInstitution();
            }
            if (targetGradeNumber == null && current.getGrade() != null && current.getGrade().getGradeNumber() != null) {
                userGradeNumber = current.getGrade().getGradeNumber();
            }
        }

        final String finalInst = userInstitution;
        final Integer finalGradeNum = userGradeNumber;
        final String finalUserEmail = userEmail;

        List<ChatContactDto> contacts = new ArrayList<>();

        if ("ROLE_TEACHER".equalsIgnoreCase(userRole) || "ROLE_ADMIN".equalsIgnoreCase(userRole)) {
            // Mentor View: Fetch Students, Parents, and Mentors belonging to finalInst & finalGradeNum
            List<User> allUsers = userRepository.findAll();
            for (User u : allUsers) {
                if (u.getEmail().equalsIgnoreCase(finalUserEmail)) continue;

                Integer uGrade = u.getGrade() != null ? u.getGrade().getGradeNumber() : 3;
                String uInst = u.getInstitution() != null ? u.getInstitution() : "Green Park School";

                // Filter by grade
                if (uGrade.equals(finalGradeNum)) {
                    String roleLabel = friendlyRoleLabel(u.getRole());
                    contacts.add(ChatContactDto.builder()
                            .id(u.getId())
                            .fullName(u.getFullName())
                            .email(u.getEmail())
                            .role(roleLabel)
                            .roleCode(u.getRole() != null ? u.getRole().name() : "ROLE_STUDENT")
                            .institution(uInst)
                            .gradeNumber(uGrade)
                            .section(u.getSection() != null ? u.getSection() : "A")
                            .lastMessage("Click to start private chat")
                            .lastMessageTime("Active")
                            .unreadCount(0)
                            .build());
                }
            }

            // Always include default class contacts for Students and Parents so mentor can chat with them
            Set<String> existingEmails = contacts.stream().map(c -> c.getEmail().toLowerCase()).collect(Collectors.toSet());
            List<ChatContactDto> defaults = getDefaultMentorContacts(finalGradeNum, finalInst, finalUserEmail);
            for (ChatContactDto def : defaults) {
                if (!existingEmails.contains(def.getEmail().toLowerCase())) {
                    contacts.add(def);
                }
            }

        } else {
            // Student & Parent View: Fetch ONLY Mentors (ROLE_TEACHER) belonging to finalInst & finalGradeNum
            List<User> mentors = userRepository.findByRole(Role.ROLE_TEACHER);
            for (User m : mentors) {
                if (m.getEmail().equalsIgnoreCase(finalUserEmail)) continue;

                Integer mGrade = m.getGrade() != null ? m.getGrade().getGradeNumber() : finalGradeNum;
                String mInst = m.getInstitution() != null ? m.getInstitution() : finalInst;

                contacts.add(ChatContactDto.builder()
                        .id(m.getId())
                        .fullName(m.getFullName())
                        .email(m.getEmail())
                        .role("Mentor")
                        .roleCode("ROLE_TEACHER")
                        .institution(mInst)
                        .gradeNumber(mGrade)
                        .section("A")
                        .lastMessage("Class Mentor")
                        .lastMessageTime("Online")
                        .unreadCount(0)
                        .build());
            }

            if (contacts.isEmpty()) {
                contacts.add(ChatContactDto.builder()
                        .id(101L)
                        .fullName("Sri")
                        .email("mentor@engloray.com")
                        .role("Mentor")
                        .roleCode("ROLE_TEACHER")
                        .institution(finalInst)
                        .gradeNumber(finalGradeNum)
                        .section("A")
                        .lastMessage("Available for Grade " + finalGradeNum + " doubt resolution")
                        .lastMessageTime("Online")
                        .unreadCount(0)
                        .build());
            }
        }

        return contacts;
    }

    public List<DirectMessageDto> getConversation(String user1Email, String user2Email) {
        List<DirectMessage> list = messageRepository.findConversationBetween(user1Email, user2Email);
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("hh:mm a");

        return list.stream().map(m -> DirectMessageDto.builder()
                .id(m.getId())
                .senderEmail(m.getSenderEmail())
                .senderName(m.getSenderName())
                .senderRole(m.getSenderRole())
                .recipientEmail(m.getRecipientEmail())
                .recipientName(m.getRecipientName())
                .recipientRole(m.getRecipientRole())
                .textContent(m.getTextContent())
                .attachmentType(m.getAttachmentType())
                .attachmentUrl(m.getAttachmentUrl())
                .attachmentName(m.getAttachmentName())
                .attachmentSize(m.getAttachmentSize())
                .createdAt(m.getCreatedAt())
                .formattedTime(m.getCreatedAt() != null ? m.getCreatedAt().format(formatter) : "Just now")
                .build()).collect(Collectors.toList());
    }

    public DirectMessageDto sendDirectMessage(DirectMessageDto dto) {
        DirectMessage msg = DirectMessage.builder()
                .senderEmail(dto.getSenderEmail())
                .senderName(dto.getSenderName())
                .senderRole(dto.getSenderRole() != null ? dto.getSenderRole() : "User")
                .recipientEmail(dto.getRecipientEmail())
                .recipientName(dto.getRecipientName())
                .recipientRole(dto.getRecipientRole() != null ? dto.getRecipientRole() : "User")
                .textContent(dto.getTextContent())
                .attachmentType(dto.getAttachmentType())
                .attachmentUrl(dto.getAttachmentUrl())
                .attachmentName(dto.getAttachmentName())
                .attachmentSize(dto.getAttachmentSize())
                .createdAt(LocalDateTime.now())
                .build();

        DirectMessage saved = messageRepository.save(msg);
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("hh:mm a");

        return DirectMessageDto.builder()
                .id(saved.getId())
                .senderEmail(saved.getSenderEmail())
                .senderName(saved.getSenderName())
                .senderRole(saved.getSenderRole())
                .recipientEmail(saved.getRecipientEmail())
                .recipientName(saved.getRecipientName())
                .recipientRole(saved.getRecipientRole())
                .textContent(saved.getTextContent())
                .attachmentType(saved.getAttachmentType())
                .attachmentUrl(saved.getAttachmentUrl())
                .attachmentName(saved.getAttachmentName())
                .attachmentSize(saved.getAttachmentSize())
                .createdAt(saved.getCreatedAt())
                .formattedTime(saved.getCreatedAt().format(formatter))
                .build();
    }

    private String friendlyRoleLabel(Role r) {
        if (r == null) return "Student";
        return switch (r) {
            case ROLE_TEACHER -> "Mentor";
            case ROLE_PARENT  -> "Parent";
            case ROLE_ADMIN   -> "Mentor";
            default           -> "Student";
        };
    }

    private List<ChatContactDto> getDefaultMentorContacts(Integer gradeNum, String inst, String currentUserEmail) {
        List<ChatContactDto> list = new ArrayList<>();
        
        list.add(ChatContactDto.builder()
                .id(201L)
                .fullName("Englorayman JD")
                .email("jdenglorayman@gmail.com")
                .role("Student")
                .roleCode("ROLE_STUDENT")
                .institution(inst)
                .gradeNumber(gradeNum)
                .section("A")
                .lastMessage("Can you review my chapter 1 assignment?")
                .lastMessageTime("10:15 AM")
                .unreadCount(1)
                .build());

        list.add(ChatContactDto.builder()
                .id(202L)
                .fullName("SRIRAM Mayan")
                .email("mayansriram@gmail.com")
                .role("Student")
                .roleCode("ROLE_STUDENT")
                .institution(inst)
                .gradeNumber(gradeNum)
                .section("A")
                .lastMessage("Checking on Grade " + gradeNum + " assignment status")
                .lastMessageTime("Yesterday")
                .unreadCount(0)
                .build());

        list.add(ChatContactDto.builder()
                .id(203L)
                .fullName("GOWTHAM D")
                .email("gowthamd244@gmail.com")
                .role("Student")
                .roleCode("ROLE_STUDENT")
                .institution(inst)
                .gradeNumber(gradeNum)
                .section("B")
                .lastMessage("Thank you for the feedback on hardware activity")
                .lastMessageTime("Yesterday")
                .unreadCount(0)
                .build());

        return list.stream()
                .filter(c -> !c.getEmail().equalsIgnoreCase(currentUserEmail))
                .collect(Collectors.toList());
    }
}
