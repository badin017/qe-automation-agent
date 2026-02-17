import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ThemeService } from '../../services/theme.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  readonly version = '1.0.0';

  readonly navItems: NavItem[] = [
    {
      label: 'Dashboard',
      route: '/dashboard',
      icon: 'dashboard',
      description: 'Overview & analytics'
    },
    {
      label: 'Test Generator',
      route: '/test-generator',
      icon: 'science',
      description: 'AI-powered test creation'
    },
    {
      label: 'Test Categorization',
      route: '/test-categorization',
      icon: 'category',
      description: 'Organize test cases'
    },
    {
      label: 'Automation Generator',
      route: '/automation-generator',
      icon: 'code',
      description: 'Generate test code'
    },
    {
      label: 'Script Generator',
      route: '/script-generator',
      icon: 'terminal',
      description: 'Page interaction scripts'
    },
    {
      label: 'Coverage Flowchart',
      route: '/coverage-flowchart',
      icon: 'account_tree',
      description: 'Visual test coverage'
    }
  ];

  readonly bottomNavItems: NavItem[] = [
    {
      label: 'Settings',
      route: '/settings',
      icon: 'settings',
      description: 'Configuration'
    }
  ];

  constructor(public themeService: ThemeService) {}

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
