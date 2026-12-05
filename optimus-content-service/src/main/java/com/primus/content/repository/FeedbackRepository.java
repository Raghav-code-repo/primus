package com.primus.content.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.content.entity.Feedback;
import com.primus.content.entity.FeedbackStatus;

public interface FeedbackRepository extends JpaRepository<Feedback, UUID> {
	List<Feedback> findByVersion_IdOrderByPageNumberAscCreatedAtAsc(UUID id);

	long countByVersion_IdAndStatus(UUID id, FeedbackStatus status);
}
