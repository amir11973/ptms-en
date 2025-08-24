import { User, Project, Strategy, ProjectStrategyAlignment, KnowledgeDocument, ActionItem, Delegation } from './types';

export const initialUsers: User[] = [
  { id: 1, username: 'admin', password: 'admin', role: 'Admin', isActive: true },
  { id: 2, username: 'user1', password: 'user1', role: 'Project Manager', isActive: true },
  { id: 3, username: 'user2', password: 'user2', role: 'Project Team', isActive: true },
  { id: 4, username: 'pm_jane', password: 'pm_jane', role: 'Project Manager', isActive: true },
  { id: 5, username: 'dev_john', password: 'dev_john', role: 'Project Team', isActive: true },
];

export const initialProjects: Project[] = [
    {
        id: 101,
        type: 'waterfall',
        name: 'New Central Building',
        projectManagerId: 2,
        startDate: '2024-02-01',
        endDate: '2025-12-31',
        status: 'In Progress',
        owningUnit: 'Construction Unit',
        cost: 50000000,
        description: 'Construction and furnishing of the new central company building.',
        goal: 'Creating a modern workspace and increasing employee productivity.',
        requirements: 'Suitable land, architectural design, reputable contractors.',
        calendarId: 1,
        teamMemberIds: [3, 5],
        risks: [
            { id: 301, description: 'Delay in supplying materials', probability: 'Medium', impact: 'High', responsePlan: 'Identifying alternative suppliers', assignedTo: 'Procurement Manager' }
        ],
        statusUpdates: [
            { id: 401, description: 'Project kick-off meeting was held.', date: '2024-02-05' }
        ],
        documents: [
            { id: 501, name: 'Project Charter v1.pdf', description: 'Official project charter document', type: 'Report' }
        ],
        schedule: [
            // Phase 1: Design (Completed)
            { id: '101-1', name: 'Phase 1: Design and Planning', duration: 0, prerequisiteId: null, weight: 20, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '101-1-1', name: 'Select consultant and designer', duration: 15, prerequisiteId: null, weight: 4, assignedToId: 3, actualProgress: 100, parentId: '101-1', approver1Id: 2 },
            { id: '101-1-2', name: 'Prepare architectural and structural plans', duration: 30, prerequisiteId: '101-1-1', weight: 8, assignedToId: 3, actualProgress: 100, parentId: '101-1', approver1Id: 2 },
            { id: '101-1-3', name: 'Obtain necessary permits', duration: 25, prerequisiteId: '101-1-2', weight: 8, assignedToId: 3, actualProgress: 100, parentId: '101-1', approver1Id: 2 },
            // Phase 2: Foundation (In Progress)
            { id: '101-2', name: 'Phase 2: Foundation Work', duration: 0, prerequisiteId: null, weight: 25, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '101-2-1', name: 'Excavation', duration: 20, prerequisiteId: '101-1-3', weight: 10, assignedToId: 5, actualProgress: 100, parentId: '101-2', approver1Id: 2 },
            { id: '101-2-2', name: 'Reinforcement and concrete pouring', duration: 30, prerequisiteId: '101-2-1', weight: 15, assignedToId: 5, actualProgress: 50, parentId: '101-2', approver1Id: 2 },
            // Phase 3: Structure
            { id: '101-3', name: 'Phase 3: Structural Work', duration: 0, prerequisiteId: null, weight: 30, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '101-3-1', name: 'Column construction', duration: 45, prerequisiteId: '101-2-2', weight: 15, assignedToId: 5, actualProgress: 0, parentId: '101-3', approver1Id: 2 },
            { id: '101-3-2', name: 'Floor construction', duration: 45, prerequisiteId: '101-3-1', weight: 15, assignedToId: 5, actualProgress: 0, parentId: '101-3', approver1Id: 2 },
            // Phase 4: Finishing
            { id: '101-4', name: 'Phase 4: Core & Shell and Finishing', duration: 0, prerequisiteId: null, weight: 25, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '101-4-1', name: 'Walling', duration: 40, prerequisiteId: '101-3-2', weight: 8, assignedToId: 3, actualProgress: 0, parentId: '101-4', approver1Id: 2 },
            { id: '101-4-2', name: 'Electrical and mechanical installations', duration: 50, prerequisiteId: '101-4-1', weight: 9, assignedToId: 3, actualProgress: 0, parentId: '101-4', approver1Id: 2 },
            { id: '101-4-3', name: 'Building facade', duration: 60, prerequisiteId: '101-3-2', weight: 8, assignedToId: 3, actualProgress: 0, parentId: '101-4', approver1Id: 2 },
        ],
        kanbanTasks: [],
        approvalStatus: 'Approved',
        plannedProgressType: 'continuous',
    },
    {
        id: 102,
        type: 'waterfall',
        name: 'Production Line Development',
        projectManagerId: 4,
        startDate: '2024-04-15',
        endDate: '2025-01-20',
        status: 'Planning',
        owningUnit: 'IT Unit',
        cost: 12000000,
        description: 'Increase the capacity of production line #2.',
        goal: 'Increase product output by 30%.',
        requirements: 'Purchase new machinery, train personnel.',
        calendarId: 1,
        teamMemberIds: [5],
        risks: [
            { id: 302, description: 'Increased cost of machinery purchase', probability: 'Low', impact: 'High', responsePlan: 'Renegotiate with vendors', assignedTo: 'Financial Manager' }
        ],
        statusUpdates: [
            { id: 402, description: 'Initial planning phase completed.', date: '2024-04-20' }
        ],
        documents: [
            { id: 502, name: 'Machinery Selection Minutes.docx', description: 'Technical committee meeting minutes', type: 'Meeting Minutes' }
        ],
        schedule: [
            // Phase 1: Planning and Procurement
            { id: '102-1', name: 'Phase 1: Planning and Procurement', duration: 0, prerequisiteId: null, weight: 40, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 4 },
            { id: '102-1-1', name: 'Research and select machinery', duration: 20, prerequisiteId: null, weight: 15, assignedToId: 5, actualProgress: 0, parentId: '102-1', complexity: 'High', approver1Id: 4 },
            { id: '102-1-2', name: 'Finalize purchase contract', duration: 10, prerequisiteId: '102-1-1', weight: 10, assignedToId: 5, actualProgress: 0, parentId: '102-1', approver1Id: 4 },
            { id: '102-1-3', name: 'Prepare installation site', duration: 15, prerequisiteId: '102-1-2', weight: 15, assignedToId: 5, actualProgress: 0, parentId: '102-1', approver1Id: 4 },
            // Phase 2: Installation and Commissioning
            { id: '102-2', name: 'Phase 2: Installation and Commissioning', duration: 0, prerequisiteId: null, weight: 50, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 4 },
            { id: '102-2-1', name: 'Install machinery', duration: 30, prerequisiteId: '102-1-3', weight: 25, assignedToId: 5, actualProgress: 0, parentId: '102-2', approver1Id: 4 },
            { id: '102-2-2', name: 'Trial run', duration: 10, prerequisiteId: '102-2-1', weight: 15, assignedToId: 5, actualProgress: 0, parentId: '102-2', approver1Id: 4 },
            { id: '102-2-3', name: 'Personnel training', duration: 5, prerequisiteId: '102-2-1', weight: 10, assignedToId: 5, actualProgress: 0, parentId: '102-2', prerequisiteType: 'SS', lag: 5, approver1Id: 4 },
            // Phase 3: Mass Production
            { id: '102-3', name: 'Phase 3: Mass Production', duration: 0, prerequisiteId: null, weight: 10, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 4 },
            { id: '102-3-1', name: 'Start mass production', duration: 5, prerequisiteId: '102-2-2', weight: 10, assignedToId: 5, actualProgress: 0, parentId: '102-3', approver1Id: 4 },
        ],
        kanbanTasks: [],
        approvalStatus: 'Approved',
        plannedProgressType: 'continuous',
    },
    {
        id: 103,
        type: 'waterfall',
        name: 'Nationwide Network Upgrade',
        projectManagerId: 2,
        startDate: '2024-06-01',
        endDate: '2024-11-30',
        status: 'Planning',
        owningUnit: 'Executive Unit',
        cost: 4500000,
        description: 'Update network infrastructure in all branches nationwide.',
        goal: 'Increase speed and security of inter-branch communications.',
        requirements: 'Cisco equipment, fiber optics.',
        calendarId: 1,
        teamMemberIds: [3],
        risks: [
            { id: 303, description: 'Technical issues during equipment installation', probability: 'Medium', impact: 'Medium', responsePlan: 'On-site presence of technical support team', assignedTo: 'Technical Team' }
        ],
        statusUpdates: [
            { id: 403, description: 'Network design finalized and approved.', date: '2024-06-10' }
        ],
        documents: [
            { id: 503, name: 'Final Network Map.vsdx', description: 'Network topology diagram', type: 'Other' }
        ],
        schedule: [
             // Phase 1: Design and Procurement
            { id: '103-1', name: 'Phase 1: Design and Procurement', duration: 0, prerequisiteId: null, weight: 40, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '103-1-1', name: 'Finalize network design', duration: 15, prerequisiteId: null, weight: 20, assignedToId: 3, actualProgress: 0, parentId: '103-1', approver1Id: 2 },
            { id: '103-1-2', name: 'Purchase equipment', duration: 25, prerequisiteId: '103-1-1', weight: 20, assignedToId: 3, actualProgress: 0, parentId: '103-1', approver1Id: 2 },
            // Phase 2: Installation and Configuration
            { id: '103-2', name: 'Phase 2: Installation and Configuration', duration: 0, prerequisiteId: null, weight: 60, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '103-2-1', name: 'Installation at head office', duration: 20, prerequisiteId: '103-1-2', weight: 20, assignedToId: 3, actualProgress: 0, parentId: '103-2', approver1Id: 2 },
            { id: '103-2-2', name: 'Installation at branches', duration: 40, prerequisiteId: '103-2-1', weight: 30, assignedToId: 3, actualProgress: 0, parentId: '103-2', approver1Id: 2 },
            { id: '103-2-3', name: 'Final configuration and testing', duration: 10, prerequisiteId: '103-2-2', weight: 10, assignedToId: 3, actualProgress: 0, parentId: '103-2', approver1Id: 2 },
        ],
        kanbanTasks: [],
        approvalStatus: 'Approved',
        plannedProgressType: 'continuous',
    },
    {
        id: 104,
        type: 'agile',
        name: 'Customer Service Application',
        projectManagerId: 4,
        startDate: '2024-05-01',
        endDate: '2024-10-01',
        status: 'In Progress',
        owningUnit: 'IT Unit',
        cost: 2000000,
        description: 'Develop a mobile application for providing customer support services.',
        goal: 'Reduce response time and increase customer satisfaction.',
        requirements: 'iOS and Android development team, powerful servers.',
        calendarId: 1,
        teamMemberIds: [5],
        risks: [
            { id: 304, description: 'Changes in user requirements', probability: 'High', impact: 'Medium', responsePlan: 'Agile change management', assignedTo: 'Product Owner' }
        ],
        statusUpdates: [
            { id: 404, description: 'First sprint completed successfully.', date: '2024-05-15' }
        ],
        documents: [
            { id: 504, name: 'UIUX Design Docs.fig', description: 'User interface design files', type: 'Other' }
        ],
        schedule: [],
        kanbanTasks: [
            { id: 201, description: 'UI/UX Design', dueDate: '2024-05-20', priority: 'High', assignedToId: 5, status: 'Done', sprintNumber: 1, approver1Id: 4 },
            { id: 202, description: 'Implement login page', dueDate: '2024-06-01', priority: 'High', assignedToId: 5, status: 'Doing', sprintNumber: 1, approver1Id: 4 },
            { id: 203, description: 'Connect to API', dueDate: '2024-06-15', priority: 'Medium', assignedToId: 5, status: 'Doing', sprintNumber: 2, approver1Id: 4 },
            { id: 204, description: 'Ticketing section', dueDate: '2024-07-01', priority: 'High', assignedToId: null, status: 'To-Do', sprintNumber: 2, approver1Id: 4 },
            { id: 205, description: 'Prepare for release', dueDate: '2024-09-15', priority: 'Low', assignedToId: null, status: 'To-Do', sprintNumber: 3, approver1Id: 4 },
        ],
        approvalStatus: 'Approved',
        plannedProgressType: 'continuous',
    },
    {
        id: 105,
        type: 'waterfall',
        name: 'Dam Construction Project',
        projectManagerId: 2,
        startDate: '2024-08-01',
        endDate: '2026-08-01',
        status: 'Planning',
        owningUnit: 'Construction Unit',
        cost: 250000000,
        description: 'Construction of a reservoir dam to supply water for regional agriculture.',
        goal: 'Store 50 million cubic meters of water.',
        requirements: 'Geological studies, land acquisition, heavy machinery.',
        calendarId: 1,
        teamMemberIds: [3, 5],
        risks: [
            { id: 305, description: 'Adverse weather conditions', probability: 'Medium', impact: 'High', responsePlan: 'Reschedule activities', assignedTo: 'Site Manager' }
        ],
        statusUpdates: [
            { id: 405, description: 'Geological study results received.', date: '2024-08-20' }
        ],
        documents: [
            { id: 505, name: 'Geological Study Report.pdf', description: 'Consultant\'s final report', type: 'Report' }
        ],
        schedule: [
            { id: '105-1', name: 'Study Phase', duration: 0, prerequisiteId: null, weight: 30, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '105-1-1', name: 'Supplementary studies', duration: 60, prerequisiteId: null, weight: 30, assignedToId: 3, actualProgress: 0, parentId: '105-1', approver1Id: 2 },
            { id: '105-2', name: 'Execution Phase', duration: 0, prerequisiteId: null, weight: 70, assignedToId: null, actualProgress: 0, parentId: null, approver1Id: 2 },
            { id: '105-2-1', name: 'Dam body construction', duration: 300, prerequisiteId: '105-1-1', weight: 70, assignedToId: 5, actualProgress: 0, parentId: '105-2', approver1Id: 2 },
        ],
        kanbanTasks: [],
        approvalStatus: 'Approved',
        plannedProgressType: 'continuous',
    },
    {
        id: 106,
        type: 'waterfall',
        name: 'North-South Railway Construction',
        projectManagerId: 4,
        startDate: '2024-09-10',
        endDate: '2027-03-15',
        status: 'In Progress',
        owningUnit: 'Executive Unit',
        cost: 800000000,
        description: 'Completion of the final section of the national railway from the southern port.',
        goal: 'Connect the port to the national rail network.',
        requirements: 'Rails, sleepers, groundwork machinery.',
        calendarId: 1,
        teamMemberIds: [3],
        risks: [
            { id: 306, description: 'Local opposition on the project route', probability: 'Low', impact: 'High', responsePlan: 'Negotiate with local authorities and landowners', assignedTo: 'Legal Team' }
        ],
        statusUpdates: [
            { id: 406, description: 'Site mobilization completed.', date: '2024-09-25' }
        ],
        documents: [],
        schedule: [
            { id: '106-1', name: 'Groundwork', duration: 250, prerequisiteId: null, weight: 50, assignedToId: 3, actualProgress: 15, parentId: null, approver1Id: 4 },
            { id: '106-2', name: 'Superstructure', duration: 200, prerequisiteId: '106-1', weight: 50, assignedToId: 3, actualProgress: 0, parentId: null, approver1Id: 4 }
        ],
        kanbanTasks: [],
        approvalStatus: 'Approved',
        plannedProgressType: 'continuous',
    },
];

export const initialStrategies: Strategy[] = [
    { id: 's1', name: 'Increase Market Share', description: 'Increase market share in key industries', weight: 60, parentId: null },
    { id: 's1-1', name: 'Enter New Markets', description: 'Enter regional export markets', weight: 20, parentId: 's1' },
    { id: 's1-2', name: 'Increase Sales in Current Markets', description: 'Increase sales of current products by 30%', weight: 40, parentId: 's1' },
    { id: 's2', name: 'Product Innovation', description: 'Introduce new products and services', weight: 40, parentId: null },
];

export const initialAlignments: ProjectStrategyAlignment[] = [
    { projectId: 102, strategyId: 's1-2', level: 'High' },
    { projectId: 104, strategyId: 's2', level: 'High' },
    { projectId: 101, strategyId: 's1-2', level: 'Medium' },
];

export const initialKnowledgeDocuments: KnowledgeDocument[] = [
    { id: 1, name: 'PMBOK Guide', description: 'Standard guide for project management', type: 'Book' },
    { id: 2, name: 'Primavera P6 Software', description: 'Specialized software for project control', type: 'Software' },
];

export const initialActions: ActionItem[] = [
    {
        id: 1,
        title: 'Hold Risk Management Training Course',
        description: 'Conduct a two-day training course for project managers and their teams.',
        responsibleUserId: 2,
        approver1Id: 1,
        status: 'Planning',
        calendarId: 1,
        startDate: '2024-09-01',
        endDate: '2024-09-15',
        owningUnit: 'IT Unit'
    },
    {
        id: 2,
        title: 'Review and Finalize Phase 2 Plans',
        description: 'Final review meeting for architectural and structural plans of the central building\'s second phase and obtaining approval from the technical committee.',
        responsibleUserId: 3,
        approver1Id: 2,
        status: 'In Progress',
        calendarId: 1,
        startDate: '2024-07-20',
        endDate: '2024-07-25',
        owningUnit: 'Construction Unit',
        projectId: 101
    },
    {
        id: 3,
        title: 'Update Safety Guidelines',
        description: 'Review and update all safety guidelines for construction sites based on the latest standards.',
        responsibleUserId: 4,
        approver1Id: 1,
        status: 'Planning',
        calendarId: 1,
        startDate: '2024-10-01',
        endDate: '2024-10-30',
        owningUnit: 'Executive Unit'
    },
    {
        id: 4,
        title: 'Hold App Demo Session',
        description: 'Conduct a demo session of the initial version of the customer service application for key stakeholders and gather feedback.',
        responsibleUserId: 5,
        approver1Id: 4,
        status: 'Completed',
        calendarId: 1,
        startDate: '2024-06-20',
        endDate: '2024-06-22',
        owningUnit: 'IT Unit',
        projectId: 104
    }
];

export const initialDelegations: Delegation[] = [];