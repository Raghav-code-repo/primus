package com.primus.course.service;

import com.primus.course.dto.Requests;
import com.primus.course.dto.Responses;
import com.primus.course.dto.Responses.CourseTargetView;
import com.primus.course.entity.Course;

import java.util.List;
import java.util.UUID;


public interface CourseService {

	public Responses.CourseTargetView createCourse(Requests.CourseCreate req);
	public Responses.CourseTargetView updateCourse(UUID courseId, Requests.CourseCreate req);
	public Responses.CourseTargetView createTarget(UUID courseId, Requests.CourseTarget req);
	public Responses.CourseTargetView updateTarget(UUID courseId, Requests.CourseTarget req);
	public List<Responses.CourseTargetView> getAllCourseTarget();
	public Responses.CourseTargetView getCourseTarget(UUID id);
	public void delete(UUID id);
	public Responses.CourseTargetView publish(UUID id);
	public Responses.CourseTargetView archive(UUID id);
	public Course active(UUID id);
	public boolean checkCourseEditable(Course course);
	public CourseTargetView submitToReview(UUID id);
}