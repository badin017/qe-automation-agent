import { Component, Input, OnInit, OnChanges, SimpleChanges, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatChipsModule } from '@angular/material/chips';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSortModule, MatSort } from '@angular/material/sort';

import { TestScenario } from '../../models/test-scenario.model';

export const CATEGORIES = ['smoke', 'functional', 'regression', 'performance', 'sanity'] as const;
export type CategoryKey = typeof CATEGORIES[number];

export interface CategorizationStats {
  total: number;
  byCategory: Record<CategoryKey, number>;
  byCategoryPercent: Record<CategoryKey, number>;
  byPriority: Record<string, number>;
  coverageGaps: string[];
}

@Component({
  selector: 'app-test-categorization',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatChipsModule,
    MatTableModule,
    MatSelectModule,
    MatMenuModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatBadgeModule,
    MatSortModule
  ],
  templateUrl: './test-categorization.component.html',
  styleUrls: ['./test-categorization.component.scss']
})
export class TestCategorizationComponent implements OnInit, OnChanges, AfterViewInit {
  /** Input scenarios from test-generator or parent component */
  @Input() scenarios: TestScenario[] = [];

  /** Raw JSON string for pasting test scenarios */
  inputJson = '';

  /** Categorized tests: category -> scenarios */
  categorizedTests: Map<CategoryKey, TestScenario[]> = new Map([
    ['smoke', []],
    ['functional', []],
    ['regression', []],
    ['performance', []],
    ['sanity', []]
  ]);

  selectedView: 'board' | 'table' | 'stats' = 'board';

  stats: CategorizationStats = {
    total: 0,
    byCategory: { smoke: 0, functional: 0, regression: 0, performance: 0, sanity: 0 },
    byCategoryPercent: { smoke: 0, functional: 0, regression: 0, performance: 0, sanity: 0 },
    byPriority: { high: 0, medium: 0, low: 0 },
    coverageGaps: []
  };

  tableDataSource = new MatTableDataSource<TestScenario>([]);
  displayedColumns = ['id', 'title', 'category', 'priority', 'stepsCount', 'tags'];

  readonly categoryKeys: CategoryKey[] = [...CATEGORIES];

  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    if (this.scenarios.length > 0) {
      this.categorizeScenarios();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['scenarios'] && this.scenarios?.length > 0) {
      this.categorizeScenarios();
    }
  }

  ngAfterViewInit(): void {
    this.connectTableSort();
  }

  selectView(view: 'board' | 'table' | 'stats'): void {
    this.selectedView = view;
    if (view === 'table') {
      setTimeout(() => this.connectTableSort(), 150);
    }
  }

  private connectTableSort(): void {
    if (this.sort) {
      this.tableDataSource.sort = this.sort;
    }
  }

  parseInputJson(): void {
    try {
      const parsed = JSON.parse(this.inputJson);
      let items: TestScenario[];
      if (Array.isArray(parsed)) {
        items = parsed;
      } else if (parsed.scenarios && Array.isArray(parsed.scenarios)) {
        items = parsed.scenarios;
      } else if (parsed.categorizedTests && typeof parsed.categorizedTests === 'object') {
        items = (Object.values(parsed.categorizedTests) as TestScenario[][]).flat();
      } else {
        items = [parsed as TestScenario];
      }
      this.scenarios = items.map((s: Partial<TestScenario>, i: number): TestScenario => ({
        id: s.id ?? `TC-${Date.now()}-${i}`,
        title: s.title ?? 'Untitled',
        description: s.description ?? '',
        category: this.normalizeCategory(s.category),
        priority: (s.priority ?? 'medium').toLowerCase(),
        steps: Array.isArray(s.steps) ? s.steps : [],
        expectedResult: s.expectedResult ?? '',
        tags: s.tags ?? []
      }));
      this.categorizeScenarios();
    } catch (e) {
      console.error('Failed to parse JSON:', e);
      alert('Invalid JSON. Please check the format.');
    }
  }

  categorizeScenarios(): void {
    this.categorizedTests = new Map([
      ['smoke', []],
      ['functional', []],
      ['regression', []],
      ['performance', []],
      ['sanity', []]
    ]);

    for (const scenario of this.scenarios) {
      const cat = this.autoCategorize(scenario);
      const list = this.categorizedTests.get(cat) ?? [];
      list.push(scenario);
      this.categorizedTests.set(cat, list);
    }

    this.stats = this.getStats();
    this.tableDataSource.data = [...this.scenarios];
  }

  moveScenario(scenario: TestScenario, fromCategory: CategoryKey, toCategory: CategoryKey): void {
    const fromList = this.categorizedTests.get(fromCategory) ?? [];
    const idx = fromList.findIndex(s => s.id === scenario.id);
    if (idx >= 0) {
      fromList.splice(idx, 1);
      this.categorizedTests.set(fromCategory, [...fromList]);
    }

    scenario.category = toCategory;
    const toList = this.categorizedTests.get(toCategory) ?? [];
    toList.push(scenario);
    this.categorizedTests.set(toCategory, [...toList]);

    this.stats = this.getStats();
    this.tableDataSource.data = [...this.scenarios];
  }

  getStats(): CategorizationStats {
    const total = this.scenarios.length;
    const byCategory: Record<CategoryKey, number> = {
      smoke: 0,
      functional: 0,
      regression: 0,
      performance: 0,
      sanity: 0
    };

    for (const scenario of this.scenarios) {
      const cat = this.normalizeCategory(scenario.category) as CategoryKey;
      if (CATEGORIES.includes(cat)) {
        byCategory[cat]++;
      }
    }

    const byCategoryPercent: Record<CategoryKey, number> = {} as any;
    for (const k of CATEGORIES) {
      byCategoryPercent[k] = total > 0 ? Math.round((byCategory[k] / total) * 100) : 0;
    }

    const byPriority: Record<string, number> = { high: 0, medium: 0, low: 0 };
    for (const s of this.scenarios) {
      const p = (s.priority ?? 'medium').toLowerCase();
      byPriority[p] = (byPriority[p] ?? 0) + 1;
    }

    const coverageGaps: string[] = [];
    for (const cat of CATEGORIES) {
      if (byCategory[cat] === 0) {
        coverageGaps.push(cat);
      }
    }

    return {
      total,
      byCategory,
      byCategoryPercent,
      byPriority,
      coverageGaps
    };
  }

  exportCategorized(): string {
    const obj: Record<string, TestScenario[]> = {};
    for (const cat of CATEGORIES) {
      obj[cat] = this.categorizedTests.get(cat) ?? [];
    }
    return JSON.stringify({ categorizedTests: obj, total: this.stats.total }, null, 2);
  }

  getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      smoke: '#10b981',
      functional: '#6366f1',
      regression: '#f59e0b',
      performance: '#ef4444',
      sanity: '#8b5cf6'
    };
    return colors[category?.toLowerCase()] ?? '#64748b';
  }

  getCategoryIcon(category: string): string {
    const icons: Record<string, string> = {
      smoke: 'local_fire_department',
      functional: 'functions',
      regression: 'replay',
      performance: 'speed',
      sanity: 'psychology'
    };
    return icons[category?.toLowerCase()] ?? 'label';
  }

  loadSampleData(): void {
    this.scenarios = [
      {
        id: 'TC-001',
        title: 'User Login',
        description: 'Verify user can login with valid credentials',
        category: 'smoke',
        priority: 'high',
        steps: ['Open app', 'Enter credentials', 'Click login'],
        expectedResult: 'User is logged in',
        tags: ['auth', 'critical']
      },
      {
        id: 'TC-002',
        title: 'Add to Cart',
        description: 'Verify product can be added to cart',
        category: 'functional',
        priority: 'high',
        steps: ['Browse products', 'Select item', 'Add to cart'],
        expectedResult: 'Item appears in cart',
        tags: ['ecommerce', 'cart']
      },
      {
        id: 'TC-003',
        title: 'Checkout Flow',
        description: 'Complete purchase from cart to confirmation',
        category: 'regression',
        priority: 'medium',
        steps: ['View cart', 'Proceed to checkout', 'Enter payment', 'Confirm'],
        expectedResult: 'Order confirmation displayed',
        tags: ['checkout', 'payment']
      },
      {
        id: 'TC-004',
        title: 'Page Load Time',
        description: 'Measure home page load under load',
        category: 'performance',
        priority: 'medium',
        steps: ['Navigate to home', 'Measure response time'],
        expectedResult: 'Load time < 2 seconds',
        tags: ['performance', 'load']
      },
      {
        id: 'TC-005',
        title: 'Search Sanity',
        description: 'Quick search functionality check',
        category: 'sanity',
        priority: 'low',
        steps: ['Enter search term', 'Submit'],
        expectedResult: 'Results displayed',
        tags: ['search', 'sanity']
      },
      {
        id: 'TC-006',
        title: 'Password Reset',
        description: 'User can reset forgotten password',
        category: 'functional',
        priority: 'medium',
        steps: ['Click forgot password', 'Enter email', 'Receive link', 'Set new password'],
        expectedResult: 'Password updated',
        tags: ['auth', 'recovery']
      }
    ];
    this.inputJson = '';
    this.categorizeScenarios();
  }

  trackById(_index: number, item: TestScenario): string {
    return item.id;
  }

  trackByCategory(_index: number, item: { category: CategoryKey }): string {
    return item.category;
  }

  getPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
      high: '#ef4444',
      medium: '#f59e0b',
      low: '#22c55e'
    };
    return colors[(priority ?? 'medium').toLowerCase()] ?? '#64748b';
  }

  private normalizeCategory(cat: string | undefined): string {
    if (!cat) return 'functional';
    const c = cat.toLowerCase();
    return CATEGORIES.includes(c as CategoryKey) ? c : 'functional';
  }

  getDonutSegments(): { category: CategoryKey; percent: number; color: string; dashArray: string; dashOffset: number }[] {
    const total = this.stats.total;
    if (total === 0) return [];
    const circumference = 2 * Math.PI * 40; // r=40 in viewBox
    let offset = 0;
    return this.categoryKeys.map(cat => {
      const pct = this.stats.byCategoryPercent[cat];
      const dashArray = (pct * circumference / 100) + ' ' + circumference;
      const dashOffset = -(offset * circumference / 100);
      offset += pct;
      return { category: cat, percent: pct, color: this.getCategoryColor(cat), dashArray, dashOffset };
    });
  }

  exportToClipboard(): void {
    const data = this.exportCategorized();
    navigator.clipboard?.writeText(data).then(
      () => alert('Exported to clipboard!'),
      () => alert('Export: ' + data.slice(0, 200) + '...')
    );
  }

  private autoCategorize(scenario: TestScenario): CategoryKey {
    const cat = this.normalizeCategory(scenario.category);
    if (CATEGORIES.includes(cat as CategoryKey)) {
      return cat as CategoryKey;
    }

    const text = [
      scenario.title,
      scenario.description,
      (scenario.tags ?? []).join(' ')
    ].join(' ').toLowerCase();

    if (text.includes('smoke') || text.includes('login') && text.includes('valid')) return 'smoke';
    if (text.includes('performance') || text.includes('load time') || text.includes('response time')) return 'performance';
    if (text.includes('regression') || text.includes('checkout') || text.includes('flow')) return 'regression';
    if (text.includes('sanity') || text.includes('quick')) return 'sanity';
    return 'functional';
  }
}
