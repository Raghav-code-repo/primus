package com.primus.course.util;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

import com.primus.course.exception.ApiExceptions.Conflict;

public class CodeGeneratorUtil {

	private static final DateTimeFormatter YYMM_FORMATTER = DateTimeFormatter.ofPattern("yyMM");

	public static String buildOfferingPrefix(String programShort, Integer gradeNum, String subjectShort, LocalDate startDate, String batchType) {
        String yymm = startDate.format(YYMM_FORMATTER);
        String typeCode = switch (batchType.toUpperCase()) {
            case "WEEKEND" -> "WKD";
            case "WEEKDAY" -> "WDY";
            case "CRASH" -> "CRA";
            default -> throw new Conflict("Unknown/unsupported batch type: " + batchType);
        };
        return String.format("OFR-%s-%s-%s-%s-%s-",
                programShort.toUpperCase(), gradeNum, subjectShort.toUpperCase(), yymm, typeCode);
    }
}
