package com.primus.content.dto.questionbank.response;

import java.util.List;

public record QuestionMyReviewPageResponse(
        List<QuestionMyReviewResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last
) {}
