import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatTableModule } from '@angular/material/table';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import {
  ElementInfo,
  ScriptGenerationRequest,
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

const ELEMENT_TYPES = [
  'button', 'input', 'link', 'dropdown', 'checkbox', 'radio',
  'textarea', 'table', 'modal', 'tab', 'menu', 'image', 'text',
  'heading', 'form', 'list', 'nav'
] as const;

function createEmptyElement(): ElementInfo {
  return {
    selector: '',
    type: 'input',
    name: '',
    xpath: '',
    cssSelector: '',
    id: '',
    description: ''
  };
}

@Component({
  selector: 'app-script-generator',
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
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule,
    MatTableModule,
    MatExpansionModule,
    MatSnackBarModule
  ],
  templateUrl: './script-generator.component.html',
  styleUrls: ['./script-generator.component.scss']
})
export class ScriptGeneratorComponent {
  pageUrl = '';
  pageDescription = '';
  customPrompt = '';
  postmanInputType: 'endpoint' | 'swagger' = 'endpoint';
  postmanEndpointUrl = '';
  postmanHttpMethod = 'GET';
  postmanHeaders = '';
  postmanAuthType: 'none' | 'bearer' | 'basic' | 'apikey' = 'none';
  postmanAuthValue = '';
  postmanRequestBody = '';
  postmanSwaggerJson = '';
  postmanBaseUrl = '';
  postmanAdditionalInstructions = '';
  swaggerFileName = '';
  selectedFramework = 'robotframework';
  elements: ElementInfo[] = [];
  generatedScript: AutomationResponse | null = null;
  isLoading = false;
  showSuccess = false;
  errorMessage = '';
  loadingStep = 0;
  readonly loadingSteps = ['Analyzing page elements...', 'Building locator strategies...', 'Generating test script...', 'Formatting output...'];
  showElementForm = false;
  private loadingInterval: ReturnType<typeof setInterval> | null = null;
  newElement: ElementInfo = createEmptyElement();
  editingIndex: number | null = null;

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

  elementTypes = ELEMENT_TYPES;
  httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

  displayedColumns = ['name', 'type', 'xpath', 'cssSelector', 'id', 'actions'];

  constructor(
    private apiService: ApiService,
    private snackBar: MatSnackBar
  ) {}

  addElement(): void {
    const el = this.normalizeElement(this.newElement);
    if (!el.name?.trim() || !el.type) return;

    if (this.editingIndex !== null) {
      this.elements[this.editingIndex] = { ...el };
      this.editingIndex = null;
    } else {
      this.elements.push({ ...el });
    }

    this.resetElementForm();
    this.showElementForm = false;
  }

  removeElement(index: number): void {
    this.elements.splice(index, 1);
    if (this.editingIndex === index) {
      this.editingIndex = null;
      this.resetElementForm();
      this.showElementForm = false;
    } else if (this.editingIndex !== null && this.editingIndex > index) {
      this.editingIndex--;
    }
  }

  startEdit(index: number): void {
    this.editingIndex = index;
    this.newElement = { ...this.elements[index] };
    this.showElementForm = true;
  }

  cancelEdit(): void {
    this.editingIndex = null;
    this.resetElementForm();
    this.showElementForm = false;
  }

  private normalizeElement(el: ElementInfo): ElementInfo {
    const selector = el.xpath || el.cssSelector || (el.id ? `#${el.id}` : '') || el.selector || '';
    return {
      ...el,
      selector: selector || el.name || '',
      name: el.name?.trim() || '',
      type: el.type || 'input',
      xpath: el.xpath?.trim() || undefined,
      cssSelector: el.cssSelector?.trim() || undefined,
      id: el.id?.trim() || undefined,
      description: el.description?.trim() || undefined,
      label: el.description?.trim() || el.label
    };
  }

  resetElementForm(): void {
    this.newElement = createEmptyElement();
  }

  generateScript(): void {
    if (this.isPostmanFramework()) {
      this.generatePostmanScript();
      return;
    }

    if (!this.pageUrl?.trim()) return;

    this.isLoading = true;
    this.generatedScript = null;
    this.showSuccess = false;
    this.errorMessage = '';
    this.startLoadingSteps();

    const framework = this.frameworks.find(f => f.name === this.selectedFramework);
    const language = framework?.language ?? 'robot';

    const request: ScriptGenerationRequest = {
      pageUrl: this.pageUrl.trim(),
      action: 'generate',
      framework: this.selectedFramework,
      language,
      elements: this.elements.length ? this.elements.map(e => this.normalizeElement(e)) : undefined,
      pageDescription: this.pageDescription?.trim() || undefined,
      additionalInstructions: this.pageDescription?.trim() || undefined,
      customPrompt: this.customPrompt?.trim() || undefined
    };

    this.apiService.generateScript(request).subscribe({
      next: (response) => {
        this.generatedScript = response;
        this.isLoading = false;
        this.stopLoadingSteps();
        this.showSuccess = true;
        setTimeout(() => (this.showSuccess = false), 4000);
        this.snackBar.open('Script generated successfully', 'Dismiss', {
          duration: 3000, panelClass: ['snackbar-success']
        });
      },
      error: (err) => {
        this.isLoading = false;
        this.stopLoadingSteps();
        this.errorMessage = err?.error?.message || err?.message || 'Failed to generate script. Please try again.';
        this.snackBar.open('Generation failed — see error details below', 'Dismiss', {
          duration: 4000, panelClass: ['snackbar-error']
        });
      }
    });
  }

  isPostmanFramework(): boolean {
    return this.selectedFramework === 'newman';
  }

  canGenerateRequest(): boolean {
    if (this.isPostmanFramework()) {
      return this.postmanInputType === 'endpoint'
        ? !!this.postmanEndpointUrl.trim()
        : !!this.postmanSwaggerJson.trim();
    }
    return !!this.pageUrl.trim();
  }

  onSwaggerFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    this.swaggerFileName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      this.postmanSwaggerJson = reader.result as string;
      this.snackBar.open(`Loaded ${file.name}`, 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
    };
    reader.onerror = () => {
      this.snackBar.open('Failed to read file', 'Dismiss', { duration: 2000, panelClass: ['snackbar-error'] });
    };
    reader.readAsText(file);
  }

  private generatePostmanScript(): void {
    if (!this.canGenerateRequest()) return;

    this.isLoading = true;
    this.generatedScript = null;
    this.showSuccess = false;
    this.errorMessage = '';
    this.startLoadingSteps();

    const request: PostmanGenerationRequest = {
      inputType: this.postmanInputType,
      endpointUrl: this.postmanEndpointUrl.trim() || undefined,
      httpMethod: this.postmanHttpMethod || undefined,
      requestBodyExample: this.postmanRequestBody.trim() || undefined,
      headersJson: this.postmanHeaders.trim() || undefined,
      authType: this.postmanAuthType,
      authValue: this.postmanAuthValue.trim() || undefined,
      swaggerJson: this.postmanSwaggerJson.trim() || undefined,
      baseUrl: this.postmanBaseUrl.trim() || undefined,
      additionalInstructions:
        [this.postmanAdditionalInstructions.trim(), this.customPrompt.trim()].filter(Boolean).join('\n') || undefined
    };

    this.apiService.generatePostmanCollection(request).subscribe({
      next: (response) => {
        this.generatedScript = response;
        this.isLoading = false;
        this.stopLoadingSteps();
        this.showSuccess = true;
        setTimeout(() => (this.showSuccess = false), 4000);
        this.snackBar.open('Script generated successfully', 'Dismiss', {
          duration: 3000, panelClass: ['snackbar-success']
        });
      },
      error: (err) => {
        this.isLoading = false;
        this.stopLoadingSteps();
        this.errorMessage = err?.error?.message || err?.message || 'Failed to generate script. Please try again.';
        this.snackBar.open('Generation failed — see error details below', 'Dismiss', {
          duration: 4000, panelClass: ['snackbar-error']
        });
      }
    });
  }

  autoDetectLocators(): void {
    this.elements.forEach(el => {
      el.xpath = this.getXPathSuggestion(el);
      el.cssSelector = this.getCssSuggestion(el);
      el.selector = el.cssSelector || el.xpath || el.selector;
    });
  }

  retryGenerate(): void {
    this.errorMessage = '';
    this.generateScript();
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

  copyScript(): void {
    if (!this.generatedScript?.code) return;
    navigator.clipboard.writeText(this.generatedScript.code).then(() => {
      this.snackBar.open('Script copied to clipboard', 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
    }).catch(() => {
      this.snackBar.open('Failed to copy', 'Dismiss', { duration: 2000, panelClass: ['snackbar-error'] });
    });
  }

  downloadScript(): void {
    if (!this.generatedScript?.code) return;

    const extension = this.getFileExtension();
    const fileName = this.generatedScript.fileName ?? `script-${Date.now()}${extension}`;
    const fullName = fileName.includes('.') ? fileName : `${fileName}${extension}`;

    const mimeTypes: Record<string, string> = {
      '.robot': 'text/plain',
      '.js': 'text/javascript',
      '.ts': 'text/typescript',
      '.feature': 'text/plain',
      '.json': 'application/json'
    };
    const mimeType = mimeTypes[extension] ?? 'text/plain';

    const blob = new Blob([this.generatedScript.code], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fullName;
    a.click();
    URL.revokeObjectURL(url);
    this.snackBar.open(`Downloaded ${fullName}`, 'Dismiss', { duration: 2000, panelClass: ['snackbar-success'] });
  }

  loadSamplePage(): void {
    this.pageUrl = 'https://example.com/login';
    this.pageDescription = 'Login page with username, password, and submit button.';
    this.elements = [
      {
        selector: '#username',
        type: 'input',
        name: 'username',
        xpath: '//input[@id="username"]',
        cssSelector: '#username',
        id: 'username',
        placeholder: 'Enter username',
        description: 'Username input field'
      },
      {
        selector: '#password',
        type: 'input',
        name: 'password',
        xpath: '//input[@id="password"]',
        cssSelector: '#password',
        id: 'password',
        placeholder: 'Enter password',
        description: 'Password input field'
      },
      {
        selector: 'button[type="submit"]',
        type: 'button',
        name: 'submit',
        xpath: '//button[@type="submit"]',
        cssSelector: 'button[type="submit"]',
        description: 'Submit login button'
      }
    ];
    this.generatedScript = null;
  }

  clearAll(): void {
    this.pageUrl = '';
    this.pageDescription = '';
    this.elements = [];
    this.generatedScript = null;
    this.resetElementForm();
    this.showElementForm = false;
    this.editingIndex = null;
  }

  getXPathSuggestion(element: ElementInfo): string {
    const name = (element.name || '').toLowerCase().replace(/\s+/g, '_');
    const type = element.type || 'input';
    const id = element.id;

    if (id) {
      const tag = this.getTagForType(type);
      return `//${tag}[@id="${id}"]`;
    }

    const suggestions: Record<string, string> = {
      input: `//input[@name="${name}" or @placeholder="${name}"]`,
      button: `//button[contains(text(),"${name.replace(/_/g, ' ')}") or @type="submit"]`,
      link: `//a[contains(text(),"${name.replace(/_/g, ' ')}") or @href]`,
      dropdown: `//select[@name="${name}"]`,
      checkbox: `//input[@type="checkbox" and (@name="${name}" or @id="${name}")]`,
      radio: `//input[@type="radio" and @name="${name}"]`,
      textarea: `//textarea[@name="${name}"]`,
      text: `//*[contains(text(),"${name.replace(/_/g, ' ')}")]`,
      heading: `//h1[contains(text(),"${name.replace(/_/g, ' ')}")] | //h2[contains(text(),"${name.replace(/_/g, ' ')}")]`,
      form: `//form[@id="${name}" or @name="${name}"]`,
      image: `//img[@alt="${name}" or @src[contains(.,"${name}")]]`,
      nav: `//nav[@aria-label="${name}"] | //nav[@id="${name}"]`,
      modal: `//*[contains(@class,"modal") and contains(.,"${name.replace(/_/g, ' ')}")]`,
      tab: `//*[contains(@role,"tab") and contains(text(),"${name.replace(/_/g, ' ')}")]`,
      menu: `//*[contains(@role,"menu")]//*[contains(text(),"${name.replace(/_/g, ' ')}")]`,
      table: `//table[@id="${name}" or @class[contains(.,"${name}")]]`,
      list: `//ul[@id="${name}"] | //ol[@id="${name}"]`
    };

    return suggestions[type] || `//*[@id="${name}" or @name="${name}"]`;
  }

  getCssSuggestion(element: ElementInfo): string {
    const name = (element.name || '').toLowerCase().replace(/\s+/g, '-');
    const type = element.type || 'input';
    const id = element.id;

    if (id) {
      return `#${id}`;
    }

    const suggestions: Record<string, string> = {
      input: `input[name="${name}"], input#${name}`,
      button: `button[type="submit"], .btn-${name}, #${name}`,
      link: `a[href*="${name}"], a.${name}`,
      dropdown: `select[name="${name}"]`,
      checkbox: `input[type="checkbox"][name="${name}"]`,
      radio: `input[type="radio"][name="${name}"]`,
      textarea: `textarea[name="${name}"]`,
      text: `.text-${name}, [data-testid="${name}"]`,
      heading: `h1.${name}, h2.${name}`,
      form: `form#${name}, form.${name}`,
      image: `img[alt="${name}"]`,
      nav: `nav#${name}, nav.${name}`,
      modal: `.modal.${name}, [role="dialog"]`,
      tab: `[role="tab"][data-tab="${name}"]`,
      menu: `[role="menu"] .${name}`,
      table: `table#${name}, table.${name}`,
      list: `ul#${name}, ol#${name}`
    };

    return suggestions[type] || `#${name}, .${name}`;
  }

  private getTagForType(type: string): string {
    const tagMap: Record<string, string> = {
      input: 'input',
      button: 'button',
      link: 'a',
      dropdown: 'select',
      checkbox: 'input',
      radio: 'input',
      textarea: 'textarea',
      text: 'span',
      heading: 'h1',
      form: 'form',
      image: 'img',
      nav: 'nav',
      table: 'table',
      list: 'ul'
    };
    return tagMap[type] || 'div';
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

  getCodeLines(): string[] {
    if (!this.generatedScript?.code) return [];
    return this.generatedScript.code.split('\n');
  }

  getInstallCommands(): string {
    if (!this.generatedScript?.dependencies?.length) return '';
    const deps = this.generatedScript.dependencies;
    if (this.selectedFramework === 'robotframework') {
      return `pip install ${deps.join(' ')}`;
    }
    return `npm install ${deps.join(' ')}`;
  }

  applyXPathSuggestion(): void {
    this.newElement.xpath = this.getXPathSuggestion(this.newElement);
  }

  applyCssSuggestion(): void {
    this.newElement.cssSelector = this.getCssSuggestion(this.newElement);
  }
}
