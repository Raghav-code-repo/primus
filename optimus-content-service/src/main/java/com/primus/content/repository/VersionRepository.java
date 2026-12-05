package com.primus.content.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.content.entity.ContentVersion;

public interface VersionRepository extends JpaRepository<ContentVersion, UUID> {
	Optional<ContentVersion> findTopByContent_IdOrderByVersionNumberDesc(UUID id);

	List<ContentVersion> findByContent_IdOrderByVersionNumberDesc(UUID id);
}