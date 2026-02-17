package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestScenario {

    private String id;

    private String title;

    private String description;

    /** Category: smoke, functional, regression, performance, sanity */
    private String category;

    /** Priority: high, medium, low */
    private String priority;

    private List<String> steps;

    private String expectedResult;

    private List<String> tags;
}
