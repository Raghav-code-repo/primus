package com.primus.content.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "content_version_curriculum_subtopic")
public class ContentVersionCurriculumSubtopicMapping {
		
		@Id
		@GeneratedValue(strategy = GenerationType.UUID)
		@Column(name = "id")
		private UUID id;
		
		@ManyToOne(fetch = FetchType.LAZY)
		@JoinColumn(name = "content_version_id", nullable = false)
		ContentVersion version;
		
		@Column(name = "curriculum_subtopic_id", nullable = false)
		UUID subtopicId;
		
		@Column(name = "created_at", nullable = false)
		Instant createdAt;

		public ContentVersionCurriculumSubtopicMapping() {
			super();
		}
		
		public ContentVersionCurriculumSubtopicMapping(ContentVersion v, UUID s) {
			version = v;
			subtopicId = s;
			createdAt = Instant.now();
		}

		public UUID getId() {
			return id;
		}

		public void setId(UUID id) {
			this.id = id;
		}

		public ContentVersion getVersion() {
			return version;
		}

		public void setVersion(ContentVersion version) {
			this.version = version;
		}

		public UUID getSubtopicId() {
			return subtopicId;
		}

		public void setSubtopicId(UUID subtopicId) {
			this.subtopicId = subtopicId;
		}

		public Instant getCreatedAt() {
			return createdAt;
		}

		public void setCreatedAt(Instant createdAt) {
			this.createdAt = createdAt;
		}
		
		

}
