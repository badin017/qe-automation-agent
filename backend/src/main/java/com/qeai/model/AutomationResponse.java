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
public class AutomationResponse {

    private String framework;

    private String code;

    private String fileName;

    private String language;

    private List<String> dependencies;

    private String setupInstructions;
}
