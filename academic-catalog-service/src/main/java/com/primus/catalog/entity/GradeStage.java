package com.primus.catalog.entity;

public enum GradeStage {
	PRE_PRIMARY("PRE"),
    PRIMARY("PRI"),
    MIDDLE("MID"),
    SECONDARY("SEC"),
    HIGHER_SECONDARY("HIG"),
    UNDERGRADUATE("UG");

    private final String code;
    GradeStage(String code) { this.code = code; }
    public String getCode() { return code; }

    public static GradeStage fromRank(int rank) {
        if (rank <= 0) return PRE_PRIMARY;
        if (rank <= 5) return PRIMARY;
        if (rank <= 8) return MIDDLE;
        if (rank <= 10) return SECONDARY;
        if (rank <= 12) return HIGHER_SECONDARY;
        return UNDERGRADUATE;
    }
}
