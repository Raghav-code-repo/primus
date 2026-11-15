package com.olympiad.liveclass.service;

import com.olympiad.liveclass.dto.LiveClassRecordingResponse;
import com.olympiad.liveclass.entity.LiveClass;
import com.olympiad.liveclass.entity.LiveClassRecording;
import com.olympiad.liveclass.enums.RecordingStatus;
import com.olympiad.liveclass.exception.InvalidRequestException;
import com.olympiad.liveclass.exception.NodeUnavailableException;
import com.olympiad.liveclass.exception.RecordingConflictException;
import com.olympiad.liveclass.exception.RecordingPendingReconciliationException;
import com.olympiad.liveclass.exception.ResourceNotFoundException;
import com.olympiad.liveclass.integration.node.NodeClassroomClient;
import com.olympiad.liveclass.repository.LiveClassRecordingRepository;
import com.olympiad.liveclass.repository.LiveClassRepository;
import com.olympiad.liveclass.security.LiveClassPrincipal;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatusCode;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClientException;

import java.time.Instant;
import java.lang.reflect.InvocationTargetException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class LiveClassRecordingService {

    private static final List<RecordingStatus> ACTIVE_LIFECYCLE_STATUSES =
            List.of(RecordingStatus.STARTING, RecordingStatus.ACTIVE, RecordingStatus.STOPPING);

    /**
     * Valid callback-driven state transitions. The service sets STARTING/STOPPING
     * directly; only the Node callback may advance ACTIVE/COMPLETED/FAILED.
     */
    private static final Map<RecordingStatus, Set<RecordingStatus>> VALID_CALLBACK_TRANSITIONS =
            Map.of(
                    RecordingStatus.STARTING, Set.of(RecordingStatus.ACTIVE, RecordingStatus.FAILED),
                    RecordingStatus.STOPPING, Set.of(RecordingStatus.COMPLETED, RecordingStatus.FAILED),
                    RecordingStatus.ACTIVE, Set.of(RecordingStatus.FAILED),
                    RecordingStatus.COMPLETED, Set.of(),
                    RecordingStatus.FAILED, Set.of()
            );

    private static final Set<String> RECOGNIZED_CONFLICT_CONSTRAINTS =
            Set.of(
                    "idx_live_class_recordings_active_one_per_class",
                    "uq_live_class_recordings_egress_id"
            );

    private final LiveClassRepository liveClassRepository;
    private final LiveClassRecordingRepository recordingRepository;
    private final LiveClassService liveClassService;
    private final NodeClassroomClient nodeClassroomClient;

    public LiveClassRecordingService(
            LiveClassRepository liveClassRepository,
            LiveClassRecordingRepository recordingRepository,
            LiveClassService liveClassService,
            NodeClassroomClient nodeClassroomClient) {
        this.liveClassRepository = liveClassRepository;
        this.recordingRepository = recordingRepository;
        this.liveClassService = liveClassService;
        this.nodeClassroomClient = nodeClassroomClient;
    }

    /**
     * Return recordings for a class with metadata only.
     * Teachers may read only their own classes and need LIVE_CLASS_RECORD_READ.
     * Administrators follow the existing admin policy.
     * Students need LIVE_CLASS_REPLAY and must be assigned to the class or
     * enrolled in its course. The scheduled class end time imposes no limit.
     */
    @Transactional(readOnly = true)
    public List<LiveClassRecordingResponse> listRecordings(
            UUID classId,
            LiveClassPrincipal principal) {

        requireAuthenticated(principal);

        LiveClass liveClass = liveClassRepository.findById(classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Live class not found: " + classId));

        Set<String> roles = principal.roles();
        Set<String> authorities = currentAuthorities();

        if (roles.contains("ADMIN")) {
            // Administrator: existing admin policy, no ownership restriction.
        } else if (roles.contains("TEACHER")) {
            UUID teacherId = parseUserId(principal.userId());
            if (!teacherId.equals(liveClass.getTeacherId())) {
                throw new AccessDeniedException(
                        "Teachers can access recordings only for their own live classes");
            }
            if (!authorities.contains("LIVE_CLASS_RECORD_READ")) {
                throw new AccessDeniedException("Missing permission LIVE_CLASS_RECORD_READ");
            }
        } else if (roles.contains("STUDENT")) {
            if (!authorities.contains("LIVE_CLASS_REPLAY")) {
                throw new AccessDeniedException("Missing permission LIVE_CLASS_REPLAY");
            }
            UUID studentId = parseUserId(principal.userId());
            liveClassService.ensureStudentCanAccess(classId, studentId);
        } else {
            throw new AccessDeniedException("You are not authorized to view recordings");
        }

        return recordingRepository.findByLiveClassIdOrderByCreatedAtDesc(classId).stream()
                .map(LiveClassRecordingResponse::from)
                .collect(Collectors.toList());
    }

    /**
     * Return one recording by ID, bound to the requested class.
     * Same authorization as listRecordings.
     */
    @Transactional(readOnly = true)
    public LiveClassRecordingResponse getRecording(
            UUID classId,
            UUID recordingId,
            LiveClassPrincipal principal) {

        requireAuthenticated(principal);

        LiveClass liveClass = liveClassRepository.findById(classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Live class not found: " + classId));

        Set<String> roles = principal.roles();
        Set<String> authorities = currentAuthorities();

        if (roles.contains("ADMIN")) {
            // Administrator: existing admin policy.
        } else if (roles.contains("TEACHER")) {
            UUID teacherId = parseUserId(principal.userId());
            if (!teacherId.equals(liveClass.getTeacherId())) {
                throw new AccessDeniedException(
                        "Teachers can access recordings only for their own live classes");
            }
            if (!authorities.contains("LIVE_CLASS_RECORD_READ")) {
                throw new AccessDeniedException("Missing permission LIVE_CLASS_RECORD_READ");
            }
        } else if (roles.contains("STUDENT")) {
            if (!authorities.contains("LIVE_CLASS_REPLAY")) {
                throw new AccessDeniedException("Missing permission LIVE_CLASS_REPLAY");
            }
            UUID studentId = parseUserId(principal.userId());
            liveClassService.ensureStudentCanAccess(classId, studentId);
        } else {
            throw new AccessDeniedException("You are not authorized to view recordings");
        }

        LiveClassRecording recording = recordingRepository.findByIdAndLiveClassId(recordingId, classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Recording not found: " + recordingId));

        return LiveClassRecordingResponse.from(recording);
    }

    /* ---------- Lifecycle methods prepared for the Node Egress integration ---------- */

    /**
     * Start recording for a class.
     * Creates a STARTING recording placeholder, then asks Node to begin Egress.
     * The recording stays STARTING until the Node callback confirms ACTIVE.
     * On definitive Node HTTP rejection, the recording is marked FAILED.
     * On transport-level failure (timeout, connection reset), the recording
     * stays STARTING and the outcome is reported as pending reconciliation.
     */
    @Transactional(noRollbackFor = RecordingPendingReconciliationException.class)
    public LiveClassRecording startRecording(UUID classId, LiveClassPrincipal principal) {
        requireAuthenticated(principal);

        LiveClass liveClass = liveClassRepository.findById(classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Live class not found: " + classId));

        Set<String> roles = principal.roles();
        boolean isAdmin = roles.contains("ADMIN");
        boolean isTeacher = roles.contains("TEACHER");

        if (!isAdmin && !isTeacher) {
            throw new AccessDeniedException("Only teachers and administrators can start recordings");
        }
        if (isTeacher && !isAdmin) {
            UUID teacherId = parseUserId(principal.userId());
            if (!teacherId.equals(liveClass.getTeacherId())) {
                throw new AccessDeniedException(
                        "Teachers can start recordings only for their own live classes");
            }
            if (!currentAuthorities().contains("LIVE_CLASS_RECORD_START")) {
                throw new AccessDeniedException("Missing permission LIVE_CLASS_RECORD_START");
            }
        }

        // Reconcile any existing active-lifecycle recording against authoritative
        // LiveKit Egress state before deciding whether to block or proceed.
        Optional<LiveClassRecording> existing = recordingRepository
                .findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(classId, ACTIVE_LIFECYCLE_STATUSES);
        if (existing.isPresent()) {
            LiveClassRecording active = existing.get();
            if (active.getStatus() == RecordingStatus.ACTIVE) {
                // Genuinely active: return idempotently, no duplicate Egress.
                return active;
            }
            // STARTING or STOPPING: reconcile, then decide.
            reconcileActiveLifecycle(active);
            recordingRepository.saveAndFlush(active);
            if (ACTIVE_LIFECYCLE_STATUSES.contains(active.getStatus())) {
                // Still active after reconciliation: return idempotently.
                return active;
            }
            // Otherwise reconciliation moved it to a terminal state; fall through
            // to start a fresh recording below.
        }

        LiveClassRecording recording = new LiveClassRecording();
        recording.setLiveClassId(classId);
        recording.setStatus(RecordingStatus.STARTING);
        try {
            recording = recordingRepository.saveAndFlush(recording);
        } catch (DataIntegrityViolationException ex) {
            if (isRecognizedRecordingConstraint(ex)) {
                throw new RecordingConflictException(
                        "A recording for class " + classId + " is already in an active lifecycle");
            }
            throw ex;
        }

        // Ask Node to start Egress. The room name comes from the persisted live class
        // entity; clients must not supply arbitrary room names.
        try {
            Map<String, Object> nodeResponse = nodeClassroomClient.startRecording(recording.getId(), classId, liveClass.getRoomName());
            String egressId = extractEgressId(nodeResponse);
            if (egressId != null && !egressId.isBlank()) {
                recording.setEgressId(egressId);
            }
            // Node accepted the start request. The recording stays STARTING until the
            // Node callback confirms ACTIVE. Reconciliation handles timeouts.
            return recordingRepository.saveAndFlush(recording);
        } catch (HttpClientErrorException | HttpServerErrorException ex) {
            // Definitive HTTP rejection from Node: mark FAILED.
            markRecordingFailed(recording, "Node rejected recording start: " + sanitizedNodeError(ex));
            throw new NodeUnavailableException("Node recording service rejected start request");
        } catch (RestClientException ex) {
            // Transport-level failure (timeout, connection reset, etc.): outcome is
            // ambiguous. Preserve STARTING so the recording can be reconciled later.
            // Do not set endedAt or mark FAILED.
            recordingRepository.saveAndFlush(recording);
            throw new RecordingPendingReconciliationException(
                    "Node recording start outcome is ambiguous; recording " + recording.getId()
                            + " remains STARTING for reconciliation");
        }
    }

    /**
     * Reconcile a recording whose database status is STARTING or STOPPING against the
     * authoritative LiveKit Egress state tracked by Node. Never terminates a genuinely
     * active recording. Terminal states (COMPLETED/FAILED) are persisted; ambiguous
     * outcomes leave the recording unchanged for a later retry.
     */
    @Transactional(noRollbackFor = RecordingPendingReconciliationException.class)
    public LiveClassRecording reconcileRecording(
            UUID classId,
            UUID recordingId,
            LiveClassPrincipal principal) {

        requireAuthenticated(principal);

        LiveClass liveClass = liveClassRepository.findById(classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Live class not found: " + classId));

        Set<String> roles = principal.roles();
        boolean isAdmin = roles.contains("ADMIN");
        boolean isTeacher = roles.contains("TEACHER");

        if (!isAdmin && !isTeacher) {
            throw new AccessDeniedException("Only teachers and administrators can reconcile recordings");
        }
        if (isTeacher && !isAdmin) {
            UUID teacherId = parseUserId(principal.userId());
            if (!teacherId.equals(liveClass.getTeacherId())) {
                throw new AccessDeniedException(
                        "Teachers can reconcile recordings only for their own live classes");
            }
        }

        LiveClassRecording recording = recordingRepository.findByIdAndLiveClassId(recordingId, classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Recording not found: " + recordingId));

        reconcileActiveLifecycle(recording);
        recordingRepository.saveAndFlush(recording);
        return recording;
    }

    /**
     * Reconcile a single STARTING/STOPPING recording against Node's tracked Egress jobs.
     * Mutates the recording in place; the caller is responsible for persisting.
     */
    private void reconcileActiveLifecycle(LiveClassRecording recording) {
        if (recording.getStatus() == RecordingStatus.ACTIVE) {
            return;
        }

        String egressId = recording.getEgressId();
        if (egressId == null || egressId.isBlank()) {
            // Egress was never started; nothing authoritative to check.
            recording.setStatus(RecordingStatus.FAILED);
            recording.setEndedAt(Instant.now());
            recording.setFailureReason("No Egress ID associated; recording never started");
            return;
        }

        Optional<Map<String, Object>> nodeStatus;
        try {
            nodeStatus = nodeClassroomClient.getEgressStatus(egressId);
        } catch (RestClientException | NodeUnavailableException ex) {
            throw new RecordingPendingReconciliationException(
                    "Cannot reconcile recording " + recording.getId() + ": Node unreachable");
        }

        if (nodeStatus.isEmpty()) {
            // Node has no record of this Egress job: the process is gone.
            recording.setStatus(RecordingStatus.FAILED);
            recording.setEndedAt(Instant.now());
            recording.setFailureReason("Egress process " + egressId + " is no longer running");
            return;
        }

        Object statusObj = nodeStatus.get().get("status");
        String statusStr = statusObj != null ? statusObj.toString() : null;
        if (statusStr == null || statusStr.isBlank()) {
            return; // Cannot determine Egress state; leave unchanged for a later attempt.
        }

        RecordingStatus mapped;
        try {
            mapped = RecordingStatus.valueOf(statusStr.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return; // Unknown status; leave unchanged.
        }

        switch (mapped) {
            case COMPLETED:
                recording.setStatus(RecordingStatus.COMPLETED);
                recording.setEndedAt(Instant.now());
                Object fileName = nodeStatus.get().get("fileName");
                if (fileName != null) {
                    recording.setFileName(fileName.toString());
                }
                Object contentType = nodeStatus.get().get("contentType");
                if (contentType != null) {
                    recording.setContentType(contentType.toString());
                }
                Object fileSizeBytes = nodeStatus.get().get("fileSizeBytes");
                if (fileSizeBytes != null) {
                    recording.setFileSizeBytes(Long.valueOf(fileSizeBytes.toString()));
                }
                Object durationSeconds = nodeStatus.get().get("durationSeconds");
                if (durationSeconds != null) {
                    recording.setDurationSeconds(Integer.valueOf(durationSeconds.toString()));
                }
                break;
            case FAILED:
                recording.setStatus(RecordingStatus.FAILED);
                recording.setEndedAt(Instant.now());
                Object reason = nodeStatus.get().get("failureReason");
                recording.setFailureReason(reason != null ? reason.toString() : "Egress failed");
                break;
            default:
                // STARTING / ACTIVE / STOPPING: still active; leave unchanged.
                break;
        }
    }

    /**
     * Stop recording for a class.
     * Transitions the recording to STOPPING, then asks Node to stop Egress.
     * Only a validated Egress completion callback may mark the recording COMPLETED.
     * On definitive Node HTTP rejection, the recording is marked FAILED.
     * On transport-level failure (timeout, connection reset), the recording
     * stays STOPPING and the outcome is reported as pending reconciliation.
     */
    @Transactional(noRollbackFor = RecordingPendingReconciliationException.class)
    public LiveClassRecording stopRecording(
            UUID classId,
            UUID recordingId,
            LiveClassPrincipal principal) {

        requireAuthenticated(principal);

        LiveClass liveClass = liveClassRepository.findById(classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Live class not found: " + classId));

        Set<String> roles = principal.roles();
        boolean isAdmin = roles.contains("ADMIN");
        boolean isTeacher = roles.contains("TEACHER");

        if (!isAdmin && !isTeacher) {
            throw new AccessDeniedException("Only teachers and administrators can stop recordings");
        }
        if (isTeacher && !isAdmin) {
            UUID teacherId = parseUserId(principal.userId());
            if (!teacherId.equals(liveClass.getTeacherId())) {
                throw new AccessDeniedException(
                        "Teachers can stop recordings only for their own live classes");
            }
            if (!currentAuthorities().contains("LIVE_CLASS_RECORD_STOP")) {
                throw new AccessDeniedException("Missing permission LIVE_CLASS_RECORD_STOP");
            }
        }

        LiveClassRecording recording = recordingRepository.findByIdAndLiveClassId(recordingId, classId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Recording not found: " + recordingId));

        if (recording.getStatus() == RecordingStatus.STOPPING) {
            // Idempotent stop: a stop is already in progress for this recording.
            // Return the current state instead of erroring on duplicate stop clicks
            // or after a page reload loses the frontend toggling guard.
            return recording;
        }

        if (recording.getStatus() != RecordingStatus.ACTIVE && recording.getStatus() != RecordingStatus.STARTING) {
            throw new InvalidRequestException(
                    "Recording " + recordingId + " is not in a stoppable state (current: " + recording.getStatus() + ")");
        }

        recording.setStatus(RecordingStatus.STOPPING);
        try {
            recording = recordingRepository.saveAndFlush(recording);
        } catch (DataIntegrityViolationException ex) {
            if (isRecognizedRecordingConstraint(ex)) {
                throw new RecordingConflictException(
                        "Recording " + recordingId + " conflicts with an existing recording lifecycle");
            }
            throw ex;
        }

        String egressId = recording.getEgressId();
        if (egressId == null || egressId.isBlank()) {
            // No Egress ID was ever associated; nothing to stop.
            recording.setStatus(RecordingStatus.FAILED);
            recording.setEndedAt(Instant.now());
            recording.setFailureReason("No Egress ID associated with this recording");
            return recordingRepository.saveAndFlush(recording);
        }

        try {
            nodeClassroomClient.stopRecording(recordingId, egressId);
            // Node accepted the stop request. The recording stays STOPPING until the
            // Node callback confirms COMPLETED. Reconciliation handles timeouts.
            return recordingRepository.saveAndFlush(recording);
        } catch (HttpClientErrorException | HttpServerErrorException ex) {
            // Definitive HTTP rejection from Node: mark FAILED per failure policy.
            markRecordingFailed(recording, "Node rejected recording stop: " + sanitizedNodeError(ex));
            throw new NodeUnavailableException("Node recording service rejected stop request");
        } catch (RestClientException ex) {
            // Transport-level failure (timeout, connection reset, etc.): outcome is
            // ambiguous. Preserve STOPPING so the recording can be reconciled later.
            // Do not set endedAt or mark FAILED.
            throw new RecordingPendingReconciliationException(
                    "Node recording stop outcome is ambiguous; recording " + recordingId
                            + " remains STOPPING for reconciliation");
        }
    }

    /**
     * Process a Node callback for Egress lifecycle updates.
     * Validates the internal token (done in the controller), then updates the
     * recording status based on the callback payload.
     * Callback updates cannot modify recordings belonging to another class.
     * Only validated state transitions are allowed; terminal states are protected
     * from further modification (COMPACT overwrite protection).
     */
    @Transactional
    public LiveClassRecording processNodeCallback(
            UUID classId,
            UUID recordingId,
            String egressId,
            String status,
            String failureReason,
            String fileName,
            String contentType,
            Long fileSizeBytes,
            Integer durationSeconds) {

        LiveClassRecording recording = findRecording(recordingId);

        // ClassId matching: the callback must reference the same class as the recording.
        if (!recording.getLiveClassId().equals(classId)) {
            throw new InvalidRequestException(
                    "Callback classId " + classId + " does not match recording " + recordingId
                            + " classId " + recording.getLiveClassId());
        }

        // Egress ID matching.
        if (egressId != null && !egressId.isBlank()
                && (recording.getEgressId() == null || !recording.getEgressId().equals(egressId))) {
            throw new InvalidRequestException(
                    "Callback Egress ID " + egressId + " does not match recording " + recordingId);
        }

        RecordingStatus newStatus;
        try {
            newStatus = RecordingStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new InvalidRequestException("Invalid recording status: " + status);
        }

        RecordingStatus currentStatus = recording.getStatus();

        // Idempotency: same status callback. For COMPLETED, allow filling in
        // previously missing final file metadata without overwriting existing values.
        if (currentStatus == newStatus) {
            if (currentStatus == RecordingStatus.COMPLETED) {
                fillMissingMetadata(recording, fileName, contentType, fileSizeBytes, durationSeconds);
            }
            return recordingRepository.saveAndFlush(recording);
        }

        // Transition allowlisting: only allow valid callback-driven transitions.
        Set<RecordingStatus> allowedNext = VALID_CALLBACK_TRANSITIONS.get(currentStatus);
        if (allowedNext == null || !allowedNext.contains(newStatus)) {
            throw new InvalidRequestException(
                    "Invalid recording transition from " + currentStatus + " to " + newStatus);
        }

        // Terminal-state protection: FAILED is fully terminal - no changes allowed.
        // COMPLETED is terminal for status transitions; metadata fill-in is handled
        // by the idempotency branch above.
        if (currentStatus == RecordingStatus.FAILED) {
            throw new InvalidRequestException(
                    "Recording " + recordingId + " is in terminal state FAILED; no further updates allowed");
        }

        recording.setStatus(newStatus);

        switch (newStatus) {
            case ACTIVE:
                if (recording.getStartedAt() == null) {
                    recording.setStartedAt(Instant.now());
                }
                break;
            case COMPLETED:
            case FAILED:
                recording.setEndedAt(Instant.now());
                if (failureReason != null && newStatus == RecordingStatus.FAILED) {
                    recording.setFailureReason(failureReason);
                }
                if (fileName != null && !fileName.isBlank()) {
                    recording.setFileName(fileName);
                }
                if (contentType != null && !contentType.isBlank()) {
                    recording.setContentType(contentType);
                }
                if (fileSizeBytes != null) {
                    recording.setFileSizeBytes(fileSizeBytes);
                }
                if (durationSeconds != null) {
                    recording.setDurationSeconds(durationSeconds);
                }
                break;
            default:
                break;
        }

        return recordingRepository.saveAndFlush(recording);
    }

    /* ---------- Lifecycle helper methods retained for future Egress integration ---------- */

    @Transactional
    public LiveClassRecording associateEgressId(UUID recordingId, String egressId) {
        if (egressId == null || egressId.isBlank()) {
            throw new InvalidRequestException("Egress ID is required");
        }
        LiveClassRecording recording = findRecording(recordingId);
        recording.setEgressId(egressId);
        try {
            return recordingRepository.saveAndFlush(recording);
        } catch (DataIntegrityViolationException ex) {
            if (isRecognizedRecordingConstraint(ex)) {
                throw new RecordingConflictException("Egress ID " + egressId + " is already in use");
            }
            throw ex;
        }
    }

    @Transactional
    public LiveClassRecording markActive(UUID recordingId) {
        LiveClassRecording recording = findRecording(recordingId);
        recording.setStatus(RecordingStatus.ACTIVE);
        recording.setStartedAt(Instant.now());
        return saveConflictSafe(recording);
    }

    @Transactional
    public LiveClassRecording markStopping(UUID recordingId) {
        LiveClassRecording recording = findRecording(recordingId);
        recording.setStatus(RecordingStatus.STOPPING);
        return saveConflictSafe(recording);
    }

    @Transactional
    public LiveClassRecording markCompleted(
            UUID recordingId,
            String fileName,
            String contentType,
            Long fileSizeBytes,
            Integer durationSeconds,
            String storageKey) {

        LiveClassRecording recording = findRecording(recordingId);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEndedAt(Instant.now());
        recording.setFileName(fileName);
        recording.setContentType(contentType);
        recording.setFileSizeBytes(fileSizeBytes);
        recording.setDurationSeconds(durationSeconds);
        recording.setStorageKey(storageKey);
        return saveConflictSafe(recording);
    }

    @Transactional
    public LiveClassRecording markFailed(UUID recordingId, String failureReason) {
        LiveClassRecording recording = findRecording(recordingId);
        recording.setStatus(RecordingStatus.FAILED);
        recording.setEndedAt(Instant.now());
        recording.setFailureReason(failureReason);
        return saveConflictSafe(recording);
    }

    /* ---------- helpers ---------- */

    private LiveClassRecording findRecording(UUID recordingId) {
        return recordingRepository.findById(recordingId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Recording not found: " + recordingId));
    }

    private LiveClassRecording saveConflictSafe(LiveClassRecording recording) {
        try {
            return recordingRepository.saveAndFlush(recording);
        } catch (DataIntegrityViolationException ex) {
            if (isRecognizedRecordingConstraint(ex)) {
                throw new RecordingConflictException(
                        "Recording " + recording.getId() + " conflicts with an existing recording lifecycle");
            }
            throw ex;
        }
    }

    private void markRecordingFailed(LiveClassRecording recording, String reason) {
        recording.setStatus(RecordingStatus.FAILED);
        recording.setEndedAt(Instant.now());
        recording.setFailureReason(reason);
        try {
            recordingRepository.saveAndFlush(recording);
        } catch (DataIntegrityViolationException ex) {
            // If we cannot persist the failure status, the recording may remain STARTING.
            // Log and continue; the exception to the client is the more important signal.
        }
    }

    /**
     * Fill in previously missing final file metadata on a duplicate COMPLETED
     * callback. Existing non-null values are never overwritten with null or
     * blank values.
     */
    private void fillMissingMetadata(
            LiveClassRecording recording,
            String fileName,
            String contentType,
            Long fileSizeBytes,
            Integer durationSeconds) {
        if (fileName != null && !fileName.isBlank()
                && (recording.getFileName() == null || recording.getFileName().isBlank())) {
            recording.setFileName(fileName);
        }
        if (contentType != null && !contentType.isBlank()
                && (recording.getContentType() == null || recording.getContentType().isBlank())) {
            recording.setContentType(contentType);
        }
        if (fileSizeBytes != null && recording.getFileSizeBytes() == null) {
            recording.setFileSizeBytes(fileSizeBytes);
        }
        if (durationSeconds != null && recording.getDurationSeconds() == null) {
            recording.setDurationSeconds(durationSeconds);
        }
    }

    private String extractEgressId(Map<String, Object> nodeResponse) {
        if (nodeResponse == null) {
            return null;
        }
        Object egressId = nodeResponse.get("egressId");
        return egressId != null ? egressId.toString() : null;
    }

    private String extractStatus(Map<String, Object> nodeResponse) {
        if (nodeResponse == null) {
            return null;
        }
        Object status = nodeResponse.get("status");
        return status != null ? status.toString() : null;
    }

    /**
     * Returns a client-safe message for a Node error. Never exposes raw stack traces,
     * internal URLs, or other implementation details.
     */
    private String sanitizedNodeError(RestClientException ex) {
        if (ex instanceof HttpServerErrorException serverError) {
            return "Node returned HTTP " + serverError.getStatusCode().value();
        }
        if (ex instanceof HttpClientErrorException clientError) {
            return "Node returned HTTP " + clientError.getStatusCode().value();
        }
        return ex.getClass().getSimpleName();
    }

    /**
     * Returns true only when the underlying database constraint violated by the
     * given DataIntegrityViolationException is one of the recording uniqueness
     * constraints that should be surfaced as HTTP 409.
     */
    public static boolean isRecognizedRecordingConstraint(DataIntegrityViolationException ex) {
        String constraintName = extractConstraintName(ex);
        return constraintName != null && RECOGNIZED_CONFLICT_CONSTRAINTS.contains(constraintName);
    }

    /**
     * Walks the exception chain looking for a PostgreSQL PSQLException and
     * extracts its server-reported constraint name via reflection, since the
     * PostgreSQL JDBC driver is a runtime-scoped dependency and cannot be
     * referenced directly in compile-time code.
     */
    public static String extractConstraintName(DataIntegrityViolationException ex) {
        Throwable cause = ex.getCause();
        while (cause != null) {
            if ("org.postgresql.util.PSQLException".equals(cause.getClass().getName())) {
                try {
                    Object serverErrorMessage =
                            cause.getClass().getMethod("getServerErrorMessage").invoke(cause);
                    if (serverErrorMessage != null) {
                        Object constraint =
                                serverErrorMessage.getClass().getMethod("getConstraint")
                                        .invoke(serverErrorMessage);
                        if (constraint instanceof String constraintName) {
                            return constraintName;
                        }
                    }
                } catch (InvocationTargetException | IllegalAccessException
                         | NoSuchMethodException ignored) {
                    // Continue walking the chain.
                }
            }
            cause = cause.getCause();
        }
        return null;
    }

    private Set<String> currentAuthorities() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getAuthorities() == null) {
            return Set.of();
        }
        return authentication.getAuthorities().stream()
                .map(org.springframework.security.core.GrantedAuthority::getAuthority)
                .collect(Collectors.toSet());
    }

    private void requireAuthenticated(LiveClassPrincipal principal) {
        if (principal == null
                || principal.userId() == null
                || principal.email() == null
                || principal.roles() == null) {
            throw new AccessDeniedException("A valid authenticated user is required");
        }
    }

    private UUID parseUserId(String userId) {
        try {
            return UUID.fromString(userId);
        } catch (RuntimeException ex) {
            throw new AccessDeniedException("Authenticated user ID is invalid");
        }
    }
}
