import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

export interface StatCard {
  icon: string;
  value: string | number;
  label: string;
  color: 'indigo' | 'emerald' | 'amber' | 'rose';
}

export interface QuickAction {
  title: string;
  description: string;
  route: string;
  icon: string;
}

export interface RecentActivity {
  title: string;
  description: string;
  time: string;
  icon: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent {
  greeting = this.getGreeting();

  readonly stats: StatCard[] = [
    {
      icon: 'science',
      value: '128',
      label: 'Test Scenarios Generated',
      color: 'indigo'
    },
    {
      icon: 'code',
      value: '47',
      label: 'Automation Scripts',
      color: 'emerald'
    },
    {
      icon: 'verified',
      value: '78%',
      label: 'Coverage',
      color: 'amber'
    },
    {
      icon: 'integration_instructions',
      value: '4',
      label: 'Frameworks Supported',
      color: 'rose'
    }
  ];

  readonly quickActions: QuickAction[] = [
    {
      title: 'Generate Test Scenarios',
      description: 'From requirements to comprehensive test cases',
      route: '/test-generator',
      icon: 'science'
    },
    {
      title: 'Categorize Tests',
      description: 'Organize into smoke, functional, regression, performance, sanity',
      route: '/test-categorization',
      icon: 'category'
    },
    {
      title: 'Generate Automation Code',
      description: 'Robot Framework, Jest, Cucumber, Newman',
      route: '/automation-generator',
      icon: 'code'
    },
    {
      title: 'Script Generator',
      description: 'Detailed scripts with XPaths and selectors',
      route: '/script-generator',
      icon: 'terminal'
    },
    {
      title: 'Coverage Flowchart',
      description: 'Visual automation coverage analysis',
      route: '/coverage-flowchart',
      icon: 'account_tree'
    }
  ];

  readonly recentActivity: RecentActivity[] = [
    {
      title: 'Test scenarios generated',
      description: 'E-commerce checkout flow — 12 scenarios',
      time: '2 min ago',
      icon: 'science'
    },
    {
      title: 'Automation script created',
      description: 'Robot Framework — Login test suite',
      time: '15 min ago',
      icon: 'code'
    },
    {
      title: 'Tests categorized',
      description: 'Payment module — smoke & regression',
      time: '1 hour ago',
      icon: 'category'
    },
    {
      title: 'Coverage updated',
      description: 'API coverage now at 78%',
      time: '2 hours ago',
      icon: 'account_tree'
    }
  ];

  readonly gettingStartedSteps = [
    {
      step: 1,
      title: 'Paste your requirements',
      description: 'Add functional requirements or user stories to generate comprehensive test scenarios.'
    },
    {
      step: 2,
      title: 'Categorize & refine',
      description: 'Organize tests into smoke, functional, regression, and performance buckets.'
    },
    {
      step: 3,
      title: 'Generate & automate',
      description: 'Export automation code in Robot Framework, Jest, Cucumber, or Newman.'
    }
  ];

  private getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }
}
