package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PostmanGenerationRequest {

    /** Input type: "endpoint" or "swagger" */
    @NotBlank(message = "Input type must not be blank")
    private String inputType;

    /** Single API endpoint URL (used when inputType = endpoint) */
    private String endpointUrl;

    /** HTTP method for the endpoint (GET, POST, PUT, DELETE, PATCH) */
    private String httpMethod;

    /** Optional request body example (JSON) for the endpoint */
    private String requestBodyExample;

    /** Optional request headers as JSON string */
    private String headersJson;

    /** Auth type: none, bearer, basic, apikey */
    private String authType;

    /** Auth token or credential payload */
    private String authValue;

    /** Swagger / OpenAPI JSON content (used when inputType = swagger) */
    private String swaggerJson;

    /** Optional: base URL override for swagger-derived requests */
    private String baseUrl;

    /** Optional additional instructions for the AI */
    private String additionalInstructions;
}
