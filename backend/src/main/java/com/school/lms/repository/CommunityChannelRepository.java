package com.school.lms.repository;

import com.school.lms.entity.CommunityChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CommunityChannelRepository extends JpaRepository<CommunityChannel, Long> {
    Optional<CommunityChannel> findByChannelId(String channelId);
}
