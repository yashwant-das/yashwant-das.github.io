// Mirrors data/schema.json. Keep the two in step.

export type SectionId =
  | 'diagram'
  | 'work'
  | 'models'
  | 'brands'
  | 'toolbox'
  | 'writing'
  | 'contact';

export type VisibilityConfig = Partial<Record<SectionId, boolean>>;

export interface Brand {
  name: string;
  kind: 'client' | 'employer';
  logo?: string;
  disabled?: boolean;
}

export interface ToolGroup {
  id: string;
  label: string;
}

export interface Tool {
  name: string;
  group: string;
  disabled?: boolean;
}

export interface Diagram {
  sources: { name: string; icon: 'agent' | 'retrieval' | 'model' | 'app' }[];
  loop: { label: string; steps: string[]; retry: string };
  checks: { name: string; icon: 'faithfulness' | 'recall' | 'tool' | 'judge' | 'attack' }[];
  outcome: string;
  key: { pass: string; bug: string };
}

export interface Project {
  title: string;
  description: string;
  result?: string;
  code: string;
  stack?: string[];
  disabled?: boolean;
}

export interface Model {
  title: string;
  name: string;
  description: string;
  url: string;
  measures: { label: string; value: number }[];
  disabled?: boolean;
}

export interface Article {
  title: string;
  description?: string;
  url: string;
  disabled?: boolean;
}

export interface Contact {
  socials?: Record<string, string>;
}

export interface PortfolioData {
  visibility?: VisibilityConfig;
  name: string;
  role: string;
  location?: string;
  avatar?: string;
  headline: string;
  statement: string;
  description?: string;
  intros?: Partial<Record<'work' | 'models' | 'toolbox' | 'contact', string>>;
  diagram?: Diagram;
  projects?: Project[];
  models?: Model[];
  brands?: { note?: string; items: Brand[] };
  toolbox?: { groups: ToolGroup[]; items: Tool[] };
  articles?: Article[];
  contact: Contact;
}
