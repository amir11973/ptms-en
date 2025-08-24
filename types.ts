

export interface Delegation {
  id: number;
  type: 'waterfall' | 'agile' | 'action';
  itemId: string | number; // activityId, taskId, or actionId
  projectId?: number;
  delegatorId: number;
  delegateeId: number;
  delegationDate: string; // ISO Date String
  isActive: boolean;
}

export interface ScheduleSnapshot {
  id: number;
  name: string;
  date: string; // ISO string for date and time
  schedule: ProjectActivity[];
  type: 'Baseline' | 'Progress Information';
}

export type PlannedProgressType = 'continuous' | 'zero-hundred';

export type UserRole = 'Admin' | 'Project Manager' | 'Project Team';
export interface User {
  id: number;
  username: string;
  password?: string;
  role: UserRole;
  isActive: boolean;
}

export type ProjectType = 'waterfall' | 'agile';

export interface ProjectRisk {
  id: number;
  description: string;
  probability: 'Low' | 'Medium' | 'High';
  impact: 'Low' | 'Medium' | 'High';
  responsePlan: string;
  assignedTo: string;
}

export interface ProjectStatusUpdate {
  id: number;
  description: string;
  date: string; // YYYY-MM-DD
}

export interface ProjectDocument {
  id: number;
  name: string;
  description: string;
  type: 'Letter' | 'Meeting Minutes' | 'Report' | 'Other';
}

export interface ProjectActivity {
  id: string;
  name: string;
  duration: number; // in days
  prerequisiteId: string | null;
  prerequisiteType?: 'FS' | 'SS' | 'FF' | 'SF';
  lag?: number; // in days
  cost?: number;
  manHour?: number;
  importance?: 'Low' | 'Medium' | 'High';
  complexity?: 'Low' | 'Medium' | 'High';
  weight: number;
  assignedToId: number | null;
  actualProgress: number; // percentage 0-100
  parentId: string | null;
  approver1Id?: number | null;
  approver2Id?: number | null;
  approver3Id?: number | null;
  // Calculated fields
  wbsCode?: string;
  startDate?: Date;
  endDate?: Date;
  lateStartDate?: Date;
  lateEndDate?: Date;
  totalFloat?: number;
  freeFloat?: number;
  isCritical?: boolean;
  plannedProgress?: number;
  isParent?: boolean;
  children?: ProjectActivity[];
  level?: number;
  successors?: string[];
}

export type TaskPriority = 'Low' | 'Medium' | 'High';
export type KanbanStatus = 'To-Do' | 'Doing' | 'Done';
export type WorkStatus = 'Planning' | 'In Progress' | 'On Hold' | 'Completed';

export interface KanbanTask {
  id: number;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  assignedToId: number | null;
  status: KanbanStatus;
  sprintNumber?: number;
  approver1Id?: number | null;
  approver2Id?: number | null;
  approver3Id?: number | null;
}

export interface SpecificHoliday {
  date: string; // YYYY-MM-DD
  reason: string;
}

export interface Calendar {
  id: number;
  name: string;
  isDefault?: boolean;
  workingDays: number[]; // 0 for Sunday, 6 for Saturday
  specificHolidays: SpecificHoliday[];
}

export type ProjectApprovalStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected';

export interface ProjectApprovalRecord {
  action: 'Submitted' | 'Approved' | 'Rejected';
  date: string;
  comment?: string;
  actor: string; // username
}

export interface Project {
  id: number;
  type: ProjectType;
  approvalStatus: ProjectApprovalStatus;
  approvalComment?: string;
  submissionDate?: string; // YYYY-MM-DD
  approvalHistory?: ProjectApprovalRecord[];
  // Charter
  name: string;
  cost?: number;
  projectManagerId: number | null;
  startDate: string;
  endDate: string;
  status: WorkStatus;
  owningUnit: string;
  description: string;
  goal: string;
  requirements: string;
  calendarId: number;
  // Tabs
  teamMemberIds: number[];
  risks: ProjectRisk[];
  statusUpdates: ProjectStatusUpdate[];
  documents: ProjectDocument[];
  schedule?: ProjectActivity[];
  kanbanTasks?: KanbanTask[];
  sprintCount?: number;
  weightingType?: 'manual' | 'time-based' | 'cost-based' | 'complexity-based' | 'combined';
  plannedProgressType?: PlannedProgressType;
  scheduleSnapshots?: ScheduleSnapshot[];
  timeWeightFactor?: number;
  costWeightFactor?: number;
  complexityWeightFactor?: number;
}

export interface ActionItem {
  id: number;
  title: string;
  description: string;
  responsibleUserId: number | null;
  approver1Id: number | null;
  approver2Id?: number | null;
  approver3Id?: number | null;
  status: WorkStatus;
  calendarId: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  owningUnit: string;
  projectId?: number;
}

export interface EnrichedProject extends Project {
    plannedProgress: number;
    actualProgress: number;
    performance: number;
    // For agile projects
    totalTasks?: number;
    todoTasks?: number;
    doingTasks?: number;
    doneTasks?: number;
}

export type ProgressUpdateStatus = 'Pending Approval' | 'Approved' | 'Rejected';

export interface ProgressUpdate {
    id: number;
    projectId?: number;
    activityId?: string;
    taskId?: number;
    actionId?: number;
    submittedBy: number;
    submittedProgress?: number;
    submittedStatus?: KanbanStatus | WorkStatus;
    currentStatus?: KanbanStatus | WorkStatus;
    submittedTask?: KanbanTask; // For new agile task approvals
    status: ProgressUpdateStatus;
    submissionDate: string; // YYYY-MM-DD
    reviewComment?: string;
    reviewDate?: string; // YYYY-MM-DD
    submissionComment?: string;
    documentName?: string;
    currentApproverId?: number;
}

export interface EnrichedTask extends ProjectActivity {
    projectName: string;
    parentActivityName: string;
    approverName: string;
    submissionStatus: ProgressUpdateStatus | 'Unsubmitted';
    projectId: number;
    reviewComment?: string;
}

export interface EnrichedKanbanTask extends KanbanTask {
    projectName: string;
    projectId: number;
    approverName: string;
    submissionStatus: ProgressUpdateStatus | 'Unsubmitted';
    reviewComment?: string;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  weight: number;
  parentId: string | null;
  // Calculated fields
  children?: Strategy[];
  level?: number;
  isLeaf?: boolean;
}

export type AlignmentLevel = 'None' | 'Low' | 'Medium' | 'High';

export interface ProjectStrategyAlignment {
  projectId: number;
  strategyId: string; // Leaf strategy ID
  level: AlignmentLevel;
}

export type KnowledgeDocumentType = 'Book' | 'Pamphlet' | 'Software' | 'Other';

export interface KnowledgeDocument {
  id: number;
  name: string;
  description: string;
  type: KnowledgeDocumentType;
}


// From pages.ts (to avoid circular dependency with context)
export type { Language, TranslationKey } from './pages';