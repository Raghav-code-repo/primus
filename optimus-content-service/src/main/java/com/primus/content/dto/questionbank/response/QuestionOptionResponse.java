
package com.primus.content.dto.questionbank.response;
/*
 * public class QuestionOptionResponse {
 * 
 * private Long optionId; private String optionText; private Integer
 * displayOrder;
 * 
 * public QuestionOptionResponse() {}
 * 
 * public Long getOptionId() { return optionId; } public void setOptionId(Long
 * optionId) { this.optionId = optionId; }
 * 
 * public String getOptionText() { return optionText; } public void
 * setOptionText(String optionText) { this.optionText = optionText; }
 * 
 * public Integer getDisplayOrder() { return displayOrder; } public void
 * setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; } }
 */


public record QuestionOptionResponse(
        Long optionId,
        String optionText,
        Integer displayOrder
) {
}