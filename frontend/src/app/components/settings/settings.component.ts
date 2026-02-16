import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';

import { ApiService } from '../../services/api.service';
import { ThemeService } from '../../services/theme.service';
import { environment } from '../../../environments/environment';

const STORAGE_KEY = 'qe-ai-tool-settings';

@Component({
  selector: 'app-settings',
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
    MatSlideToggleModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent implements OnInit {
  apiKey = '';
  apiUrl = 'http://localhost:8080/api';
  selectedModel = 'claude-sonnet-4-20250514';
  models: string[] = ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-haiku-35-20241022'];
  isDarkTheme = true;
  defaultFramework = 'robotframework';
  showApiKey = false;
  isSaving = false;
  connectionStatus: 'connected' | 'disconnected' | 'checking' = 'disconnected';

  readonly appName = 'QE AI Tool';
  readonly appVersion = '1.0.0';
  readonly appDescription = 'Intelligent Test Engineering Platform — powered by Claude for AI-driven test generation, categorization, and automation.';
  readonly supportedFrameworks = ['Robot Framework', 'Jest', 'Cucumber', 'Newman'];

  constructor(
    private apiService: ApiService,
    private themeService: ThemeService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadSettings();
    this.isDarkTheme = this.themeService.getTheme() === 'dark';
    this.testConnection();
  }

  saveSettings(): void {
    this.isSaving = true;
    const settings = {
      apiKey: this.apiKey,
      apiUrl: this.apiUrl,
      selectedModel: this.selectedModel,
      isDarkTheme: this.isDarkTheme,
      defaultFramework: this.defaultFramework
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      this.themeService.setTheme(this.isDarkTheme ? 'dark' : 'light');
      setTimeout(() => {
        this.isSaving = false;
        this.snackBar.open('Settings saved successfully', 'Dismiss', {
          duration: 3000,
          panelClass: ['snackbar-success']
        });
      }, 600);
    } catch {
      this.isSaving = false;
      this.snackBar.open('Failed to save settings', 'Dismiss', {
        duration: 3000,
        panelClass: ['snackbar-error']
      });
    }
  }

  testConnection(): void {
    this.connectionStatus = 'checking';
    this.apiService.healthCheck().subscribe({
      next: () => (this.connectionStatus = 'connected'),
      error: () => (this.connectionStatus = 'disconnected')
    });
  }

  toggleTheme(): void {
    this.themeService.setTheme(this.isDarkTheme ? 'dark' : 'light');
  }

  toggleApiKeyVisibility(): void {
    this.showApiKey = !this.showApiKey;
  }

  resetDefaults(): void {
    this.apiKey = '';
    this.apiUrl = environment.apiUrl;
    this.selectedModel = 'claude-sonnet-4-20250514';
    this.isDarkTheme = true;
    this.defaultFramework = 'robotframework';
    this.themeService.setTheme('dark');
    this.saveSettings();
    this.testConnection();
  }

  private loadSettings(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const settings = JSON.parse(stored);
        this.apiKey = settings.apiKey ?? '';
        this.apiUrl = settings.apiUrl ?? environment.apiUrl;
        this.selectedModel = settings.selectedModel ?? 'claude-sonnet-4-20250514';
        this.isDarkTheme = settings.isDarkTheme ?? true;
        this.defaultFramework = settings.defaultFramework ?? 'robotframework';
      } else {
        this.apiUrl = environment.apiUrl;
      }
    } catch {
      this.apiUrl = environment.apiUrl;
    }
  }
}
