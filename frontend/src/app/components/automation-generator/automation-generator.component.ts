import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import {
  AutomationRequest,
  AutomationResponse,
  PostmanGenerationRequest
} from '../../models/test-scenario.model';
import { ApiService } from '../../services/api.service';

export interface FrameworkOption {
  name: string;
  displayName: string;
  description: string;
  icon: string;
  language: string;
  color: string;
}

@Component({
  selector: 'app-automation-generator',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule,
    MatSnackBarModule
  ],
  templateUrl: './automation-generator.component.html',
  styleUrls: ['./automation-generator.component.scss']
})
export class AutomationGeneratorComponent {
  selectedFramework = 'robotframework';
  frameworks: FrameworkOption[] = [
    {
      name: 'robotframework',
      displayName: 'Robot Framework',
      description: 'Browser library with Playwright',
      icon: 'smart_toy',
      language: 'robot',
      color: '#00b0d8'
    },
    {
      name: 'jest',
      displayName: 'Jest + Playwright',
      description: 'JavaScript testing framework',
      icon: 'javascript',
      language: 'javascript',
      color: '#c21325'
    },
    {
      name: 'cucumber',
      displayName: 'Cucumber BDD',
      description: 'Behavior-driven development',
      icon: 'eco',
      language: 'gherkin',
      color: '#23d96c'
    },
    {
      name: 'newman',
      displayName: 'Newman/Postman',
      description: 'API testing collections',
      icon: 'api',
      language: 'json',
      color: '#ff6c37'
    }
  ];
  applicationUrl = '';
  technology = 'web';
  testScenarios = '';
  customPrompt = '';
  generatedCode: AutomationResponse | null = null;
  isLoading = false;
  showSuccess = false;
  errorMessage = '';
  loadingStep = 0;
  readonly loadingSteps = ['Analyzing scenarios...', 'Generating automation code...', 'Adding assertions...', 'Formatting output...'];
  activeTab: 'code' | 'setup' | 'dependencies' = 'code';
  private loadingInterval: ReturnType<typeof setInterval> | null = null;

  technologyOptions = [
    { value: 'web', label: 'Web' },
    { value: 'api', label: 'API' },
    { value: 'mobile', label: 'Mobile' }
  ];

  // Postman-specific fields
  postmanInputType: 'endpoint' | 'swagger' = 'endpoint';
  postmanEndpointUrl = '';
  postmanHttpMethod = 'GET';
  postmanRequestBody = '';
  postmanHeaders = '';
  postmanSwaggerJson = '';
  postmanBaseUrl = '';
  postmanAdditionalInstructions = '';
  swaggerFileName = '';

  httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

  constructor(
    private apiService: ApiService,
    private snackBar: MatSnackBar
  ) {}

  selectFramework(name: string): void {
    this.selectedFramework = name;
  }

  generateCode(): void {
    if (this.isPostmanSelected()) {
      this.generatePostmanCode();
      return;
    }

    if (!this.testScenarios.trim()) {
      return;
    }

    this.isLoading = true;
    this.generatedCode = null;
    this.showSuccess = false;
    this.errorMessage = '';
    this.startLoadingSteps();

    const framework = this.frameworks.find(f => f.name === this.selectedFramework);
    const language = framework?.language ?? 'robot';

    const request: AutomationRequest = {
      testScenario: this.testScenarios.trim(),
      framework: this.selectedFramework,
      language,
      applicationUrl: this.applicationUrl.trim() || undefined,
      technology: this.technology,
      scenarios: [
        {
          id: 'TC-001',
          title: 'Generated from user input',
          description: this.testScenarios.trim(),
          category: 'functional',
          priority: 'high',
          steps: this.testScenarios
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          expectedResult: 'System behaves as expected for valid and invalid cases.'
        }
      ],
      customPrompt: this.customPrompt.trim() || undefined
    };

    this.apiService.generateAutomation(request).subscribe({
      next: (response) => this.handleSuccess(response),
      error: (err) => this.handleError(err)
    });
  }

  isPostmanSelected(): boolean {
    return this.selectedFramework === 'newman';
  }

  canGenerate(): boolean {
    if (this.isPostmanSelected()) {
      return this.postmanInputType === 'endpoint'
        ? !!this.postmanEndpointUrl.trim()
        : !!this.postmanSwaggerJson.trim();
    }
    return !!this.testScenarios?.trim();
  }

  onSwaggerFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];
    this.swaggerFileName = file.name;

    const reader = new FileReader();
    reader.onload = () => {
      this.postmanSwaggerJson = reader.result as string;
      this.snackBar.open(`Loaded ${file.name}`, 'Dismiss', {
        duration: 2000, panelClass: ['snackbar-success']
      });
    };
    reader.onerror = () => {
      this.snackBar.open('Failed to read file', 'Dismiss', {
        duration: 3000, panelClass: ['snackbar-error']
      });
    };
    reader.readAsText(file);
  }

  private generatePostmanCode(): void {
    if (!this.canGenerate()) return;

    this.isLoading = true;
    this.generatedCode = null;
    this.showSuccess = false;
    this.errorMessage = '';
    this.startLoadingSteps();

    const request: PostmanGenerationRequest = {
      inputType: this.postmanInputType,
      endpointUrl: this.postmanEndpointUrl.trim() || undefined,
      httpMethod: this.postmanHttpMethod || undefined,
      requestBodyExample: this.postmanRequestBody.trim() || undefined,
      headersJson: this.postmanHeaders.trim() || undefined,
      swaggerJson: this.postmanSwaggerJson.trim() || undefined,
      baseUrl: this.postmanBaseUrl.trim() || undefined,
      additionalInstructions: this.postmanAdditionalInstructions.trim() || undefined,
    };

    this.apiService.generatePostmanCollection(request).subscribe({
      next: (response) => this.handleSuccess(response),
      error: (err) => this.handleError(err)
    });
  }

  private handleSuccess(response: AutomationResponse): void {
    this.generatedCode = response;
    this.activeTab = 'code';
    this.isLoading = false;
    this.stopLoadingSteps();
    this.showSuccess = true;
    setTimeout(() => (this.showSuccess = false), 4000);
    this.snackBar.open('Automation code generated successfully', 'Dismiss', {
      duration: 3000, panelClass: ['snackbar-success']
    });
  }

  private handleError(err: any): void {
    this.isLoading = false;
    this.stopLoadingSteps();
    this.errorMessage = err?.error?.message || err?.message || 'Failed to generate automation code. Please try again.';
    this.snackBar.open('Generation failed — see error details below', 'Dismiss', {
      duration: 4000, panelClass: ['snackbar-error']
    });
  }

  retryGenerate(): void {
    this.errorMessage = '';
    this.generateCode();
  }

  private startLoadingSteps(): void {
    this.loadingStep = 0;
    this.loadingInterval = setInterval(() => {
      if (this.loadingStep < this.loadingSteps.length - 1) {
        this.loadingStep++;
      }
    }, 2500);
  }

  private stopLoadingSteps(): void {
    if (this.loadingInterval) {
      clearInterval(this.loadingInterval);
      this.loadingInterval = null;
    }
  }

  copyCode(): void {
    if (!this.generatedCode?.code) return;
    navigator.clipboard.writeText(this.generatedCode.code).then(() => {
      this.snackBar.open('Code copied to clipboard', 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
    }).catch(() => {
      this.snackBar.open('Failed to copy', 'Dismiss', { duration: 2000, panelClass: ['snackbar-error'] });
    });
  }

  downloadCode(): void {
    if (!this.generatedCode?.code) return;

    const extension = this.getFileExtension();
    const fileName = this.generatedCode.fileName ?? `generated-test-${Date.now()}${extension}`;
    const fullName = fileName.includes('.') ? fileName : `${fileName}${extension}`;

    const mimeTypes: Record<string, string> = {
      '.robot': 'text/plain',
      '.js': 'text/javascript',
      '.ts': 'text/typescript',
      '.feature': 'text/plain',
      '.json': 'application/json'
    };
    const mimeType = mimeTypes[extension] ?? 'text/plain';

    const blob = new Blob([this.generatedCode.code], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fullName;
    a.click();
    URL.revokeObjectURL(url);
    this.snackBar.open(`Downloaded ${fullName}`, 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
  }

  loadTemplate(): void {
    this.isLoading = true;
    this.generatedCode = null;

    this.apiService.getFrameworkTemplate(this.selectedFramework).subscribe({
      next: (response) => {
        this.generatedCode = response;
        this.activeTab = 'code';
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  getFileExtension(): string {
    const framework = this.frameworks.find(f => f.name === this.selectedFramework);
    const lang = framework?.language ?? 'robot';

    const extensions: Record<string, string> = {
      robot: '.robot',
      javascript: '.js',
      gherkin: '.feature',
      json: '.json'
    };
    return extensions[lang] ?? '.txt';
  }

  getSelectedFrameworkColor(): string {
    const f = this.frameworks.find(x => x.name === this.selectedFramework);
    return f?.color ?? '#6366f1';
  }

  getInstallCommands(): string {
    if (!this.generatedCode?.dependencies?.length) return '';
    const deps = this.generatedCode.dependencies;
    if (this.selectedFramework === 'robotframework') {
      return `pip install ${deps.join(' ')}`;
    }
    return `npm install ${deps.join(' ')}`;
  }

  getTabIndex(): number {
    return this.activeTab === 'code' ? 0 : this.activeTab === 'setup' ? 1 : 2;
  }

  setActiveTabByIndex(index: number): void {
    this.activeTab = index === 0 ? 'code' : index === 1 ? 'setup' : 'dependencies';
  }

  getCodeLines(): string[] {
    if (!this.generatedCode?.code) return [];
    return this.generatedCode.code.split('\n');
  }
}
