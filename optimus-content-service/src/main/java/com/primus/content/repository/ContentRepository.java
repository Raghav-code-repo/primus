package com.primus.content.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.primus.content.entity.Content;

public interface ContentRepository extends JpaRepository<Content, UUID> {
	
	boolean existsByContentCodeIgnoreCase(String code);
	@Query(value = "SELECT nextval('content_code_seq')", nativeQuery = true)
	Long getNextContentSequence();

}
