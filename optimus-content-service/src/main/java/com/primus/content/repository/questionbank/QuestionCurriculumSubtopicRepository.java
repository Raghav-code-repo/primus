package com.primus.content.repository.questionbank;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import com.primus.content.entity.questionbank.*;

public interface QuestionCurriculumSubtopicRepository
extends JpaRepository<QuestionCurriculumSubtopic,
                     QuestionCurriculumSubtopicId> {

List<QuestionCurriculumSubtopic> findByQuestionId(Long questionId);

boolean existsByCurriculumSubtopicId(UUID curriculumSubtopicId);
}