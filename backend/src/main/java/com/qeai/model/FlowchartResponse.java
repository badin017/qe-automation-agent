package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FlowchartResponse {

    private String mermaidCode;

    /** Coverage summary per category: e.g. {"smoke": 5, "functional": 12, ...} */
    private Map<String, Integer> coverageSummary;

    private double overallCoverage;
}
