import React, { useState, useContext, useEffect, useMemo, useCallback, MouseEvent, ReactElement, Fragment, useRef, ChangeEvent } from 'react';
import { motion, AnimatePresence, animate } from 'framer-motion';
import { LocalizationContext } from '../context';
import { 
    User, Project, ProjectType, KanbanTask, Calendar, ProjectApprovalStatus,
    EnrichedProject, Strategy, AlignmentLevel, ProjectStrategyAlignment, KanbanStatus,
    UserRole, TranslationKey, ProgressUpdate, ActionItem, WorkStatus, ProjectActivity, ProjectRisk, ProjectStatusUpdate, ProjectDocument,
    PlannedProgressType, ScheduleSnapshot
} from '../types';
import { getISODateString, enrichProjectWithProgress, calculateScheduleTreeAndProgress, formatDate } from '../utils';
import { 
    OrgChartModal,
    ProjectHistoryModal,
    ActionHistoryModal,
    RiskModal,
    StatusUpdateModal,
    DocumentModal
} from '../components/Modals';
import { 
    ProjectTeamTab, ProjectRisksTab, ProjectStatusTab, ProjectDocumentsTab,
    ProjectScheduleTab, ProjectKanbanTab, ProjectActionsTab, ProjectSettingsTab, ProjectSprintsTab
} from '../components/ProjectTabs';
import { ProjectCharterForm } from '../components/Forms';
import { 
    PerformanceIndicator, ProgressBar
} from '../components/Indicators';
import { 
    ProjectCountCard, PieDoughnutChart, HorizontalBarChart, GaugeChart, CostStatCard
} from '../components/Charts';

// --- CreateProjectPage ---
export const CreateProjectPage = ({ onNavigate }: { onNavigate: (page: string, context?: any) => void }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';

    const projectTypes = useMemo(() => [
        { id: 'waterfall', name: t('waterfallProject'), icon: 'account_tree' },
        { id: 'agile', name: t('agileProject'), icon: 'sync_alt' },
    ], [t]);

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('createNewProject')),
                 React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" },
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            React.createElement("div", { className: "form-section" },
                React.createElement("h3", null, t('chooseProjectType')),
                React.createElement("div", { className: "project-type-selector" },
                    projectTypes.map(type => (
                         React.createElement("a", {
                            href: "#",
                            key: type.id,
                            className: "project-type-option",
                            role: "button",
                            "aria-label": type.name,
                            onClick: (e: MouseEvent) => {
                                e.preventDefault();
                                onNavigate(`create_${type.id}_details`, { type: type.id as ProjectType });
                            }
                        } as React.HTMLAttributes<HTMLAnchorElement>,
                            React.createElement("span", { className: "material-symbols-outlined" }, type.icon),
                            React.createElement("span", null, type.name)
                        )
                    ))
                )
            )
        )
    );
};

// --- ProjectDetailsPage ---
export const ProjectDetailsPage = ({ projectType, users, onNavigate, onSaveProject, onUpdateProject, onPartialUpdate, existingProject, calendars, setInfoModal, progressUpdates, onAddKanbanStatusUpdate, actions, owningUnits, projectStatuses, fromPage, initialTab }: { 
    projectType: ProjectType;
    users: User[];
    onNavigate: (page: string, context?: any) => void; 
    onSaveProject: (project: Project, mode: 'draft' | 'sent') => void;
    onUpdateProject: (project: Project, mode: 'draft' | 'sent') => void;
    onPartialUpdate: (project: Project) => void;
    existingProject?: Project | null;
    calendars: Calendar[];
    setInfoModal: (modal: { title: string, message: string } | null) => void;
    progressUpdates: ProgressUpdate[];
    onAddKanbanStatusUpdate?: (projectId: number, taskId: number, newStatus: KanbanStatus, comment: string) => void;
    actions: ActionItem[];
    owningUnits: string[];
    projectStatuses: string[];
    fromPage?: string;
    initialTab?: string;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const isEditing = !!existingProject;
    const [activeTab, setActiveTab] = useState(initialTab || 'charter');
    const [projectData, setProjectData] = useState<Partial<Project>>(
      existingProject || {
        type: projectType,
        teamMemberIds: [],
        risks: [],
        statusUpdates: [],
        documents: [],
        schedule: [],
        kanbanTasks: [],
        sprintCount: 3,
        approvalHistory: [],
        approvalStatus: 'Draft',
        status: 'Planning',
        weightingType: 'manual',
        plannedProgressType: 'continuous',
        scheduleSnapshots: [],
        calendarId: calendars.find(c => c.isDefault)?.id || 1,
        startDate: getISODateString(),
        endDate: getISODateString(),
      }
    );

    // Modal States
    const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
    const [editingRisk, setEditingRisk] = useState<ProjectRisk | Omit<ProjectRisk, 'id'> | null>(null);
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
    const [editingStatus, setEditingStatus] = useState<Partial<ProjectStatusUpdate> | null>(null);
    const [isDocModalOpen, setIsDocModalOpen] = useState(false);
    
    useEffect(() => {
        if (existingProject) {
            setProjectData(existingProject);
        }
    }, [existingProject]);
    
    useEffect(() => {
        if (initialTab) {
            setActiveTab(initialTab);
        }
    }, [initialTab]);

    const projectCalendar = useMemo(() => 
        calendars.find(c => c.id === projectData.calendarId) || calendars.find(c => c.isDefault)!, 
        [calendars, projectData.calendarId]
    );

    const setProjectDataField = useCallback((field: keyof Project, value: any) => {
        const updatedData = { ...projectData, [field]: value };
        setProjectData(updatedData);
    }, [projectData]);

    const handleSaveOrUpdateProject = (e: MouseEvent<HTMLButtonElement>, action: 'save_draft' | 'send' | 'update') => {
        e.preventDefault();
        if (!projectData.name || !projectData.projectManagerId || !projectData.startDate || !projectData.endDate || !projectData.owningUnit) {
            setInfoModal({ title: t('error'), message: t('fillRequiredFields') });
            setActiveTab('charter');
            return;
        }

        if (projectData.id && projectData.type === 'waterfall' && (projectData.weightingType || 'manual') === 'manual' && projectData.schedule && projectData.schedule.length > 0) {
            const { rootNode } = calculateScheduleTreeAndProgress(projectData as Project, projectCalendar, 'manual');
            const totalWeight = Math.round(rootNode?.weight || 0);

            if (totalWeight !== 100) {
                setInfoModal({ title: t('error'), message: t('scheduleWeightError', { weight: totalWeight }) });
                setActiveTab('schedule');
                return;
            }
        }
        
        const mode = (action === 'send') ? 'sent' : 'draft';
        
        if (!isEditing) { // Creating new
            const baseProject = { id: Date.now(), ...projectData };
            if (action === 'save_draft') {
                const draftProject = { ...baseProject, approvalStatus: 'Draft' } as Project;
                onSaveProject(draftProject, 'draft');
            } else { // send
                const projectToSend = { ...baseProject, approvalStatus: 'Pending Approval', submissionDate: getISODateString() } as Project;
                onSaveProject(projectToSend, 'sent');
            }
        } else { // Editing existing
            const finalProjectData = projectData as Project;
            if (action === 'send') { // Sending a draft for approval
                const projectToSend = { ...finalProjectData, approvalStatus: 'Pending Approval' as const, submissionDate: getISODateString() };
                onUpdateProject(projectToSend, 'sent');
            } else { // 'save_draft' or 'update' for an existing project.
                onUpdateProject(finalProjectData, 'draft');
                // Add a success modal for explicit update actions
                if (action === 'update') {
                    setInfoModal({ title: t('updateProject'), message: t('projectTasksSent') });
                }
            }
        }
    };
    
    // --- Modal Handlers ---

    // Risks
    const handleSaveRisk = (riskData: ProjectRisk | Omit<ProjectRisk, 'id'>) => {
        const currentRisks = projectData.risks || [];
        let newRisks;
        if ('id' in riskData) { // Editing
            newRisks = currentRisks.map(r => r.id === riskData.id ? riskData : r);
        } else { // Adding
            newRisks = [...currentRisks, { ...riskData, id: Date.now() }];
        }
        const updatedProject = { ...projectData, risks: newRisks } as Project;
        setProjectData(updatedProject);
        onPartialUpdate(updatedProject);
        setIsRiskModalOpen(false);
        setEditingRisk(null);
    };
    const handleEditRisk = (risk: ProjectRisk) => {
        setEditingRisk(risk);
        setIsRiskModalOpen(true);
    };
    const handleDeleteRisk = (riskId: number) => {
        if (window.confirm(t('confirmRiskDelete'))) {
            const newRisks = (projectData.risks || []).filter(r => r.id !== riskId);
            const updatedProject = { ...projectData, risks: newRisks } as Project;
            setProjectData(updatedProject);
            onPartialUpdate(updatedProject);
        }
    };
    
    // Status Updates
    const handleSaveStatus = (description: string) => {
        if (!description.trim()) return;
        const currentStatusUpdates = projectData.statusUpdates || [];
        let newStatusUpdates;
        if (editingStatus && editingStatus.id) {
            newStatusUpdates = currentStatusUpdates.map(u => u.id === editingStatus.id ? { ...u, description } : u);
        } else {
            const newUpdate: ProjectStatusUpdate = { id: Date.now(), description, date: getISODateString() };
            newStatusUpdates = [...currentStatusUpdates, newUpdate];
        }
        const updatedProject = { ...projectData, statusUpdates: newStatusUpdates } as Project;
        setProjectData(updatedProject);
        onPartialUpdate(updatedProject);
        setIsStatusModalOpen(false);
        setEditingStatus(null);
    };
    const handleEditStatus = (update: ProjectStatusUpdate) => {
        setEditingStatus(update);
        setIsStatusModalOpen(true);
    };
    const handleDeleteStatus = (id: number) => {
        if (window.confirm(t('confirmStatusDelete'))) {
            const newStatusUpdates = (projectData.statusUpdates || []).filter(u => u.id !== id);
            const updatedProject = { ...projectData, statusUpdates: newStatusUpdates } as Project;
            setProjectData(updatedProject);
            onPartialUpdate(updatedProject);
        }
    };

    // Documents
    const handleSaveDocument = (doc: Omit<ProjectDocument, 'id'>) => {
        const newDoc: ProjectDocument = { ...doc, id: Date.now() };
        const newDocuments = [...(projectData.documents || []), newDoc];
        const updatedProject = { ...projectData, documents: newDocuments } as Project;
        setProjectData(updatedProject);
        onPartialUpdate(updatedProject);
        setIsDocModalOpen(false);
    };
    const handleEditDocument = (doc: ProjectDocument) => {
        alert(t('editNotImplemented'));
    };
    const handleDeleteDocument = (id: number) => {
        if (window.confirm(t('confirmDocDelete'))) {
            const newDocuments = (projectData.documents || []).filter(d => d.id !== id);
            const updatedProject = { ...projectData, documents: newDocuments } as Project;
            setProjectData(updatedProject);
            onPartialUpdate(updatedProject);
        }
    };

    const handleSaveSettings = (settings: Partial<Project>) => {
        const updatedProject = {
            ...projectData,
            ...settings
        } as Project;
        setProjectData(updatedProject);
        onPartialUpdate(updatedProject);
        setInfoModal({ title: t('updateProject'), message: t('projectUpdatedSuccess') });
    };

    const handleSaveTeam = (ids: number[]) => {
        const updatedProject = { ...projectData, teamMemberIds: ids } as Project;
        setProjectData(updatedProject);
        onPartialUpdate(updatedProject);
        setInfoModal({ title: t('updateProject'), message: t('projectUpdatedSuccess') });
    };

    // Schedule Snapshots
    const handleSaveSnapshot = (name: string, type: 'Baseline' | 'Progress Information') => {
        if (!name.trim()) {
            setInfoModal({ title: t('error'), message: t('snapshotNameRequired') });
            return;
        }
        const newSnapshot: ScheduleSnapshot = {
            id: Date.now(),
            name,
            date: new Date().toISOString(),
            schedule: projectData.schedule || [],
            type: type,
        };
        const updatedSnapshots = [...(projectData.scheduleSnapshots || []), newSnapshot];
        setProjectDataField('scheduleSnapshots', updatedSnapshots);
        
        const updatedProject = { ...projectData, scheduleSnapshots: updatedSnapshots } as Project;
        onPartialUpdate(updatedProject);
    };

    const handleDeleteSnapshot = (id: number) => {
        if (window.confirm(t('confirmSnapshotDelete'))) {
            const updatedSnapshots = (projectData.scheduleSnapshots || []).filter(s => s.id !== id);
            setProjectDataField('scheduleSnapshots', updatedSnapshots);
            const updatedProject = { ...projectData, scheduleSnapshots: updatedSnapshots } as Project;
            onPartialUpdate(updatedProject);
        }
    };

    const projectTypeTranslations: Record<ProjectType, TranslationKey> = {
        'waterfall': 'waterfallProject',
        'agile': 'agileProject'
    };

    const projectTabs = useMemo(() => {
        const tabs = [
            { id: 'charter', name: t('projectCharter') },
            { id: 'schedule', name: t('projectSchedule') },
            { id: 'team', name: t('projectTeam') },
            { id: 'risks', name: t('projectRisks') },
            { id: 'status', name: t('projectStatus') },
            { id: 'docs', name: t('projectDocuments') },
            { id: 'actions', name: t('relatedActions') },
        ];
        if (projectType === 'waterfall') {
            tabs.push({ id: 'settings', name: t('projectSettings') });
        } else { // agile
            tabs.push({ id: 'sprints', name: t('sprints') });
        }
        return tabs;
    }, [t, projectType]);
        
    const backIcon = 'arrow_back';

    const renderActiveTabContent = () => {
        switch (activeTab) {
            case 'charter':
                return React.createElement(ProjectCharterForm, { projectData: projectData, setProjectData: setProjectData, users: users, calendars: calendars, owningUnits: owningUnits, projectStatuses: projectStatuses });
            case 'team':
                return React.createElement(ProjectTeamTab, { 
                    allUsers: users, 
                    teamMemberIds: projectData.teamMemberIds || [], 
                    onSaveTeam: handleSaveTeam 
                });
            case 'risks':
                return React.createElement(ProjectRisksTab, { risks: projectData.risks || [], onEdit: handleEditRisk, onDelete: handleDeleteRisk });
            case 'status':
                return React.createElement(ProjectStatusTab, { statusUpdates: projectData.statusUpdates || [], onEdit: handleEditStatus, onDelete: handleDeleteStatus });
            case 'docs':
                return React.createElement(ProjectDocumentsTab, { documents: projectData.documents || [], onEdit: handleEditDocument, onDelete: handleDeleteDocument });
             case 'schedule':
                if (projectData.id) {
                    if (projectData.type === 'agile') {
                        return React.createElement(ProjectKanbanTab, { 
                            project: projectData as Project,
                            users: users,
                            onUpdateTasks: (tasks) => setProjectDataField('kanbanTasks', tasks),
                            progressUpdates: progressUpdates,
                            onAddKanbanStatusUpdate: onAddKanbanStatusUpdate
                        });
                    } else if (projectData.type === 'waterfall') {
                         return React.createElement(ProjectScheduleTab, { 
                            project: projectData as Project, 
                            users: users,
                            calendars: calendars,
                            onUpdateSchedule: (newSchedule) => setProjectDataField('schedule', newSchedule),
                        });
                    }
                }
                break; // Fall through for placeholder
            case 'sprints':
                if (projectData.id && projectData.type === 'agile') {
                    return React.createElement(ProjectSprintsTab, {
                        project: projectData as Project,
                        users: users,
                    });
                }
                break;
            case 'settings':
                 if (projectData.type === 'waterfall') {
                     return React.createElement(ProjectSettingsTab, {
                        project: projectData as Project,
                        onSaveSettings: handleSaveSettings,
                        scheduleSnapshots: projectData.scheduleSnapshots || [],
                        onSaveSnapshot: handleSaveSnapshot,
                        onDeleteSnapshot: handleDeleteSnapshot,
                        onViewSnapshot: (snapshot) => onNavigate('view_snapshot', { snapshot, calendar: projectCalendar, project: projectData as Project })
                    });
                 }
                 break; // Fall through for placeholder
            case 'actions':
                return React.createElement(ProjectActionsTab, {
                    projectId: projectData.id!,
                    actions: actions,
                    users: users,
                    onNavigate: onNavigate
                });
            default:
                const currentTab = projectTabs.find(t => t.id === activeTab);
                return React.createElement("div", { className: "placeholder-content" }, t('sectionUnderConstruction', { section: currentTab?.name || activeTab }));
        }
    };

    const backTarget = fromPage || (isEditing ? 'portfolio' : 'create_project');

    return (
        React.createElement("div", { className: "content-container" },
            isRiskModalOpen && React.createElement(RiskModal, {
                isOpen: isRiskModalOpen,
                onClose: () => setIsRiskModalOpen(false),
                onSave: handleSaveRisk,
                risk: editingRisk,
                users: users,
                isEditing: !!(editingRisk && 'id' in editingRisk)
            }),
            isStatusModalOpen && React.createElement(StatusUpdateModal, {
                isOpen: isStatusModalOpen,
                onClose: () => { setIsStatusModalOpen(false); setEditingStatus(null); },
                onSave: handleSaveStatus,
                statusUpdate: editingStatus
            }),
            isDocModalOpen && React.createElement(DocumentModal, {
                isOpen: isDocModalOpen,
                onClose: () => setIsDocModalOpen(false),
                onSave: handleSaveDocument
            }),
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, `${isEditing ? t('edit') : t('newProject')} ${t(projectTypeTranslations[projectType])}`),
                React.createElement("button", { onClick: () => onNavigate(backTarget), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    isEditing ? t('backToPortfolio') : t('backToProjectTypes')
                )
            ),
            React.createElement("nav", { className: "tabs-nav" },
                projectTabs.map(tab => {
                    const isCharter = tab.id === 'charter';
                    let isDisabled = !isCharter && !projectData.id;
                    let disabledTitle = isDisabled ? t('charterSaveFirst') : '';

                    if (tab.id === 'schedule' && projectData.type === 'agile' && projectData.approvalStatus !== 'Approved') {
                        isDisabled = true;
                        disabledTitle = t('projectMustBeApproved');
                    }
                    
                    return React.createElement("button", {
                        key: tab.id,
                        className: `tab-item ${activeTab === tab.id ? 'active' : ''}`,
                        onClick: () => setActiveTab(tab.id),
                        role: "tab",
                        "aria-selected": activeTab === tab.id,
                        disabled: isDisabled,
                        title: disabledTitle
                    } as React.HTMLAttributes<HTMLButtonElement>, tab.name);
                })
            ),
            React.createElement("div", { className: "tab-content" },
                renderActiveTabContent()
            ),
             React.createElement("div", { className: "project-details-footer" },
                isEditing && projectData.approvalStatus === 'Approved' ? (
                    React.createElement(Fragment, null,
                        /* Contextual "Add" buttons first */
                        projectData.id && activeTab === 'risks' && (
                            React.createElement("button", { onClick: () => { setEditingRisk(null); setIsRiskModalOpen(true); }, className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addNewRisk')
                            )
                        ),
                        projectData.id && activeTab === 'status' && (
                            React.createElement("button", { onClick: () => { setEditingStatus(null); setIsStatusModalOpen(true); }, className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addStatus')
                            )
                        ),
                        projectData.id && activeTab === 'docs' && (
                            React.createElement("button", { onClick: () => setIsDocModalOpen(true), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addDocument')
                            )
                        ),
                        projectData.id && activeTab === 'actions' && (
                            React.createElement("button", { onClick: () => onNavigate('define_action', { relatedProject: projectData, fromProject: projectData.id }), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addRelatedAction')
                            )
                        ),
                        /* Main "Update" button last */
                        (activeTab === 'charter' || activeTab === 'schedule') && React.createElement("button", { onClick: (e) => handleSaveOrUpdateProject(e, 'update'), className: "save-btn" } as React.HTMLAttributes<HTMLButtonElement>,
                            React.createElement("span", { className: "material-symbols-outlined" }, "save"),
                            t('updateProject')
                        )
                    )
                ) : (
                    React.createElement(Fragment, null,
                         /* Main buttons first for draft/new projects */
                        React.createElement("button", { onClick: (e) => handleSaveOrUpdateProject(e, isEditing ? 'update' : 'save_draft'), className: "save-btn" } as React.HTMLAttributes<HTMLButtonElement>,
                            React.createElement("span", { className: "material-symbols-outlined" }, "save"),
                            isEditing ? t('updateProject') : t('saveInformation')
                        ),
                        projectData.approvalStatus !== 'Pending Approval' && React.createElement("button", { onClick: (e) => handleSaveOrUpdateProject(e, 'send'), className: "action-button send-approval-btn" } as React.HTMLAttributes<HTMLButtonElement>,
                             React.createElement("span", { className: "material-symbols-outlined" }, "send"),
                            t('sendForApproval')
                        ),
                        /* Contextual "Add" buttons after main actions */
                        projectData.id && activeTab === 'risks' && (
                            React.createElement("button", { onClick: () => { setEditingRisk(null); setIsRiskModalOpen(true); }, className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addNewRisk')
                            )
                        ),
                        projectData.id && activeTab === 'status' && (
                            React.createElement("button", { onClick: () => { setEditingStatus(null); setIsStatusModalOpen(true); }, className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addStatus')
                            )
                        ),
                        projectData.id && activeTab === 'docs' && (
                            React.createElement("button", { onClick: () => setIsDocModalOpen(true), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addDocument')
                            )
                        ),
                         projectData.id && activeTab === 'actions' && (
                            React.createElement("button", { onClick: () => onNavigate('define_action', { relatedProject: projectData, fromProject: projectData.id }), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                                React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                                t('addRelatedAction')
                            )
                        )
                    )
                )
            )
        )
    );
};

// --- ProjectPortfolioPage ---
export const ProjectPortfolioPage = ({ projects, actions, users, currentUser, onNavigate, progressUpdates, owningUnits }: { 
    projects: Project[], 
    actions: ActionItem[],
    users: User[], 
    currentUser: User, 
    onNavigate: (page: string, context?: any) => void,
    progressUpdates: ProgressUpdate[],
    owningUnits: string[]
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ projects: true, actions: true });
    const [filterText, setFilterText] = useState('');
    const [unitFilter, setUnitFilter] = useState('');
    const [historyModalProject, setHistoryModalProject] = useState<Project | null>(null);
    const [actionHistoryModalId, setActionHistoryModalId] = useState<number | null>(null);
    const backIcon = 'arrow_back';
    
    const workStatusTranslations: Record<WorkStatus, TranslationKey> = {
        'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed'
    };

    const projectTypeTranslations: Record<ProjectType, TranslationKey> = {
        'waterfall': 'waterfallProject', 'agile': 'agileProject'
    };

    const handleEditProjectClick = (project: Project) => {
        const page = `create_${project.type}_details`;
        onNavigate(page, { project: project, type: project.type });
    };

    const canEditProject = (project: Project) => {
        if (currentUser.role === 'Admin') return true;
        if (currentUser.role === 'Project Manager' && project.projectManagerId === currentUser.id) {
            return ['Draft', 'Pending Approval', 'Approved', 'Rejected'].includes(project.approvalStatus);
        }
        return false;
    };
    
    const canEditAction = (action: ActionItem) => {
        return currentUser.role === 'Admin' || currentUser.role === 'Project Manager';
    };

    const { groupedProjects, filteredAndGroupedActions } = useMemo(() => {
        const lowerCaseFilter = filterText.toLowerCase();

        const finalFilteredProjects = projects
            .filter(p => { // First, filter by visibility based on user role
                if (currentUser.role === 'Admin') return true;
                if ((currentUser.role === 'Project Manager') && p.projectManagerId === currentUser.id) return true;
                if (p.approvalStatus === 'Approved' && currentUser.role === 'Project Team' && p.teamMemberIds.includes(currentUser.id)) return true;
                return false;
            })
            .filter(p => { // Then, apply text and unit filters
                const nameMatch = filterText ? p.name.toLowerCase().includes(lowerCaseFilter) : true;
                const unitMatch = unitFilter ? p.owningUnit === unitFilter : true;
                return nameMatch && unitMatch;
            });

        const grouped = finalFilteredProjects.reduce((acc, project) => {
            const unitKey = project.owningUnit || 'Unassigned';
            const statusKey = project.status || 'Uncategorized';
            if (!acc[unitKey]) acc[unitKey] = {};
            if (!acc[unitKey][statusKey]) acc[unitKey][statusKey] = [];
            acc[unitKey][statusKey].push(project);
            return acc;
        }, {} as Record<string, Record<string, Project[]>>);


        const finalFilteredActions = actions
            .filter(a => { // First, filter by visibility
                 if (currentUser.role === 'Admin' || currentUser.role === 'Project Manager') return true;
                 return a.responsibleUserId === currentUser.id;
            })
            .filter(a => { // Then, apply text and unit filters
                const nameMatch = filterText ? a.title.toLowerCase().includes(lowerCaseFilter) : true;
                const unitMatch = unitFilter ? a.owningUnit === unitFilter : true;
                return nameMatch && unitMatch;
            });

        const groupedActions = finalFilteredActions.reduce((acc, action) => {
            const unitKey = action.owningUnit || 'Unassigned';
            const statusKey = action.status || 'Uncategorized';
            if (!acc[unitKey]) acc[unitKey] = {};
            if (!acc[unitKey][statusKey]) acc[unitKey][statusKey] = [];
            acc[unitKey][statusKey].push(action);
            return acc;
        }, {} as Record<string, Record<string, ActionItem[]>>);

        return { groupedProjects: grouped, filteredAndGroupedActions: groupedActions };
    }, [projects, actions, currentUser, filterText, unitFilter]);


    const toggleGroup = (key: string) => {
        setOpenGroups(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleExpandAll = () => {
        const newOpenGroups: Record<string, boolean> = { projects: true, actions: true };

        Object.entries(groupedProjects).forEach(([unit, statuses]) => {
            newOpenGroups[`proj-unit-${unit}`] = true;
            Object.keys(statuses).forEach(status => {
                newOpenGroups[`proj-unit-${unit}-status-${status}`] = true;
            });
        });

        Object.entries(filteredAndGroupedActions).forEach(([unit, statuses]) => {
            newOpenGroups[`action-unit-${unit}`] = true;
            Object.keys(statuses).forEach(status => {
                newOpenGroups[`action-unit-${unit}-status-${status}`] = true;
            });
        });

        setOpenGroups(newOpenGroups);
    };

    const handleCollapseAll = () => {
        setOpenGroups({ projects: true, actions: true });
    };

    const totalProjectCount = Object.values(groupedProjects).flatMap(s => Object.values(s)).flat().length;
    const totalActionCount = Object.values(filteredAndGroupedActions).flatMap(s => Object.values(s)).flat().length;

    return (
         React.createElement("div", { className: "content-container" },
            historyModalProject && React.createElement(ProjectHistoryModal, { project: historyModalProject, onClose: () => setHistoryModalProject(null) }),
            actionHistoryModalId && React.createElement(ActionHistoryModal, {
                actionId: actionHistoryModalId,
                users,
                progressUpdates,
                actions,
                onClose: () => setActionHistoryModalId(null)
            }),
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('projectPortfolio')),
                React.createElement("div", { className: "page-header-actions" },
                    React.createElement("button", { onClick: handleExpandAll, className: "action-icon", title: t('expandAll') } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, "unfold_more")
                    ),
                    React.createElement("button", { onClick: handleCollapseAll, className: "action-icon", title: t('collapseAll') } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, "unfold_less")
                    ),
                    React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                        t('backToMenu')
                    )
                )
            ),
             React.createElement("div", { className: "dashboard-filters", style: { padding: '1rem', backgroundColor: 'var(--secondary-color)'} },
                React.createElement("div", { className: "form-group" },
                    React.createElement("label", { htmlFor: "nameFilter" }, t('filterByProjectName')),
                    React.createElement("input", {
                        type: "text",
                        id: "nameFilter",
                        placeholder: t('filterPlaceholder'),
                        value: filterText,
                        onChange: e => setFilterText(e.target.value)
                    })
                ),
                React.createElement("div", { className: "form-group" },
                    React.createElement("label", { htmlFor: "unitFilter" }, t('owningUnit')),
                    React.createElement("select", { id: "unitFilter", value: unitFilter, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setUnitFilter(e.target.value) },
                        React.createElement("option", { value: "" }, t('allUnits')),
                        ...owningUnits.map(unit => React.createElement("option", { key: unit, value: unit }, unit))
                    )
                )
            ),

            totalProjectCount === 0 && totalActionCount === 0 ? (
                React.createElement("div", { className: "placeholder-content" }, t('noProjectsAssigned'))
            ) : (
                React.createElement("div", { className: "portfolio-container" },
                    // Projects Section
                    React.createElement("div", { className: "portfolio-group" },
                        React.createElement("h3", { className: "group-header", onClick: () => toggleGroup('projects') },
                            React.createElement("span", { className: "material-symbols-outlined" }, openGroups['projects'] ? 'expand_less' : 'expand_more'),
                            `${t('projects')} (${totalProjectCount})`
                        ),
                        openGroups['projects'] && (
                            React.createElement("div", { className: "group-content" },
                                totalProjectCount > 0 ? (
                                    Object.entries(groupedProjects).map(([unit, statuses]) => {
                                        const unitProjectCount = Object.values(statuses).reduce((acc, projectList) => acc + projectList.length, 0);
                                        return (
                                            React.createElement("div", { key: `proj-unit-${unit}`, className: "portfolio-subgroup" },
                                                React.createElement("h4", { className: "subgroup-header", onClick: () => toggleGroup(`proj-unit-${unit}`) },
                                                    React.createElement("span", { className: "material-symbols-outlined" }, openGroups[`proj-unit-${unit}`] ? 'expand_less' : 'expand_more'),
                                                    `${t('unitKey', { unit })} (${unitProjectCount})`
                                                ),
                                                openGroups[`proj-unit-${unit}`] && (
                                                    React.createElement("div", { className: "group-content" },
                                                        Object.entries(statuses).map(([status, projectList]) => (
                                                            React.createElement("div", { key: `proj-status-${status}`, className: "portfolio-subgroup" },
                                                                React.createElement("h4", { className: "subgroup-header", onClick: () => toggleGroup(`proj-unit-${unit}-status-${status}`) },
                                                                    React.createElement("span", { className: "material-symbols-outlined" }, openGroups[`proj-unit-${unit}-status-${status}`] ? 'expand_less' : 'expand_more'),
                                                                    t('statusKey', { status: t(workStatusTranslations[status as WorkStatus]), count: projectList.length })
                                                                ),
                                                                openGroups[`proj-unit-${unit}-status-${status}`] && React.createElement("div", { className: "group-content" },
                                                                    React.createElement("div", { className: "table-responsive" },
                                                                        React.createElement("table", { className: "users-table" },
                                                                            React.createElement("thead", null, React.createElement("tr", null,
                                                                                React.createElement("th", null, t('projectName')),
                                                                                React.createElement("th", null, t('projectType')),
                                                                                React.createElement("th", null, t('startDate')),
                                                                                React.createElement("th", null, t('endDate')),
                                                                                React.createElement("th", null, t('status')),
                                                                                React.createElement("th", null, t('actions'))
                                                                            )),
                                                                            React.createElement("tbody", null,
                                                                                projectList.map(p => (
                                                                                    React.createElement("tr", { key: p.id },
                                                                                        React.createElement("td", null, p.name),
                                                                                        React.createElement("td", null, t(projectTypeTranslations[p.type])),
                                                                                        React.createElement("td", null, formatDate(p.startDate)),
                                                                                        React.createElement("td", null, formatDate(p.endDate)),
                                                                                        React.createElement("td", null, React.createElement("span", { className: `project-status-badge status-${p.status.toLowerCase().replace(/ /g, '-')}` }, t(workStatusTranslations[p.status]))),
                                                                                        React.createElement("td", { className: "action-cell" },
                                                                                            React.createElement("button", { onClick: () => setHistoryModalProject(p), className: "action-icon history", "aria-label": t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                                                            canEditProject(p) && React.createElement("button", { onClick: () => handleEditProjectClick(p), className: "action-icon edit", "aria-label": t('edit') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                                                                            React.createElement("button", { onClick: () => onNavigate('project_dashboard_details', { project: p, from: 'portfolio' }), className: "action-icon view", "aria-label": t('viewDashboard') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "dashboard"))
                                                                                        )
                                                                                    )
                                                                                ))
                                                                            )
                                                                        )
                                                                    )
                                                                )
                                                            )
                                                        ))
                                                    )
                                                )
                                            )
                                        )
                                    })
                                ) : (
                                    React.createElement("p", null, t('noProjectsToDisplay'))
                                )
                            )
                        )
                    ),

                    // Actions Section
                    React.createElement("div", { className: "portfolio-group" },
                        React.createElement("h3", { className: "group-header", onClick: () => toggleGroup('actions') },
                            React.createElement("span", { className: "material-symbols-outlined" }, openGroups['actions'] ? 'expand_less' : 'expand_more'),
                             `${t('actionsGroup')} (${totalActionCount})`
                        ),
                        openGroups['actions'] && (
                            React.createElement("div", { className: "group-content" },
                                totalActionCount > 0 ? (
                                    Object.entries(filteredAndGroupedActions).map(([unit, statuses]) => {
                                        const unitActionCount = Object.values(statuses).reduce((acc, actionList) => acc + actionList.length, 0);
                                        return (
                                            React.createElement("div", { key: `action-unit-${unit}`, className: "portfolio-subgroup" },
                                                React.createElement("h4", { className: "subgroup-header", onClick: () => toggleGroup(`action-unit-${unit}`) },
                                                    React.createElement("span", { className: "material-symbols-outlined" }, openGroups[`action-unit-${unit}`] ? 'expand_less' : 'expand_more'),
                                                    `${t('unitKey', { unit })} (${unitActionCount})`
                                                ),
                                                openGroups[`action-unit-${unit}`] && (
                                                    React.createElement("div", { className: "group-content" },
                                                        Object.entries(statuses).map(([status, actionList]) => (
                                                             React.createElement("div", { key: `action-status-${status}`, className: "portfolio-subgroup" },
                                                                React.createElement("h4", { className: "subgroup-header", onClick: () => toggleGroup(`action-unit-${unit}-status-${status}`) },
                                                                    React.createElement("span", { className: "material-symbols-outlined" }, openGroups[`action-unit-${unit}-status-${status}`] ? 'expand_less' : 'expand_more'),
                                                                    t('statusKey', { status: t(workStatusTranslations[status as WorkStatus]), count: actionList.length })
                                                                ),
                                                                openGroups[`action-unit-${unit}-status-${status}`] && React.createElement("div", { className: "group-content" },
                                                                    React.createElement("div", { className: "table-responsive" },
                                                                        React.createElement("table", { className: "users-table" },
                                                                            React.createElement("thead", null, React.createElement("tr", null,
                                                                                React.createElement("th", null, t('actionTitleColumn')),
                                                                                React.createElement("th", null, t('responsiblePerson')),
                                                                                React.createElement("th", null, t('approver')),
                                                                                React.createElement("th", null, t('startDate')),
                                                                                React.createElement("th", null, t('endDate')),
                                                                                React.createElement("th", null, t('status')),
                                                                                React.createElement("th", null, t('actions'))
                                                                            )),
                                                                            React.createElement("tbody", null, actionList.map(action => {
                                                                                const responsibleUser = users.find(u => u.id === action.responsibleUserId);
                                                                                const approverUser = users.find(u => u.id === action.approver1Id);
                                                                                return React.createElement("tr", { key: action.id },
                                                                                    React.createElement("td", null, action.title),
                                                                                    React.createElement("td", null, responsibleUser?.username || 'N/A'),
                                                                                    React.createElement("td", null, approverUser?.username || 'N/A'),
                                                                                    React.createElement("td", null, formatDate(action.startDate)),
                                                                                    React.createElement("td", null, formatDate(action.endDate)),
                                                                                    React.createElement("td", null, React.createElement("span", { className: `project-status-badge status-${action.status.toLowerCase().replace(/ /g, '-')}` }, t(workStatusTranslations[action.status]))),
                                                                                    React.createElement("td", { className: "action-cell" },
                                                                                        React.createElement("button", { onClick: () => setActionHistoryModalId(action.id), className: "action-icon history", "aria-label": t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                                                        canEditAction(action) && React.createElement("button", { onClick: () => onNavigate('define_action', { action }), className: "action-icon edit", "aria-label": t('edit') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "edit"))
                                                                                    )
                                                                                )
                                                                            }))
                                                                        )
                                                                    )
                                                                )
                                                            )
                                                        ))
                                                    )
                                                )
                                            )
                                        )
                                    })
                                ) : (
                                    React.createElement("p", null, t('noActionsAssigned'))
                                )
                            )
                        )
                    )
                )
            )
        )
    );
};

// --- DeleteProjectsPage ---
export const DeleteProjectsPage = ({ projects, onDeleteProject, onNavigate }: { projects: Project[], onDeleteProject: (id: number) => void, onNavigate: (page: string) => void }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';
    
    const handleDeleteClick = (projectId: number) => {
        if (window.confirm(t('confirmProjectDelete'))) {
            onDeleteProject(projectId);
        }
    };

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('deleteProjects')),
                React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            React.createElement("div", { className: "table-responsive" },
              React.createElement("table", { className: "users-table" },
                  React.createElement("thead", null,
                      React.createElement("tr", null, React.createElement("th", null, t('projectName')), React.createElement("th", null, t('docType')), React.createElement("th", null, t('actions')))
                  ),
                  React.createElement("tbody", null,
                      projects.length > 0 
                        ? projects.map(project => (
                          React.createElement("tr", { key: project.id },
                              React.createElement("td", null, project.name),
                              React.createElement("td", null, project.type),
                              React.createElement("td", { className: "action-cell" },
                                  React.createElement("button", { onClick: () => handleDeleteClick(project.id), className: "action-icon delete", "aria-label": t('delete') } as React.HTMLAttributes<HTMLButtonElement>,
                                      React.createElement("span", { className: "material-symbols-outlined" }, "delete")
                                  )
                              )
                          )
                      ))
                      : React.createElement("tr", null, React.createElement("td", { colSpan: 3 }, t('noProjectsToDelete')))
                  )
              )
            )
        )
    );
};

export const DashboardHubPage = ({ onNavigate, projects, users, calendars, initialModal }: { 
    onNavigate: (page: string, context?: any) => void, 
    projects: Project[],
    users: User[],
    calendars: Calendar[],
    initialModal?: string,
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [isOrgModalOpen, setOrgModalOpen] = useState(initialModal === 'org');
    const backIcon = 'arrow_back';

    const options = useMemo(() => [
        { name: t('overallDashboard'), icon: 'analytics', page: 'dashboard' },
        { name: t('overallActionDashboard'), icon: 'assessment', page: 'action_dashboard' },
        { name: t('organizationalDistributionProjects'), icon: 'corporate_fare', page: 'org_distribution' },
    ], [t]);

    const handleItemClick = (e: React.MouseEvent, page: string) => {
        e.preventDefault();
        if (page === 'org_distribution') {
            setOrgModalOpen(true);
        } else {
            onNavigate(page);
        }
    };

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement(AnimatePresence, null,
                isOrgModalOpen && React.createElement(OrgChartModal, {
                    isOpen: isOrgModalOpen,
                    onClose: () => setOrgModalOpen(false),
                    projects: projects,
                    calendars: calendars,
                    onNavigate: onNavigate
                })
            ),
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('dashboardHubTitle')),
                React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            React.createElement("div", { className: "strategy-hub-grid" },
                options.map((opt) => (
                    React.createElement("a", {
                        href: "#",
                        className: "settings-item",
                        key: opt.page,
                        role: "button",
                        "aria-label": opt.name,
                        onClick: (e) => handleItemClick(e, opt.page)
                    } as React.HTMLAttributes<HTMLAnchorElement>,
                        React.createElement("span", { className: "material-symbols-outlined", "aria-hidden": "true" }, opt.icon),
                        React.createElement("span", { className: "settings-text" }, opt.name)
                    )
                ))
            )
        )
    );
};

export const ProjectDashboardPage = ({ projects, users, calendars, onNavigate, owningUnits, projectStatuses }: { 
    projects: Project[], 
    users: User[], 
    calendars: Calendar[], 
    onNavigate: (page: string, context?: any) => void,
    owningUnits: string[],
    projectStatuses: string[]
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [filteredWaterfallProjects, setFilteredWaterfallProjects] = useState<EnrichedProject[]>([]);
    const [filteredAgileProjects, setFilteredAgileProjects] = useState<EnrichedProject[]>([]);

    const [nameFilter, setNameFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [unitFilter, setUnitFilter] = useState('');
    const [pmFilter, setPmFilter] = useState('');

    const backIcon = 'arrow_back';

    const AnimatedNumberCell = ({ value }: { value: number }): ReactElement => {
        const cellRef = useRef<HTMLTableCellElement>(null);

        useEffect(() => {
            const node = cellRef.current;
            if (!node) return;
            const controls = animate(0, value || 0, {
                duration: 1,
                ease: "easeOut",
                onUpdate: (latest) => {
                    if (node) node.textContent = Math.round(latest).toString();
                }
            });
            return () => controls.stop();
        }, [value]);

        return React.createElement("td", { ref: cellRef }, 0);
    };

    const enrichedProjects = useMemo(() => {
        return projects
          .filter(p => p.approvalStatus === 'Approved')
          .map(p => enrichProjectWithProgress(p, calendars));
    }, [projects, calendars]);
    
    useEffect(() => {
        const filtered = enrichedProjects.filter(p => {
            const nameMatch = nameFilter ? p.name.toLowerCase().includes(nameFilter.toLowerCase()) : true;
            const statusMatch = statusFilter ? p.status === statusFilter : true;
            const unitMatch = unitFilter ? p.owningUnit === unitFilter : true;
            const pmMatch = pmFilter ? p.projectManagerId === parseInt(pmFilter) : true;
            return nameMatch && statusMatch && unitMatch && pmMatch;
        });
        
        setFilteredWaterfallProjects(filtered.filter(p => p.type === 'waterfall'));
        setFilteredAgileProjects(filtered.filter(p => p.type === 'agile'));

    }, [nameFilter, statusFilter, unitFilter, pmFilter, enrichedProjects]);

    const allProjectManagers = useMemo(() => users.filter(u => u.role === 'Project Manager' || u.role === 'Admin'), [users]);
    
    const statusTranslations: Record<string, TranslationKey> = {
        'Planning': 'planning',
        'In Progress': 'inProgress',
        'On Hold': 'onHold',
        'Completed': 'completed'
    };

    const projectTypeChartData = useMemo(() => [
        { name: t('waterfallProjects'), value: filteredWaterfallProjects.length, color: 'var(--info-color)' },
        { name: t('agileProjects'), value: filteredAgileProjects.length, color: 'var(--success-color)' }
    ], [t, filteredWaterfallProjects, filteredAgileProjects]);

    const allFilteredProjects = useMemo(() => {
        return [...filteredWaterfallProjects, ...filteredAgileProjects];
    }, [filteredWaterfallProjects, filteredAgileProjects]);

    const totalProjectCount = useMemo(() => allFilteredProjects.length, [allFilteredProjects]);
    
    const inProgressProjectsCount = useMemo(() => {
        return allFilteredProjects.filter(p => p.status === 'In Progress').length;
    }, [allFilteredProjects]);

    const totalCost = useMemo(() => {
        return allFilteredProjects.reduce((sum, p) => sum + (p.cost || 0), 0);
    }, [allFilteredProjects]);

    const unitPieChartData = useMemo(() => {
        if (allFilteredProjects.length === 0) return [];
        const counts = allFilteredProjects.reduce((acc, p) => {
            acc[p.owningUnit] = (acc[p.owningUnit] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    
        const colors = ['#0077b6', '#00b4d8', '#ade8f4', '#90e0ef', '#caf0f8'];
    
        return Object.entries(counts)
            .map(([label, value], index) => ({
                name: label,
                value,
                color: colors[index % colors.length]
            }))
            .sort((a, b) => b.value - a.value);
    }, [allFilteredProjects]);

    const statusDoughnutChartData = useMemo(() => {
        if (allFilteredProjects.length === 0) return [];
    
        const statusColorMap: Record<string, string> = {
            'Planning': '#F9A825',    // A vibrant yellow
            'In Progress': '#1E88E5', // A vibrant blue
            'On Hold': '#8E44AD',     // A vibrant purple
            'Completed': '#43A047'    // A vibrant green
        };
    
        const counts = allFilteredProjects.reduce((acc, p) => {
            acc[p.status] = (acc[p.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    
        return Object.entries(counts).map(([status, value]) => ({
            name: t(statusTranslations[status as WorkStatus] || status as any),
            value,
            color: statusColorMap[status as WorkStatus] || 'var(--inactive-color)'
        }));
    
    }, [allFilteredProjects, t]);


    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('overallDashboard')),
                 React.createElement("button", { onClick: () => onNavigate('dashboard_hub'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            
            React.createElement("div", { className: "dashboard-filters" },
                 React.createElement("div", { className: "form-group" },
                    React.createElement("label", { htmlFor: "nameFilter" }, t('filterByProjectName')),
                    React.createElement("input", { type: "text", id: "nameFilter", value: nameFilter, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setNameFilter(e.target.value), placeholder: t('filterByProjectName') })
                ),
                React.createElement("div", { className: "form-group" },
                    React.createElement("label", { htmlFor: "statusFilter" }, t('status')),
                    React.createElement("select", { id: "statusFilter", value: statusFilter, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setStatusFilter(e.target.value) },
                        React.createElement("option", { value: "" }, t('allStatuses')),
                        ...projectStatuses.map(statusKey => (
                             React.createElement("option", { key: statusKey, value: statusKey }, t(statusTranslations[statusKey as WorkStatus] || (statusKey as any)))
                        ))
                    )
                ),
                 React.createElement("div", { className: "form-group" },
                    React.createElement("label", { htmlFor: "pmFilter" }, t('projectManager')),
                    React.createElement("select", { id: "pmFilter", value: pmFilter, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setPmFilter(e.target.value) },
                        React.createElement("option", { value: "" }, t('allProjectManagers')),
                        ...allProjectManagers.map(pm => React.createElement("option", { key: pm.id, value: pm.id }, pm.username))
                    )
                ),
                React.createElement("div", { className: "form-group" },
                    React.createElement("label", { htmlFor: "unitFilter" }, t('owningUnit')),
                    React.createElement("select", { id: "unitFilter", value: unitFilter, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setUnitFilter(e.target.value) },
                        React.createElement("option", { value: "" }, t('allUnits')),
                        ...owningUnits.map(unit => React.createElement("option", { key: unit, value: unit }, unit))
                    )
                )
            ),
            
            React.createElement("div", { className: "dashboard-stats-grid" },
                React.createElement("div", { className: "stat-card-stack" },
                    React.createElement("div", { className: "chart-card" },
                        React.createElement(ProjectCountCard, { count: totalProjectCount, title: t('projectsCount') })
                    ),
                    React.createElement("div", { className: "chart-card" },
                        React.createElement(ProjectCountCard, { count: inProgressProjectsCount, title: t('inProgressProjects') })
                    ),
                    React.createElement("div", { className: "chart-card" },
                        React.createElement(CostStatCard, { cost: totalCost, title: t('totalCost') })
                    )
                ),
                React.createElement("div", { className: "chart-card" },
                    React.createElement("h4", null, t('projectsByStatus')),
                    React.createElement(PieDoughnutChart, { data: statusDoughnutChartData, type: "doughnut" })
                ),
                React.createElement("div", { className: "chart-card" },
                    React.createElement("h4", null, t('projectsByType')),
                    React.createElement(PieDoughnutChart, { data: projectTypeChartData, type: "doughnut" })
                ),
                React.createElement("div", { className: "chart-card" },
                    React.createElement("h4", null, t('projectsByOwningUnit')),
                    React.createElement(PieDoughnutChart, { data: unitPieChartData, type: "doughnut" })
                )
            ),

            // Waterfall projects table
            React.createElement("div", { className: "form-section" },
                React.createElement("h3", null, t('waterfallProjects')),
                React.createElement("div", { className: "table-responsive" },
                    React.createElement("table", { className: "users-table dashboard-table" },
                        React.createElement("thead", null,
                            React.createElement("tr", null,
                                React.createElement("th", null, t('projectNameColumn')),
                                React.createElement("th", null, t('startDate')),
                                React.createElement("th", null, t('endDate')),
                                React.createElement("th", null, t('status')),
                                React.createElement("th", { style: { width: '12%' } }, t('plannedPercent')),
                                React.createElement("th", { style: { width: '12%' } }, t('actualPercent')),
                                React.createElement("th", null, t('performancePercentage')),
                                React.createElement("th", null, t('actions'))
                            )
                        ),
                        React.createElement("tbody", null,
                            filteredWaterfallProjects.length > 0 
                                ? filteredWaterfallProjects.map(p => (
                                    React.createElement("tr", { key: p.id },
                                        React.createElement("td", null, p.name),
                                        React.createElement("td", null, formatDate(p.startDate)),
                                        React.createElement("td", null, formatDate(p.endDate)),
                                        React.createElement("td", null, React.createElement("span", { className: `project-status-badge status-${p.status.toLowerCase().replace(/ /g, '-')}` }, t(statusTranslations[p.status as WorkStatus] || (p.status as any)))),
                                        React.createElement("td", null, React.createElement(ProgressBar, { value: p.plannedProgress, type: 'planned' })),
                                        React.createElement("td", null, React.createElement(ProgressBar, { value: p.actualProgress, type: 'actual' })),
                                        React.createElement("td", null, React.createElement(PerformanceIndicator, { performance: p.performance })),
                                        React.createElement("td", { className: "action-cell" },
                                            React.createElement("button", { onClick: () => onNavigate('project_dashboard_details', { project: p, from: 'dashboard' }), className: "action-icon view", "aria-label": t('viewDashboard') } as React.HTMLAttributes<HTMLButtonElement>,
                                                React.createElement("span", { className: "material-symbols-outlined" }, "dashboard")
                                            )
                                        )
                                    )
                                ))
                                : React.createElement("tr", null, React.createElement("td", { colSpan: 8, style: { textAlign: 'center' } }, t('noProjectsToDisplay')))
                        )
                    )
                )
            ),

            // Agile projects table
            React.createElement("div", { className: "form-section" },
                React.createElement("h3", null, t('agileProjects')),
                 React.createElement("div", { className: "table-responsive" },
                    React.createElement("table", { className: "users-table dashboard-table" },
                        React.createElement("thead", null,
                            React.createElement("tr", null,
                                React.createElement("th", null, t('projectNameColumn')),
                                React.createElement("th", null, t('startDate')),
                                React.createElement("th", null, t('endDate')),
                                React.createElement("th", null, t('status')),
                                React.createElement("th", null, t('totalActivities')),
                                React.createElement("th", null, t('todoCount')),
                                React.createElement("th", null, t('doingCount')),
                                React.createElement("th", null, t('doneCount')),
                                React.createElement("th", null, t('actions'))
                            )
                        ),
                        React.createElement("tbody", null,
                            filteredAgileProjects.length > 0 
                                ? filteredAgileProjects.map(p => (
                                    React.createElement("tr", { key: p.id },
                                        React.createElement("td", null, p.name),
                                        React.createElement("td", null, formatDate(p.startDate)),
                                        React.createElement("td", null, formatDate(p.endDate)),
                                        React.createElement("td", null, React.createElement("span", { className: `project-status-badge status-${p.status.toLowerCase().replace(/ /g, '-')}` }, t(statusTranslations[p.status as WorkStatus] || (p.status as any)))),
                                        React.createElement(AnimatedNumberCell, { value: p.totalTasks || 0 }),
                                        React.createElement(AnimatedNumberCell, { value: p.todoTasks || 0 }),
                                        React.createElement(AnimatedNumberCell, { value: p.doingTasks || 0 }),
                                        React.createElement(AnimatedNumberCell, { value: p.doneTasks || 0 }),
                                        React.createElement("td", { className: "action-cell" },
                                            React.createElement("button", { onClick: () => onNavigate('project_dashboard_details', { project: p, from: 'dashboard' }), className: "action-icon view", "aria-label": t('viewDashboard') } as React.HTMLAttributes<HTMLButtonElement>,
                                                React.createElement("span", { className: "material-symbols-outlined" }, "dashboard")
                                            )
                                        )
                                    )
                                ))
                                : React.createElement("tr", null, React.createElement("td", { colSpan: 9, style: { textAlign: 'center' } }, t('noProjectsToDisplay')))
                        )
                    )
                )
            )
        )
    );
};

export const ProjectSpecificDashboardPage = ({ users, calendars, onNavigate, progressUpdates, actions, pageContext }: { 
    users: User[], 
    calendars: Calendar[], 
    onNavigate: (page: string, context?: any) => void,
    progressUpdates: ProgressUpdate[],
    actions: ActionItem[],
    pageContext: { project: Project, from: string }
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const { project, from } = pageContext;
    const relatedActions = useMemo(() => actions.filter(a => a.projectId === project.id), [actions, project.id]);

    const backIcon = 'arrow_back';

    const enrichedProject = useMemo(() => {
        return enrichProjectWithProgress(project, calendars);
    }, [project, calendars]);

    const projectManager = useMemo(() => {
        return users.find(u => u.id === project.projectManagerId);
    }, [users, project.projectManagerId]);

    const workStatusTranslations: Record<WorkStatus, TranslationKey> = {
        'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed'
    };
    
    const projectTypeTranslations: Record<ProjectType, TranslationKey> = {
        'waterfall': 'waterfallProject',
        'agile': 'agileProject'
    };

    const { rootNode } = useMemo(() => {
        if (project.type === 'waterfall') {
            const projectCalendar = calendars.find(c => c.id === project.calendarId) || calendars.find(c => c.isDefault)!;
            return calculateScheduleTreeAndProgress(project, projectCalendar, project.weightingType, project.plannedProgressType);
        }
        return { rootNode: null };
    }, [project, calendars]);

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, `${t('projectSpecificDashboard')}: ${project.name}`),
                React.createElement("button", { onClick: () => onNavigate(from, { project }), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('back')
                )
            ),
            // Charter Summary
            React.createElement("div", { className: "form-section" },
                React.createElement("h3", null, t('projectCharterSummary')),
                React.createElement("div", { className: "charter-summary-table" },
                    React.createElement("div", { className: "summary-item" }, React.createElement("strong", null, t('projectName')), React.createElement("span", null, enrichedProject.name)),
                    React.createElement("div", { className: "summary-item" }, React.createElement("strong", null, t('projectType')), React.createElement("span", null, t(projectTypeTranslations[enrichedProject.type]))),
                    React.createElement("div", { className: "summary-item" }, React.createElement("strong", null, t('projectManager')), React.createElement("span", null, projectManager?.username || 'N/A')),
                    React.createElement("div", { className: "summary-item" }, React.createElement("strong", null, t('owningUnit')), React.createElement("span", null, enrichedProject.owningUnit)),
                    React.createElement("div", { className: "summary-item" }, React.createElement("strong", null, t('startDate')), React.createElement("span", null, formatDate(enrichedProject.startDate))),
                    React.createElement("div", { className: "summary-item" }, React.createElement("strong", null, t('endDate')), React.createElement("span", null, formatDate(enrichedProject.endDate))),
                    React.createElement("div", { className: "summary-item summary-item-status" }, 
                        React.createElement("strong", null, t('status')), 
                        React.createElement("span", { className: `project-status-badge dashboard-status-badge status-${enrichedProject.status.toLowerCase().replace(/ /g, '-')}` }, t(workStatusTranslations[enrichedProject.status]))
                    ),
                    React.createElement("div", { className: "summary-item" }, React.createElement("strong", null, t('cost')), React.createElement("span", null, `${new Intl.NumberFormat().format(enrichedProject.cost || 0)} ${t('rial')}`))
                )
            ),
            // Progress and Performance Gauges (Waterfall only)
            enrichedProject.type === 'waterfall' && React.createElement("div", { className: "dashboard-stats-grid", style: { gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' } },
                React.createElement("div", { className: "chart-card" }, React.createElement("h4", null, t('plannedPercent')), React.createElement(GaugeChart, { value: enrichedProject.plannedProgress, label: "" })),
                React.createElement("div", { className: "chart-card" }, React.createElement("h4", null, t('actualPercent')), React.createElement(GaugeChart, { value: enrichedProject.actualProgress, label: "" })),
                React.createElement("div", { className: "chart-card" }, React.createElement("h4", null, t('performancePercentage')), React.createElement(GaugeChart, { value: enrichedProject.performance, label: "" })),
            ),
            // Details based on project type
            enrichedProject.type === 'waterfall' && rootNode && (
                React.createElement("div", { className: "form-section" },
                    React.createElement("h3", null, t('topLevelActivities')),
                    React.createElement("div", { className: "table-responsive" },
                        React.createElement("table", { className: "users-table" },
                            React.createElement("thead", null, React.createElement("tr", null,
                                React.createElement("th", null, t('activityName')),
                                React.createElement("th", null, t('startDate')),
                                React.createElement("th", null, t('endDate')),
                                React.createElement("th", null, t('weight')),
                                React.createElement("th", { style: { width: '12.5%' } }, t('plannedPercent')),
                                React.createElement("th", { style: { width: '12.5%' } }, t('actualPercent'))
                            )),
                            React.createElement("tbody", null,
                                rootNode.children?.map(activity => (
                                    React.createElement("tr", { key: activity.id },
                                        React.createElement("td", null, activity.name),
                                        React.createElement("td", null, formatDate(activity.startDate)),
                                        React.createElement("td", null, formatDate(activity.endDate)),
                                        React.createElement("td", null, Math.round(activity.weight || 0)),
                                        React.createElement("td", null, React.createElement(ProgressBar, { value: activity.plannedProgress || 0, type: 'planned' })),
                                        React.createElement("td", null, React.createElement(ProgressBar, { value: activity.actualProgress, type: 'actual' }))
                                    )
                                ))
                            )
                        )
                    )
                )
            ),
            enrichedProject.type === 'agile' && (
                React.createElement("div", { className: "dashboard-stats-grid", style: { gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' } },
                    React.createElement(ProjectCountCard, { count: enrichedProject.totalTasks || 0, title: t('totalActivities') }),
                    React.createElement(ProjectCountCard, { count: enrichedProject.todoTasks || 0, title: t('todoCount') }),
                    React.createElement(ProjectCountCard, { count: enrichedProject.doingTasks || 0, title: t('doingCount') }),
                    React.createElement(ProjectCountCard, { count: enrichedProject.doneTasks || 0, title: t('doneCount') })
                )
            ),
            // Project Team
            enrichedProject.teamMemberIds && enrichedProject.teamMemberIds.length > 0 && (
                React.createElement("div", { className: "form-section" },
                    React.createElement("h3", null, t('projectTeam')),
                    React.createElement(ProjectTeamTab, { allUsers: users, teamMemberIds: enrichedProject.teamMemberIds, onSaveTeam: () => {}, isReadOnly: true })
                )
            ),
            // Project Risks
            enrichedProject.risks && enrichedProject.risks.length > 0 && (
                React.createElement("div", { className: "form-section" },
                    React.createElement("h3", null, t('projectRisks')),
                    React.createElement(ProjectRisksTab, { risks: enrichedProject.risks, onEdit: () => {}, onDelete: () => {}, isReadOnly: true })
                )
            ),
            // Project Status
            enrichedProject.statusUpdates && enrichedProject.statusUpdates.length > 0 && (
                React.createElement("div", { className: "form-section" },
                    React.createElement("h3", null, t('projectStatus')),
                    React.createElement(ProjectStatusTab, { statusUpdates: enrichedProject.statusUpdates, onEdit: () => {}, onDelete: () => {}, isReadOnly: true })
                )
            ),
            // Project Documents
            enrichedProject.documents && enrichedProject.documents.length > 0 && (
                React.createElement("div", { className: "form-section" },
                    React.createElement("h3", null, t('projectDocuments')),
                    React.createElement(ProjectDocumentsTab, { documents: enrichedProject.documents, onEdit: () => {}, onDelete: () => {}, isReadOnly: true })
                )
            ),
            // Related Actions
            relatedActions.length > 0 && (
                React.createElement("div", { className: "form-section" },
                    React.createElement("h3", null, t('relatedActions')),
                    React.createElement(ProjectActionsTab, { projectId: project.id, actions: actions, users: users, onNavigate: onNavigate, isReadOnly: true })
                )
            )
        )
    );
};

export const ScheduleSnapshotPage = ({ pageContext, onNavigate, users }: {
    pageContext: { snapshot: ScheduleSnapshot, calendar: Calendar, project: Project },
    onNavigate: (page: string, context?: any) => void,
    users: User[]
}) => {
    const { t } = useContext(LocalizationContext);
    const { snapshot, calendar, project } = pageContext;
    const backIcon = 'arrow_back';

    const processedSchedule = useMemo(() => {
        const projectForCalc = { ...project, schedule: snapshot.schedule };
        const { rootNode } = calculateScheduleTreeAndProgress(projectForCalc, calendar, project.weightingType, project.plannedProgressType);
        return rootNode ? [rootNode] : [];
    }, [snapshot, calendar, project]);
    
    const renderTaskRows = (tasks: ProjectActivity[], level: number): ReactElement[] => {
        return tasks.flatMap(task => {
            const rows: ReactElement[] = [React.createElement("tr", { key: task.id, className: `task-row ${task.isParent ? 'parent-task summary-row' : 'child-task'}` },
                React.createElement("td", { style: { paddingInlineStart: `${level * 20 + 10}px` } },
                    React.createElement("div", { className: "task-name-cell" },
                        task.id === 'project-root' ? React.createElement("strong", null, task.name) : React.createElement("span", null, task.name)
                    )
                ),
                React.createElement("td", null, task.duration || 0),
                React.createElement("td", null, task.startDate ? formatDate(task.startDate) : ''),
                React.createElement("td", null, task.endDate ? formatDate(task.endDate) : ''),
                React.createElement("td", null, Math.round(task.weight || 0)),
                React.createElement("td", null, users.find(u => u.id === task.assignedToId)?.username || '-'),
                React.createElement("td", null, React.createElement(ProgressBar, { value: task.plannedProgress || 0, type: 'planned' })),
                React.createElement("td", null, React.createElement(ProgressBar, { value: task.actualProgress, type: 'actual' }))
            )];
            if(task.children) {
                rows.push(...renderTaskRows(task.children, level + 1));
            }
            return rows;
        });
    };
    
    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, `${t('viewScheduleSnapshot')}: ${snapshot.name}`),
                React.createElement("button", { onClick: () => onNavigate('create_waterfall_details', { project, type: 'waterfall' }), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('back')
                )
            ),
            React.createElement("div", { className: "schedule-table-container" },
                React.createElement("table", { className: "schedule-table" },
                    React.createElement("thead", null, React.createElement("tr", null,
                        React.createElement("th", { className: "th-name" }, t('activityName')),
                        React.createElement("th", { className: "th-short" }, t('durationDays')),
                        React.createElement("th", { className: "th-date" }, t('startDate')),
                        React.createElement("th", { className: "th-date" }, t('endDate')),
                        React.createElement("th", { className: "th-weight" }, t('weight')),
                        React.createElement("th", { className: "th-assign" }, t('assignedTo')),
                        React.createElement("th", { className: "th-progress" }, t('plannedPercent')),
                        React.createElement("th", { className: "th-progress" }, t('actualPercent')),
                    )),
                    React.createElement("tbody", null,
                        processedSchedule.length > 0 && renderTaskRows(processedSchedule, 0)
                    )
                )
            )
        )
    );
};

export const ActionDashboardPage = ({ actions, users, onNavigate, owningUnits, projectStatuses }: {
    actions: ActionItem[];
    users: User[];
    onNavigate: (page: string, context?: any) => void;
    owningUnits: string[];
    projectStatuses: string[];
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [nameFilter, setNameFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [unitFilter, setUnitFilter] = useState('');
    const [responsibleUserFilter, setResponsibleUserFilter] = useState('');

    const backIcon = 'arrow_back';

    const responsibleUsers = useMemo(() => {
        const userIds = new Set(actions.map(a => a.responsibleUserId));
        return users.filter(u => userIds.has(u.id));
    }, [actions, users]);

    const filteredActions = useMemo(() => {
        return actions.filter(a => {
            const nameMatch = nameFilter ? a.title.toLowerCase().includes(nameFilter.toLowerCase()) : true;
            const statusMatch = statusFilter ? a.status === statusFilter : true;
            const unitMatch = unitFilter ? a.owningUnit === unitFilter : true;
            const responsibleMatch = responsibleUserFilter ? a.responsibleUserId === parseInt(responsibleUserFilter) : true;
            return nameMatch && statusMatch && unitMatch && responsibleMatch;
        });
    }, [nameFilter, statusFilter, unitFilter, responsibleUserFilter, actions]);

    const totalActionsCount = filteredActions.length;
    const inProgressActionsCount = filteredActions.filter(a => a.status === 'In Progress').length;
    const planningActionsCount = filteredActions.filter(a => a.status === 'Planning').length;

    const statusTranslations: Record<string, TranslationKey> = {
        'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed'
    };
    
    const statusChartData = useMemo(() => {
        const statusColorMap: Record<string, string> = { 'Planning': '#F9A825', 'In Progress': '#1E88E5', 'On Hold': '#8E44AD', 'Completed': '#43A047' };
        const counts = filteredActions.reduce((acc, a) => {
            acc[a.status] = (acc[a.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([status, value]) => ({ name: t(statusTranslations[status] || status as any), value, color: statusColorMap[status] || 'var(--inactive-color)' }));
    }, [filteredActions, t]);

    const responsibleChartData = useMemo(() => {
        const counts = filteredActions.reduce((acc, a) => {
            const userId = a.responsibleUserId || 0;
            acc[userId] = (acc[userId] || 0) + 1;
            return acc;
        }, {} as Record<number, number>);
        const colors = ['#0077b6', '#00b4d8', '#ade8f4', '#90e0ef', '#caf0f8', '#8338ec', '#3a86ff'];
        return Object.entries(counts).map(([userId, value], index) => {
            const user = users.find(u => u.id === parseInt(userId));
            return { name: user?.username || t('unassigned'), value, color: colors[index % colors.length] };
        });
    }, [filteredActions, users, t]);
    
    const unitChartData = useMemo(() => {
        const counts = filteredActions.reduce((acc, a) => {
            acc[a.owningUnit] = (acc[a.owningUnit] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        const colors = ['#fb5607', '#ff006e', '#ffbe0b', '#2ec4b6', '#8338ec', '#3a86ff'];
        return Object.entries(counts).map(([label, value], index) => ({
            name: label,
            value,
            color: colors[index % colors.length]
        }));
    }, [filteredActions]);

    return React.createElement("div", { className: "content-container" },
        React.createElement("div", { className: "page-header" },
            React.createElement("h2", null, t('overallActionDashboard')),
            React.createElement("button", { onClick: () => onNavigate('dashboard_hub'), className: "back-button" },
                React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                t('backToMenu')
            )
        ),
        React.createElement("div", { className: "dashboard-filters" },
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "actionNameFilter" }, t('filterByActionName')),
                React.createElement("input", { type: "text", id: "actionNameFilter", value: nameFilter, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setNameFilter(e.target.value), placeholder: t('filterByActionName') })
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "actionStatusFilter" }, t('status')),
                React.createElement("select", { id: "actionStatusFilter", value: statusFilter, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setStatusFilter(e.target.value) },
                    React.createElement("option", { value: "" }, t('allStatuses')),
                    Object.keys(statusTranslations).map(statusKey => React.createElement("option", { key: statusKey, value: statusKey }, t(statusTranslations[statusKey as WorkStatus])))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "actionResponsibleFilter" }, t('responsiblePerson')),
                React.createElement("select", { id: "actionResponsibleFilter", value: responsibleUserFilter, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setResponsibleUserFilter(e.target.value) },
                    React.createElement("option", { value: "" }, t('allResponsibleUsers')),
                    responsibleUsers.map(u => React.createElement("option", { key: u.id, value: u.id }, u.username))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "actionUnitFilter" }, t('owningUnit')),
                React.createElement("select", { id: "actionUnitFilter", value: unitFilter, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setUnitFilter(e.target.value) },
                    React.createElement("option", { value: "" }, t('allUnits')),
                    owningUnits.map(unit => React.createElement("option", { key: unit, value: unit }, unit))
                )
            )
        ),
        React.createElement("div", { className: "dashboard-stats-grid", style: { gridTemplateColumns: 'repeat(3, 1fr)' } },
            React.createElement("div", { className: "chart-card" },
                React.createElement(ProjectCountCard, { count: totalActionsCount, title: t('totalActions') })
            ),
            React.createElement("div", { className: "chart-card" },
                React.createElement(ProjectCountCard, { count: inProgressActionsCount, title: t('inProgressActions') })
            ),
            React.createElement("div", { className: "chart-card" },
                React.createElement(ProjectCountCard, { count: planningActionsCount, title: t('planningActions') })
            )
        ),
        React.createElement("div", { className: "dashboard-stats-grid" },
            React.createElement("div", { className: "chart-card" },
                React.createElement("h4", null, t('actionsByStatus')),
                React.createElement(PieDoughnutChart, { data: statusChartData, type: "doughnut" })
            ),
            React.createElement("div", { className: "chart-card" },
                React.createElement("h4", null, t('actionsByResponsible')),
                React.createElement(PieDoughnutChart, { data: responsibleChartData, type: "doughnut" })
            ),
            React.createElement("div", { className: "chart-card" },
                React.createElement("h4", null, t('actionsByOwningUnit')),
                React.createElement(PieDoughnutChart, { data: unitChartData, type: "doughnut" })
            )
        ),
        React.createElement("div", { className: "form-section" },
            React.createElement("h3", null, t('actionsGroup')),
            React.createElement("div", { className: "table-responsive" },
                React.createElement("table", { className: "users-table dashboard-table" },
                    React.createElement("thead", null, React.createElement("tr", null,
                        React.createElement("th", null, t('actionTitleColumn')),
                        React.createElement("th", null, t('responsiblePerson')),
                        React.createElement("th", null, t('owningUnit')),
                        React.createElement("th", null, t('startDate')),
                        React.createElement("th", null, t('endDate')),
                        React.createElement("th", null, t('status')),
                        React.createElement("th", null, t('actions'))
                    )),
                    React.createElement("tbody", null,
                        filteredActions.length > 0 ? (
                            filteredActions.map(action => {
                                const responsibleUser = users.find(u => u.id === action.responsibleUserId);
                                return React.createElement("tr", { key: action.id },
                                    React.createElement("td", null, action.title),
                                    React.createElement("td", null, responsibleUser?.username || 'N/A'),
                                    React.createElement("td", null, action.owningUnit),
                                    React.createElement("td", null, formatDate(action.startDate)),
                                    React.createElement("td", null, formatDate(action.endDate)),
                                    React.createElement("td", null, React.createElement("span", { className: `project-status-badge status-${action.status.toLowerCase().replace(/ /g, '-')}` }, t(statusTranslations[action.status as WorkStatus] || (action.status as any)))),
                                    React.createElement("td", { className: "action-cell" },
                                        React.createElement("button", { onClick: () => onNavigate('define_action', { action, from: 'action_dashboard' }), className: "action-icon edit", "aria-label": t('edit') }, React.createElement("span", { className: "material-symbols-outlined" }, "edit"))
                                    )
                                )
                            })
                        ) : (
                            React.createElement("tr", null, React.createElement("td", { colSpan: 7, style: { textAlign: 'center' } }, t('noActionsAssigned')))
                        )
                    )
                )
            )
        )
    );
};