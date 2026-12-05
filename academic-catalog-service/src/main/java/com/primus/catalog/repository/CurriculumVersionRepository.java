package com.primus.catalog.repository;



import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.primus.catalog.entity.CurriculumVersion;
import java.util.UUID;

public interface CurriculumVersionRepository extends JpaRepository<CurriculumVersion, UUID> {

	boolean existsByProgramId(Long programId);
	
	boolean existsByGradeId(Long gradeId);
	
	boolean existsBySubjectId(Long subjectId);
	
    /**
     * Finds a specific curriculum version using the logical composite unique keys.
     */
	CurriculumVersion findByProgramIdAndGradeIdAndSubjectIdAndVersionNo(
			Long programId, Long gradeId, Long subjectId, String versionNo);

    /**
     * Retrieves all structural versions mapped to a specific Program, Grade, and Subject combination.
     */
    Optional<CurriculumVersion> findSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNo(
    		Long programId, Long gradeId, Long subjectId, String versionNo);
	
	boolean existsSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNoAndIdNot(
			Long programId, Long gradeId, Long subjectId, String versionNo, UUID id);

}





