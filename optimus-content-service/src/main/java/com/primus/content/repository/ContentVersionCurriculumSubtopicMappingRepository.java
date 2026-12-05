package com.primus.content.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.content.entity.ContentVersionCurriculumSubtopicMapping;

public interface ContentVersionCurriculumSubtopicMappingRepository extends JpaRepository<ContentVersionCurriculumSubtopicMapping, UUID> {

	List<ContentVersionCurriculumSubtopicMapping> findByVersion_Id(UUID id);

	void deleteByVersion_Id(UUID id);
}
