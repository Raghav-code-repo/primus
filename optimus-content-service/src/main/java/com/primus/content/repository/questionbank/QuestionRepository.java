
package com.primus.content.repository.questionbank;

import com.primus.content.entity.questionbank.Question;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuestionRepository
        extends JpaRepository<Question, Long>,
                JpaSpecificationExecutor<Question> {

    @Query(value = """
        SELECT DISTINCT q.* FROM question q
        LEFT JOIN question_version qv ON qv.question_id = q.question_id
        WHERE (q.assigned_reviewer_user_id = :userId AND q.status IN ('SUBMITTED', 'IN_REVIEW'))
           OR (qv.assigned_reviewer_user_id = :userId AND qv.status IN ('SUBMITTED', 'IN_REVIEW')
               AND qv.version_no = (
                   SELECT MAX(qv2.version_no) FROM question_version qv2 WHERE qv2.question_id = q.question_id
               ))
        ORDER BY q.created_at DESC
        """, nativeQuery = true, countQuery = """
        SELECT COUNT(DISTINCT q.question_id) FROM question q
        LEFT JOIN question_version qv ON qv.question_id = q.question_id
        WHERE (q.assigned_reviewer_user_id = :userId AND q.status IN ('SUBMITTED', 'IN_REVIEW'))
           OR (qv.assigned_reviewer_user_id = :userId AND qv.status IN ('SUBMITTED', 'IN_REVIEW')
               AND qv.version_no = (
                   SELECT MAX(qv2.version_no) FROM question_version qv2 WHERE qv2.question_id = q.question_id
               ))
        """)
    Page<Question> findMyReviews(
            @Param("userId") String userId,
            Pageable pageable);

}
