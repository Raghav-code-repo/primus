package com.olympiad.liveclass.repository;

import com.olympiad.liveclass.entity.LiveClassRecording;
import com.olympiad.liveclass.enums.RecordingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LiveClassRecordingRepository
        extends JpaRepository<LiveClassRecording, UUID> {

    List<LiveClassRecording> findByLiveClassIdOrderByCreatedAtDesc(
            UUID liveClassId);

    Optional<LiveClassRecording> findByIdAndLiveClassId(
            UUID id, UUID liveClassId);

    Optional<LiveClassRecording> findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(
            UUID liveClassId, List<RecordingStatus> statuses);

    boolean existsByLiveClassIdAndStatusIn(
            UUID liveClassId, List<RecordingStatus> statuses);

    Optional<LiveClassRecording> findByEgressId(String egressId);
}
