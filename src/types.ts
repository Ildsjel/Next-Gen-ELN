export interface Experiment {
  id: string;
  title: string;
  description: string;
  protocol: string;
  status: 'draft' | 'running' | 'completed' | 'deviation';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  user: string;
  details: string;
  aiModel?: string;
  prompt?: string;
}

export interface SensorData {
  id: string;
  timestamp: string;
  parameter: string;
  value: number;
  unit: string;
  status: 'normal' | 'warning' | 'deviation';
}
