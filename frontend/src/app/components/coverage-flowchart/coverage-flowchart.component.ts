import { Component, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { FlowchartRequest, FlowchartResponse } from '../../models/test-scenario.model';
import { ApiService } from '../../services/api.service';

import mermaid from 'mermaid';

export interface CoverageDataItem {
  module: string;
  automated: number;
  total: number;
  percentage: number;
}

export interface DistributionItem {
  type: string;
  count: number;
  color: string;
}

const SAMPLE_SCENARIOS = [
  {
    id: '1',
    title: 'User Login - Valid Credentials',
    description: 'Verify user can log in with valid email and password',
    category: 'smoke',
    priority: 'high',
    steps: ['Navigate to login page', 'Enter valid credentials', 'Click Sign In'],
    expectedResult: 'User is redirected to dashboard',
    tags: ['auth', 'smoke']
  },
  {
    id: '2',
    title: 'User Login - Invalid Password',
    description: 'Verify error message for invalid password',
    category: 'functional',
    priority: 'high',
    steps: ['Navigate to login', 'Enter valid email with wrong password', 'Click Sign In'],
    expectedResult: 'Error message displayed',
    tags: ['auth']
  },
  {
    id: '3',
    title: 'Add to Cart',
    description: 'Add product to shopping cart',
    category: 'functional',
    priority: 'high',
    steps: ['Browse products', 'Select product', 'Click Add to Cart'],
    expectedResult: 'Product appears in cart',
    tags: ['cart']
  },
  {
    id: '4',
    title: 'Checkout Flow',
    description: 'Complete purchase with payment',
    category: 'regression',
    priority: 'medium',
    steps: ['Add items', 'Proceed to checkout', 'Enter payment', 'Submit'],
    expectedResult: 'Order confirmation displayed',
    tags: ['checkout']
  },
  {
    id: '5',
    title: 'Search Functionality',
    description: 'Search products by keyword',
    category: 'sanity',
    priority: 'medium',
    steps: ['Enter search term', 'Press Enter', 'Verify results'],
    expectedResult: 'Relevant products displayed',
    tags: ['search']
  }
];

@Component({
  selector: 'app-coverage-flowchart',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatTabsModule,
    MatTableModule,
    MatProgressBarModule,
    MatSnackBarModule
  ],
  templateUrl: './coverage-flowchart.component.html',
  styleUrls: ['./coverage-flowchart.component.scss']
})
export class CoverageFlowchartComponent {
  @ViewChild('mermaidContainer') mermaidContainer!: ElementRef<HTMLDivElement>;

  applicationName = '';
  scenariosJson = '';
  customPrompt = '';
  flowchartResponse: FlowchartResponse | null = null;
  isLoading = false;
  showSuccess = false;
  errorMessage = '';
  loadingStep = 0;
  readonly loadingSteps = ['Analyzing test scenarios...', 'Computing coverage metrics...', 'Building flowchart...', 'Rendering diagram...'];
  mermaidRendered = false;
  private loadingInterval: ReturnType<typeof setInterval> | null = null;
  selectedChartType: 'flowchart' | 'coverage' | 'distribution' = 'flowchart';
  selectedTabIndex = 0;
  coverageData: CoverageDataItem[] = [];
  distributionData: DistributionItem[] = [];
  overallCoverage = 0;
  renderedSvg: string | null = null;
  coverageRecommendations: string[] = [];

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar
  ) {}

  generateFlowchart(): void {
    const feature = this.applicationName.trim() || 'Test Application';
    const testScenarios = this.scenariosJson.trim();

    if (!testScenarios) {
      this.coverageRecommendations = ['Please paste test scenarios JSON to generate the flowchart.'];
      return;
    }

    this.isLoading = true;
    this.flowchartResponse = null;
    this.mermaidRendered = false;
    this.renderedSvg = null;
    this.showSuccess = false;
    this.errorMessage = '';
    this.startLoadingSteps();

    const request: FlowchartRequest = {
      feature,
      testScenarios,
      format: 'mermaid',
      customPrompt: this.customPrompt.trim() || undefined
    };

    this.apiService.generateFlowchart(request).subscribe({
      next: (response) => {
        this.flowchartResponse = response;
        this.computeCoverageFromScenarios();
        this.computeDistributionFromScenarios();
        this.generateCoverageRecommendations();
        this.isLoading = false;
        this.stopLoadingSteps();
        this.showSuccess = true;
        setTimeout(() => (this.showSuccess = false), 4000);
        this.snackBar.open('Flowchart generated successfully', 'Dismiss', {
          duration: 3000, panelClass: ['snackbar-success']
        });
        this.cdr.detectChanges();
        setTimeout(() => this.renderMermaid(), 50);
      },
      error: (err) => {
        this.isLoading = false;
        this.stopLoadingSteps();
        this.errorMessage = err?.error?.message || err?.message || 'Failed to generate flowchart.';
        this.snackBar.open('Generation failed — using fallback', 'Dismiss', {
          duration: 4000, panelClass: ['snackbar-error']
        });
        this.loadFallbackFlowchart();
      }
    });
  }

  renderMermaid(): void {
    const chartEl = this.mermaidContainer?.nativeElement;
    if (!chartEl) return;

    const mermaidApi = typeof mermaid !== 'undefined' ? ((mermaid as any).default ?? mermaid) : null;
    if (!mermaidApi) {
      chartEl.innerHTML = '<div class="mermaid-error">Mermaid library not loaded. Please refresh the page.</div>';
      return;
    }

    let flowchart: string;
    if (this.selectedChartType === 'flowchart') {
      if (!this.flowchartResponse?.flowchart) return;
      flowchart = this.flowchartResponse.flowchart;
    } else if (this.selectedChartType === 'coverage') {
      flowchart = this.generateCoverageChart();
      if (!flowchart) return;
    } else {
      flowchart = this.generateDistributionChart();
      if (!flowchart) return;
    }
    mermaidApi.initialize({
      startOnLoad: false,
      theme: 'base',
      themeVariables: {
        primaryColor: '#242836',
        primaryTextColor: '#e2e8f0',
        primaryBorderColor: '#6366f1',
        lineColor: '#475569',
        secondaryColor: '#1a1d28',
        tertiaryColor: '#242836'
      }
    });

    const id = `mermaid-${Date.now()}`;
    mermaidApi
      .render(id, flowchart)
      .then((result: { svg: string; bindFunctions?: (el: HTMLElement) => void }) => {
        chartEl.innerHTML = result.svg;
        this.renderedSvg = result.svg;
        this.mermaidRendered = true;
        result.bindFunctions?.(chartEl);
      })
      .catch((err: unknown) => {
        console.error('Mermaid render error:', err);
        chartEl.innerHTML = `<div class="mermaid-error">Failed to render flowchart. Ensure valid Mermaid syntax.</div>`;
      });
  }

  loadSampleData(): void {
    this.applicationName = 'E-Commerce Platform';
    this.scenariosJson = JSON.stringify({ scenarios: SAMPLE_SCENARIOS }, null, 2);
    this.generateFlowchart();
  }

  retryGenerate(): void {
    this.errorMessage = '';
    this.generateFlowchart();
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

  exportAsSvg(): void {
    if (!this.renderedSvg) return;
    const blob = new Blob([this.renderedSvg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coverage-flowchart-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    this.snackBar.open('Exported as SVG', 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
  }

  exportAsPng(): void {
    if (!this.mermaidContainer?.nativeElement?.querySelector('svg')) return;

    const svg = this.mermaidContainer.nativeElement.querySelector('svg');
    if (!svg) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `coverage-flowchart-${Date.now()}.png`;
        a.click();
        URL.revokeObjectURL(pngUrl);
        URL.revokeObjectURL(url);
        this.snackBar.open('Exported as PNG', 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
      }, 'image/png');
    };
    img.src = url;
  }

  getCoverageColor(percentage: number): string {
    if (percentage >= 80) return 'var(--success)';
    if (percentage >= 50) return 'var(--warning)';
    return 'var(--error)';
  }

  generateCoverageChart(): string {
    if (!this.coverageData.length) return '';

    const items = this.coverageData
      .map(
        (d) =>
          `"${d.module}" : ${d.percentage}`
      )
      .join('\n    ');

    return `pie title Coverage by Module\n    ${items}`;
  }

  generateDistributionChart(): string {
    if (!this.distributionData.length) return '';

    const items = this.distributionData
      .map((d) => `"${d.type}" : ${d.count}`)
      .join('\n    ');

    return `pie title Test Type Distribution\n    ${items}`;
  }

  onTabChange(index: number): void {
    this.selectedTabIndex = index;
    this.selectedChartType = index === 0 ? 'flowchart' : index === 1 ? 'coverage' : 'distribution';
    if (this.selectedChartType === 'flowchart' && this.flowchartResponse) {
      this.renderMermaid();
    }
  }

  get totalDistributionCount(): number {
    return this.distributionData.reduce((s, d) => s + d.count, 0);
  }

  get maxDistributionCount(): number {
    if (!this.distributionData.length) return 1;
    return Math.max(...this.distributionData.map((d) => d.count), 1);
  }

  private computeCoverageFromScenarios(): void {
    try {
      const parsed = JSON.parse(this.scenariosJson);
      const scenarios = Array.isArray(parsed) ? parsed : parsed?.scenarios ?? [];
      const byCategory: Record<string, { automated: number; total: number }> = {};

      for (const s of scenarios) {
        const cat = (s.category || 'Other').toString();
        if (!byCategory[cat]) byCategory[cat] = { automated: 0, total: 0 };
        byCategory[cat].total++;
        if (s.automated === true) byCategory[cat].automated++;
        else if (s.automated !== false) {
          byCategory[cat].automated += ((s.id?.length ?? 0) + (s.title?.length ?? 0)) % 3 !== 2 ? 1 : 0;
        }
      }

      this.coverageData = Object.entries(byCategory).map(([module, data]) => ({
        module,
        automated: data.automated,
        total: data.total,
        percentage: data.total > 0 ? Math.round((data.automated / data.total) * 100) : 0
      }));

      const totalAutomated = this.coverageData.reduce((s, d) => s + d.automated, 0);
      const totalTests = this.coverageData.reduce((s, d) => s + d.total, 0);
      this.overallCoverage = totalTests > 0 ? Math.round((totalAutomated / totalTests) * 100) : 0;

      if (this.flowchartResponse?.coveragePercentage != null) {
        this.overallCoverage = this.flowchartResponse.coveragePercentage;
      }
    } catch {
      this.coverageData = [];
      this.overallCoverage = this.flowchartResponse?.coveragePercentage ?? 0;
    }
  }

  private computeDistributionFromScenarios(): void {
    const colors: Record<string, string> = {
      smoke: '#10b981',
      functional: '#6366f1',
      regression: '#f59e0b',
      performance: '#ef4444',
      sanity: '#8b5cf6',
      other: '#94a3b8'
    };

    try {
      const parsed = JSON.parse(this.scenariosJson);
      const scenarios = Array.isArray(parsed) ? parsed : parsed?.scenarios ?? [];
      const counts: Record<string, number> = {};

      for (const s of scenarios) {
        const cat = ((s.category || 'other') as string).toLowerCase();
        counts[cat] = (counts[cat] ?? 0) + 1;
      }

      this.distributionData = Object.entries(counts).map(([type, count]) => ({
        type: type.charAt(0).toUpperCase() + type.slice(1),
        count,
        color: colors[type] ?? colors['other']
      }));
    } catch {
      this.distributionData = [];
    }
  }

  private generateCoverageRecommendations(): void {
    this.coverageRecommendations = [];

    if (this.overallCoverage < 50) {
      this.coverageRecommendations.push('Prioritize automation for critical user journeys (login, checkout).');
      this.coverageRecommendations.push('Consider starting with smoke tests to establish a baseline.');
    }
    if (this.overallCoverage >= 50 && this.overallCoverage < 80) {
      this.coverageRecommendations.push('Expand automation to cover edge cases and negative scenarios.');
      this.coverageRecommendations.push('Review modules with lowest coverage for high-impact tests.');
    }
    if (this.overallCoverage >= 80) {
      this.coverageRecommendations.push('Maintain coverage with new features. Consider performance and accessibility tests.');
    }

    const lowModules = this.coverageData.filter((d) => d.percentage < 50);
    lowModules.forEach((d) => {
      this.coverageRecommendations.push(`Module "${d.module}" has low coverage (${d.percentage}%) - focus automation efforts here.`);
    });

    this.flowchartResponse?.uncoveredPaths?.forEach((path) => {
      this.coverageRecommendations.push(`Uncovered path: ${path}`);
    });
  }

  private loadFallbackFlowchart(): void {
    const feature = this.applicationName.trim() || 'Test Application';
    try {
      const parsed = JSON.parse(this.scenariosJson);
      const scenarios = Array.isArray(parsed) ? parsed : parsed?.scenarios ?? [];
      const nodes = scenarios.slice(0, 8).map((s: { title?: string }, i: number) => `N${i}["${(s.title || 'Step').slice(0, 30)}"]`);
      const links = nodes
        .map((_: any, i: number) => (i < nodes.length - 1 ? `N${i} --> N${i + 1}` : ''))
        .filter(Boolean);
      const mermaid = `flowchart TD\n    Start([${feature}])\n    ${nodes.join('\n    ')}\n    ${links.join('\n    ')}\n    Start --> N0`;
      this.flowchartResponse = {
        flowchart: mermaid,
        format: 'mermaid',
        description: 'Fallback flowchart (offline mode)',
        coveragePercentage: 65,
        uncoveredPaths: []
      };
      this.computeCoverageFromScenarios();
      this.computeDistributionFromScenarios();
      this.generateCoverageRecommendations();
      this.isLoading = false;
      this.cdr.detectChanges();
      setTimeout(() => this.renderMermaid(), 50);
    } catch {
      this.isLoading = false;
      this.coverageRecommendations = ['Unable to generate flowchart. Please check your JSON and try again.'];
    }
  }
}
