package com.primus.course.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "class_session")
public class ClassSession {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "session_id")
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "offering_id")
	private CourseOffering offering;
	
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "lesson_id")
	private CourseLesson lesson;
	
	@Column(name = "session_title", nullable = false, length = 200)
	private String title;
	
	@Column(name = "first_class_date", nullable = false)
    private LocalDate firstClassDate;

    @Column(name = "last_class_date", nullable = false)
    private LocalDate lastClassDate;

    @Column(name = "session_date", nullable = false)
    private LocalDate sessionDate;
	
	@Column(name = "start_time", nullable = false)
	private LocalTime  startTime;
	
	@Column(name = "end_time", nullable = false)
	private LocalTime  endTime;
	
	@Column(name = "teacher_id")
	private UUID teacherId;
	
	@Enumerated(EnumType.STRING)
    @Column(name = "generation_strategy", nullable = false, length = 30)
    private Enums.SessionGenerationStrategy sessionGenerationStrategy = Enums.SessionGenerationStrategy.SINGLE;

	
	@Enumerated(EnumType.STRING)
	@Column(name = "session_status", nullable = false, length = 20)
	private Enums.SessionStatus status = Enums.SessionStatus.SCHEDULED;

	public ClassSession() {
	}

//	public ClassSession(CourseOffering o, CourseLesson l, String t, LocalDate fCD, LocalDate lCD, LocalDate sD,
//			LocalTime  s, LocalTime  e, UUID teacher, Enums.SessionGenerationStrategy sGenStr, Enums.SessionStatus st ) {
//		this.offering = o;
//		this.lesson = l;
//		this.title = t;
//		this.firstClassDate = fCD;
//		this.lastClassDate = lCD;
//		this.sessionDate = sD;
//		this.startTime = s;
//		this.endTime = e;
//		this.teacherId = teacher;
//		this.sessionGenerationStrategy = sGenStr;
//		this.status = st;
//	}

	public UUID getId() {
		return id;
	}

	public CourseOffering getOffering() {
		return offering;
	}

	public void setOffering(CourseOffering offering) {
		this.offering = offering;
	}

	public CourseLesson getLesson() {
		return lesson;
	}

	public void setLesson(CourseLesson lesson) {
		this.lesson = lesson;
	}

	public String getTitle() {
		return title;
	}

	public void setTitle(String title) {
		this.title = title;
	}

	public LocalDate getFirstClassDate() {
		return firstClassDate;
	}

	public void setFirstClassDate(LocalDate firstClassDate) {
		this.firstClassDate = firstClassDate;
	}

	public LocalDate getLastClassDate() {
		return lastClassDate;
	}

	public void setLastClassDate(LocalDate lastClassDate) {
		this.lastClassDate = lastClassDate;
	}

	public LocalDate getSessionDate() {
		return sessionDate;
	}

	public void setSessionDate(LocalDate sessionDate) {
		this.sessionDate = sessionDate;
	}

	public LocalTime getStartTime() {
		return startTime;
	}

	public void setStartTime(LocalTime startTime) {
		this.startTime = startTime;
	}

	public LocalTime getEndTime() {
		return endTime;
	}

	public void setEndTime(LocalTime endTime) {
		this.endTime = endTime;
	}

	public UUID getTeacherId() {
		return teacherId;
	}

	public void setTeacherId(UUID teacherId) {
		this.teacherId = teacherId;
	}

	public Enums.SessionGenerationStrategy getSessionGenerationStrategy() {
		return sessionGenerationStrategy;
	}

	public void setSessionGenerationStrategy(Enums.SessionGenerationStrategy sessionGenerationStrategy) {
		this.sessionGenerationStrategy = sessionGenerationStrategy;
	}

	public Enums.SessionStatus getStatus() {
		return status;
	}

	public void setStatus(Enums.SessionStatus status) {
		this.status = status;
	}
}
