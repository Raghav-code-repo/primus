package com.primus.course.entity;

import jakarta.persistence.*;
import java.time.*;
import java.util.UUID;

@Entity
@Table(name = "course_offering")
public class CourseOffering {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "offering_id")
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "course_id")
	private Course course;
	
	@Column(name = "offering_code", nullable = false, unique = true, length = 50)
	private String offeringCode;
	
	@Column(name = "offering_name", nullable = false, length = 200)
	private String offeringName;
	
	@Column(name = "start_date", nullable = false)
	private LocalDate startDate;
	
	@Column(name = "end_date")
	private LocalDate endDate;
	
	@Column(name = "max_students")
    private Integer maxStudents;
	
	@Enumerated(EnumType.STRING)
	@Column(name = "delivery_mode", nullable = false, length = 20)
	private Enums.DeliveryMode deliveryMode;
	
	@Enumerated(EnumType.STRING)
	@Column(name = "batch_type", nullable = false, length = 20)
	private Enums.BatchType batchType;
	
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private Enums.OfferingStatus status = Enums.OfferingStatus.DRAFT;
	
	@Column(name = "course_revision", nullable = false)
	private long courseRevision = 1;
	
	@Column(name = "created_at", nullable = false)
	private Instant createdAt;

	public CourseOffering() {
	}

	public UUID getId() {
		return id;
	}
	
	@PrePersist
	void create() {
		createdAt = Instant.now();
	}

	public Course getCourse() {
		return course;
	}

	public void setCourse(Course course) {
		this.course = course;
	}

	public String getOfferingCode() {
		return offeringCode;
	}

	public void setOfferingCode(String offeringCode) {
		this.offeringCode = offeringCode;
	}

	public String getOfferingName() {
		return offeringName;
	}

	public void setOfferingName(String offeringName) {
		this.offeringName = offeringName;
	}

	public LocalDate getStartDate() {
		return startDate;
	}

	public void setStartDate(LocalDate startDate) {
		this.startDate = startDate;
	}

	public LocalDate getEndDate() {
		return endDate;
	}

	public void setEndDate(LocalDate endDate) {
		this.endDate = endDate;
	}

	public Integer getMaxStudents() {
		return maxStudents;
	}

	public void setMaxStudents(Integer maxStudents) {
		this.maxStudents = maxStudents;
	}

	public Enums.DeliveryMode getDeliveryMode() {
		return deliveryMode;
	}

	public void setDeliveryMode(Enums.DeliveryMode deliveryMode) {
		this.deliveryMode = deliveryMode;
	}

	public Enums.BatchType getBatchType() {
		return batchType;
	}

	public void setBatchType(Enums.BatchType batchType) {
		this.batchType = batchType;
	}

	public Enums.OfferingStatus getStatus() {
		return status;
	}

	public void setStatus(Enums.OfferingStatus status) {
		this.status = status;
	}

	public long getCourseRevision() {
		return courseRevision;
	}

	public void setCourseRevision(long courseRevision) {
		this.courseRevision = courseRevision;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}
	
	
}
