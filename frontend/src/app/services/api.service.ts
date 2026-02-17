import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, retry } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  TestGenerationRequest,
  TestGenerationResponse,
  AutomationRequest,
  AutomationResponse,
  ScriptGenerationRequest,
  FlowchartRequest,
  FlowchartResponse,
  FrameworkInfo,
  CategorizationRequest,
  CategorizationResponse,
  PostmanGenerationRequest
} from '../models/test-scenario.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ---------- Test Generation ----------

  generateTests(request: TestGenerationRequest): Observable<TestGenerationResponse> {
    return this.http
      .post<TestGenerationResponse>(`${this.baseUrl}/tests/generate`, request)
      .pipe(
        retry(1),
        catchError(this.handleError)
      );
  }

  // ---------- Test Categorization ----------

  categorizeTests(request: CategorizationRequest): Observable<CategorizationResponse> {
    return this.http
      .post<CategorizationResponse>(`${this.baseUrl}/tests/categorize`, request)
      .pipe(catchError(this.handleError));
  }

  // ---------- Automation Code ----------

  generateAutomation(request: AutomationRequest): Observable<AutomationResponse> {
    return this.http
      .post<AutomationResponse>(`${this.baseUrl}/automation/generate`, request)
      .pipe(catchError(this.handleError));
  }

  // ---------- Postman Collection Generation ----------

  generatePostmanCollection(request: PostmanGenerationRequest): Observable<AutomationResponse> {
    return this.http
      .post<AutomationResponse>(`${this.baseUrl}/automation/postman`, request)
      .pipe(catchError(this.handleError));
  }

  // ---------- Script Generation ----------

  generateScript(request: ScriptGenerationRequest): Observable<AutomationResponse> {
    return this.http
      .post<AutomationResponse>(`${this.baseUrl}/automation/script`, request)
      .pipe(catchError(this.handleError));
  }

  // ---------- Flowchart ----------

  generateFlowchart(request: FlowchartRequest): Observable<FlowchartResponse> {
    return this.http
      .post<FlowchartResponse>(`${this.baseUrl}/coverage/flowchart`, request)
      .pipe(catchError(this.handleError));
  }

  // ---------- Frameworks ----------

  getFrameworks(): Observable<FrameworkInfo[]> {
    return this.http
      .get<FrameworkInfo[]>(`${this.baseUrl}/frameworks`)
      .pipe(
        retry(2),
        catchError(this.handleError)
      );
  }

  getFrameworkTemplate(name: string): Observable<AutomationResponse> {
    return this.http
      .get<AutomationResponse>(`${this.baseUrl}/frameworks/${name}/template`)
      .pipe(catchError(this.handleError));
  }

  // ---------- Health ----------

  healthCheck(): Observable<any> {
    return this.http
      .get<any>(`${this.baseUrl}/health`)
      .pipe(catchError(this.handleError));
  }

  // ---------- Error Handler ----------

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unexpected error occurred';

    if (error.error instanceof ErrorEvent) {
      // Client-side / network error
      errorMessage = `Network error: ${error.error.message}`;
    } else {
      // Server-side error
      switch (error.status) {
        case 0:
          errorMessage = 'Unable to connect to the server. Please check if the backend is running.';
          break;
        case 400:
          errorMessage = error.error?.message || 'Invalid request. Please check your input.';
          break;
        case 401:
          errorMessage = 'Authentication required. Please check your API key in Settings.';
          break;
        case 403:
          errorMessage = 'Access denied. Insufficient permissions.';
          break;
        case 404:
          errorMessage = 'The requested resource was not found.';
          break;
        case 429:
          errorMessage = 'Too many requests. Please wait a moment and try again.';
          break;
        case 500:
          errorMessage = error.error?.message || 'Internal server error. Please try again later.';
          break;
        case 503:
          errorMessage = 'Service temporarily unavailable. Please try again later.';
          break;
        default:
          errorMessage = `Server error (${error.status}): ${error.error?.message || error.statusText}`;
      }
    }

    console.error('API Error:', errorMessage, error);
    return throwError(() => new Error(errorMessage));
  }
}
