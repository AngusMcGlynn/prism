import type { ClusterData, MockResponse } from '../types';

export const PROJECTS: ClusterData[] = [
  { id: 0, name: 'Morse Micro Website Redesign',   team: 5, budgetPct: 78, daysLeft: 45,  health: 88, revenue: 285000, utilization: 87, cx: -4.2, cz: 2.3,  radius: 2.0 },
  { id: 1, name: 'Accenture Brand Refresh',         team: 7, budgetPct: 62, daysLeft: 90,  health: 92, revenue: 340000, utilization: 91, cx: 2.3,  cz: 4.2,  radius: 2.2 },
  { id: 2, name: 'Crimson Education Campaign',      team: 3, budgetPct: 45, daysLeft: 30,  health: 72, revenue: 125000, utilization: 78, cx: -1.0, cz: -0.5, radius: 1.5 },
  { id: 3, name: 'TechFlow App Build',              team: 8, budgetPct: 85, daysLeft: 120, health: 65, revenue: 310000, utilization: 72, cx: 4.8,  cz: 0.3,  radius: 2.1 },
  { id: 4, name: 'FinServ Platform Migration',      team: 6, budgetPct: 92, daysLeft: 15,  health: 45, revenue: 245000, utilization: 65, cx: -5.0, cz: -3.3, radius: 1.8 },
  { id: 5, name: 'NovaPay Integration',             team: 4, budgetPct: 38, daysLeft: 60,  health: 82, revenue: 165000, utilization: 84, cx: 0.3,  cz: -3.8, radius: 1.6 },
  { id: 6, name: 'Meridian Rebrand',                team: 3, budgetPct: 55, daysLeft: 25,  health: 58, revenue: 110000, utilization: 68, cx: 4.5,  cz: -2.7, radius: 1.5 },
  { id: 7, name: 'CloudSync Dashboard',             team: 5, budgetPct: 70, daysLeft: 80,  health: 90, revenue: 230000, utilization: 89, cx: -1.8, cz: 4.5,  radius: 1.8 },
  { id: 8, name: 'Vertex Analytics Platform',       team: 6, budgetPct: 48, daysLeft: 95,  health: 78, revenue: 275000, utilization: 82, cx: 3.3,  cz: 1.5,  radius: 1.7 },
  { id: 9, name: 'Summit Health Portal',            team: 4, budgetPct: 88, daysLeft: 10,  health: 42, revenue: 155000, utilization: 60, cx: -3.8, cz: -5.0, radius: 1.6 },
];

export const TIMELINE_HEALTH: number[][] = [
  [72, 78, 55, 40, 30, 60, 38, 70, 58, 28],
  [78, 84, 62, 50, 35, 70, 42, 78, 65, 32],
  [84, 88, 68, 58, 40, 76, 50, 85, 72, 38],
  [88, 92, 72, 65, 45, 82, 58, 90, 78, 42],
  [90, 94, 78, 72, 55, 85, 65, 92, 82, 48],
];

export const TIMELINE_LABELS: string[] = ['Sep', 'Oct', 'Nov', 'Jan', 'Feb'];

export const CHAT_PLACEHOLDERS: string[] = [
  'Which projects need attention this week?',
  'Show me the revenue breakdown\u2026',
  'What\u2019s the risk profile across my portfolio?',
  'Compare team utilization trends\u2026',
];

export const MOCK_RESPONSES: MockResponse[] = [
  {
    keywords: ['health', 'attention', 'risk', 'danger', 'critical', 'alert', 'worry', 'concern'],
    text: "I\u2019ve flagged 2 projects needing immediate attention: **FinServ Platform Migration** (health: 45, only 15 days left) and **Summit Health Portal** (health: 42, 10 days remaining). Both are burning through budget rapidly.",
    highlights: [4, 9],
  },
  {
    keywords: ['budget', 'spend', 'burn', 'cost', 'expensive'],
    text: "Three projects are running hot on budget: **FinServ Migration** at 92%, **Summit Health** at 88%, and **TechFlow** at 85%. I\u2019d recommend reviewing resource allocation on FinServ \u2014 they\u2019re 15 days out with minimal headroom.",
    highlights: [4, 9, 3],
  },
  {
    keywords: ['revenue', 'money', 'earning', 'income', 'dollar'],
    text: "Total active revenue across your portfolio is **$2.24M**. Your two largest engagements are **Accenture Brand Refresh** ($340K) and **TechFlow App Build** ($310K), both showing healthy utilization above 85%.",
    highlights: [1, 3],
  },
  {
    keywords: ['team', 'utilization', 'capacity', 'resource', 'people', 'staff'],
    text: "Average utilization is 77.7% across 51 team members. **Accenture Brand Refresh** leads at 91% while **Summit Health Portal** is lowest at 60%. Consider rebalancing 1\u20132 people from Accenture to Summit.",
    highlights: [1, 9],
  },
  {
    keywords: ['status', 'overview', 'summary', 'portfolio', 'everything', 'all'],
    text: "Portfolio overview: **7 healthy** projects (score >75), **1 monitoring** (Crimson Education at 72), and **2 at risk** (FinServ at 45, Summit at 42). Overall trajectory is positive \u2014 average health improved 12 points since September.",
    highlights: [2, 4, 9],
  },
];

export function healthColor(h: number): string {
  if (h >= 75) return '#7C6BD5';
  if (h >= 55) return '#D4648A';
  return '#C94A6E';
}

export function formatCurrency(n: number): string {
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(1) + 'M';
  return '$' + (n / 1000).toFixed(0) + 'K';
}
