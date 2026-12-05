package com.primus.content.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.content.entity.ContentWorkflowEvent;

public interface ContentWorkflowRepository extends JpaRepository<ContentWorkflowEvent, UUID> {

	List<ContentWorkflowEvent> findByVersionIdOrderByCreatedAtAsc(UUID id);
}
