package com.school.lms.controller;

import com.school.lms.dto.ChatContactDto;
import com.school.lms.dto.DirectMessageDto;
import com.school.lms.service.DirectChatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/chat")
@CrossOrigin(origins = "*")
public class DirectChatController {

    @Autowired
    private DirectChatService directChatService;

    @GetMapping("/contacts")
    public ResponseEntity<List<ChatContactDto>> getContacts(
            @RequestParam(required = false, defaultValue = "mentor@engloray.com") String userEmail,
            @RequestParam(required = false) Integer gradeNumber) {
        List<ChatContactDto> contacts = directChatService.getContactsForUser(userEmail, gradeNumber);
        return ResponseEntity.ok(contacts);
    }

    @GetMapping("/conversation")
    public ResponseEntity<List<DirectMessageDto>> getConversation(
            @RequestParam String user1Email,
            @RequestParam String user2Email) {
        List<DirectMessageDto> conversation = directChatService.getConversation(user1Email, user2Email);
        return ResponseEntity.ok(conversation);
    }

    @PostMapping("/messages")
    public ResponseEntity<DirectMessageDto> sendMessage(@RequestBody DirectMessageDto messageDto) {
        DirectMessageDto saved = directChatService.sendDirectMessage(messageDto);
        return ResponseEntity.ok(saved);
    }
}
