package com.primus.catalog.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.Topic;

public interface TopicRepository extends JpaRepository<Topic, Long> {

	// Spring Data JPA automatically generates the SQL "SELECT * FROM subject WHERE topicCode = ?"
    Optional<Topic> findTopicByTopicCode(String code);
}
