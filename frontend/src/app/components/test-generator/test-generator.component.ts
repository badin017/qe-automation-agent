import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import {
  TestScenario,
  TestGenerationRequest,
  TestGenerationResponse
} from '../../models/test-scenario.model';
import { ApiService } from '../../services/api.service';

const CATEGORIES = ['All', 'Smoke', 'Functional', 'Regression', 'Performance', 'Sanity'];

@Component({
  selector: 'app-test-generator',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatTooltipModule,
    MatBadgeModule,
    MatSnackBarModule
  ],
  templateUrl: './test-generator.component.html',
  styleUrls: ['./test-generator.component.scss']
})
export class TestGeneratorComponent {
  applicationName = '';
  moduleName = '';
  requirements = '';
  additionalContext = '';
  customPrompt = '';

  isLoading = false;
  generatedResponse: TestGenerationResponse | null = null;
  selectedCategory = 'All';
  showSuccess = false;
  errorMessage = '';
  loadingStep = 0;
  readonly loadingSteps = ['Analyzing requirements...', 'Generating scenarios...', 'Categorizing tests...', 'Formatting results...'];

  readonly categories = CATEGORIES;
  expandedScenarioIds: Record<string, boolean> = {};

  private loadingInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private apiService: ApiService,
    private snackBar: MatSnackBar
  ) {}

  getScenarioKey(scenario: TestScenario): string {
    return scenario.id || scenario.title || '';
  }

  toggleSteps(scenario: TestScenario): void {
    const key = this.getScenarioKey(scenario);
    if (!key) return;
    this.expandedScenarioIds[key] = !this.expandedScenarioIds[key];
    this.expandedScenarioIds = { ...this.expandedScenarioIds };
  }

  isExpanded(scenario: TestScenario): boolean {
    return !!this.expandedScenarioIds[this.getScenarioKey(scenario)];
  }

  generateTests(): void {
    if (!this.requirements.trim() || !this.applicationName.trim()) {
      return;
    }

    this.isLoading = true;
    this.generatedResponse = null;
    this.showSuccess = false;
    this.errorMessage = '';
    this.startLoadingSteps();

    const request: TestGenerationRequest = {
      requirements: this.requirements.trim(),
      applicationName: this.applicationName.trim(),
      moduleName: this.moduleName.trim(),
      additionalContext: this.additionalContext.trim() || undefined,
      customPrompt: this.customPrompt.trim() || undefined
    };

    this.apiService.generateTests(request).subscribe({
      next: (response) => {
        this.generatedResponse = response;
        this.selectedCategory = 'All';
        this.isLoading = false;
        this.stopLoadingSteps();
        this.showSuccess = true;
        setTimeout(() => (this.showSuccess = false), 4000);
        this.snackBar.open(
          `Generated ${response.scenarios?.length ?? 0} test scenarios`,
          'Dismiss',
          { duration: 3000, panelClass: ['snackbar-success'] }
        );
      },
      error: (err) => {
        this.isLoading = false;
        this.stopLoadingSteps();
        this.errorMessage = err?.error?.message || err?.message || 'Failed to generate test scenarios. Please try again.';
        this.snackBar.open('Generation failed — see error details below', 'Dismiss', {
          duration: 4000,
          panelClass: ['snackbar-error']
        });
      }
    });
  }

  filterByCategory(category: string): void {
    this.selectedCategory = category;
  }

  getFilteredScenarios(): TestScenario[] {
    if (!this.generatedResponse?.scenarios) return [];

    if (this.selectedCategory === 'All') {
      return this.generatedResponse.scenarios;
    }

    const categoryKey = this.selectedCategory.toLowerCase();
    return this.generatedResponse.scenarios.filter(
      (s) => s.category?.toLowerCase() === categoryKey
    );
  }

  getCategoryCount(category: string): number {
    if (!this.generatedResponse?.scenarios) return 0;

    if (category === 'All') {
      return this.generatedResponse.scenarios.length;
    }

    const categoryKey = category.toLowerCase();
    return this.generatedResponse.scenarios.filter(
      (s) => s.category?.toLowerCase() === categoryKey
    ).length;
  }

  retryGenerate(): void {
    this.errorMessage = '';
    this.generateTests();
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

  exportTests(format: 'csv' | 'json'): void {
    const scenarios = this.getFilteredScenarios();
    if (!scenarios.length) return;

    if (format === 'csv') {
      const headers = ['Title', 'Category', 'Priority', 'Description', 'Steps', 'Expected Result', 'Tags'];
      const rows = scenarios.map((s) => [
        s.title,
        s.category,
        s.priority,
        s.description,
        (s.steps ?? []).join(' | '),
        s.expectedResult,
        (s.tags ?? []).join(', ')
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
      this.downloadFile(csv, `test-scenarios-${Date.now()}.csv`, 'text/csv');
      this.snackBar.open('Exported as CSV', 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
    } else {
      const json = JSON.stringify({ scenarios, exportedAt: new Date().toISOString() }, null, 2);
      this.downloadFile(json, `test-scenarios-${Date.now()}.json`, 'application/json');
      this.snackBar.open('Exported as JSON', 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
    }
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.snackBar.open('Copied to clipboard', 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
    }).catch(() => {
      this.snackBar.open('Failed to copy', 'Dismiss', { duration: 2000, panelClass: ['snackbar-error'] });
    });
  }

  clearResults(): void {
    this.generatedResponse = null;
    this.selectedCategory = 'All';
  }

  trackByScenarioId(_index: number, scenario: TestScenario): string {
    return scenario.id ?? scenario.title;
  }

  getScenarioCopyText(scenario: TestScenario): string {
    const parts = [
      `Title: ${scenario.title}`,
      `Category: ${scenario.category} | Priority: ${scenario.priority}`,
      `Description: ${scenario.description}`,
      '',
      'Steps:',
      ...(scenario.steps ?? []).map((s, i) => `${i + 1}. ${s}`),
      '',
      `Expected Result: ${scenario.expectedResult}`,
      scenario.tags?.length ? `Tags: ${scenario.tags.join(', ')}` : ''
    ];
    return parts.filter(Boolean).join('\n');
  }
}
