import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./components/dashboard/dashboard.component').then(
        m => m.DashboardComponent
      )
  },
  {
    path: 'test-generator',
    loadComponent: () =>
      import('./components/test-generator/test-generator.component').then(
        m => m.TestGeneratorComponent
      )
  },
  {
    path: 'test-categorization',
    loadComponent: () =>
      import('./components/test-categorization/test-categorization.component').then(
        m => m.TestCategorizationComponent
      )
  },
  {
    path: 'automation-generator',
    loadComponent: () =>
      import('./components/automation-generator/automation-generator.component').then(
        m => m.AutomationGeneratorComponent
      )
  },
  {
    path: 'script-generator',
    loadComponent: () =>
      import('./components/script-generator/script-generator.component').then(
        m => m.ScriptGeneratorComponent
      )
  },
  {
    path: 'coverage-flowchart',
    loadComponent: () =>
      import('./components/coverage-flowchart/coverage-flowchart.component').then(
        m => m.CoverageFlowchartComponent
      )
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./components/settings/settings.component').then(
        m => m.SettingsComponent
      )
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
