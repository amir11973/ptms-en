


import React, { useState, useContext, useEffect, useMemo } from 'react';
import { initialUsers, initialProjects, initialStrategies, initialAlignments, initialKnowledgeDocuments, initialActions, initialDelegations } from './data';

import { 
    User, Project, ProjectType, ProjectRisk, ProjectStatusUpdate, ProjectDocument, 
    ProjectActivity, KanbanTask, Calendar, ProjectApprovalStatus, ProjectApprovalRecord, 
    EnrichedProject, ProgressUpdateStatus, ProgressUpdate, EnrichedTask, Strategy, 
    AlignmentLevel, ProjectStrategyAlignment, SpecificHoliday, TaskPriority, KanbanStatus,
    UserRole,
    ActionItem,
    WorkStatus,
    KnowledgeDocument,
    Delegation
} from './types';
import { getISODateString, calculateScheduleTreeAndProgress } from './utils';
import { LocalizationProvider, LocalizationContext } from './context';
import { LoginPage, MainMenu, SettingsPage } from './pages/CorePages';
import { UserManagementPage, TaskCenterPage, ApprovalCenterPage } from './pages/UserAndTaskPages';
import { CalendarManagementPage, EditCalendarPage, StrategyManagementHubPage, DefineStrategiesPage, AlignmentMatrixPage, KnowledgeManagementPage, ReferenceTablesPage } from './pages/AdvancedPages';
import { ActionDefinitionPage } from './pages/ActionPages';
import { 
    CreateProjectPage, ProjectDetailsPage, ProjectPortfolioPage, 
    DeleteProjectsPage, ProjectDashboardPage, ProjectSpecificDashboardPage,
    DashboardHubPage,
    ScheduleSnapshotPage,
    ActionDashboardPage
} from './pages/ProjectPages';
import { Header, Footer } from './components/Core';
import { ApprovalCommentModal, InfoModal } from './components/Modals';


const AppContent = () => {
    const { t, language } = useContext(LocalizationContext);

    // --- STATE MANAGEMENT ---
    const [users, setUsers] = useState<User[]>(() => {
        try {
            const saved = localStorage.getItem('pms_users');
            return saved ? JSON.parse(saved) : initialUsers;
        } catch (e) {
            console.error("Failed to parse users from localStorage", e);
            localStorage.removeItem('pms_users');
            return initialUsers;
        }
    });

    const [projects, setProjects] = useState<Project[]>(() => {
        try {
            const saved = localStorage.getItem('pms_projects');
            return saved ? JSON.parse(saved) : initialProjects;
        } catch (e) {
            console.error("Failed to parse projects from localStorage", e);
            localStorage.removeItem('pms_projects');
            return initialProjects;
        }
    });
    
    const [actions, setActions] = useState<ActionItem[]>(() => {
        try {
            const saved = localStorage.getItem('pms_actions');
            return saved ? JSON.parse(saved) : initialActions;
        } catch(e) { 
            console.error("Failed to parse actions from localStorage", e);
            localStorage.removeItem('pms_actions');
            return initialActions; 
        }
    });

    const [calendars, setCalendars] = useState<Calendar[]>(() => {
        const defaultCalendar: Calendar = { id: 1, name: 'Default', isDefault: true, workingDays: [6, 0, 1, 2, 3], specificHolidays: [] };
        try {
            const saved = localStorage.getItem('pms_calendars');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    // Ensure default calendar exists
                    if (!parsed.some((c: Calendar) => c.isDefault)) {
                        parsed.push(defaultCalendar);
                    }
                    return parsed;
                }
            }
            return [defaultCalendar];
        } catch (e) {
            console.error("Failed to parse calendars from localStorage", e);
            localStorage.removeItem('pms_calendars');
            return [defaultCalendar];
        }
    });

    const [strategies, setStrategies] = useState<Strategy[]>(() => {
        try {
            const saved = localStorage.getItem('pms_strategies');
            return saved ? JSON.parse(saved) : initialStrategies;
        } catch (e) {
            console.error("Failed to parse strategies from localStorage", e);
            localStorage.removeItem('pms_strategies');
            return initialStrategies;
        }
    });

    const [alignments, setAlignments] = useState<ProjectStrategyAlignment[]>(() => {
        try {
            const saved = localStorage.getItem('pms_alignments');
            return saved ? JSON.parse(saved) : initialAlignments;
        } catch (e) {
            console.error("Failed to parse alignments from localStorage", e);
            localStorage.removeItem('pms_alignments');
            return initialAlignments;
        }
    });

    const [progressUpdates, setProgressUpdates] = useState<ProgressUpdate[]>(() => {
        try {
            const saved = localStorage.getItem('pms_progress_updates');
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            console.error("Failed to parse progress updates from localStorage", e);
            localStorage.removeItem('pms_progress_updates');
            return [];
        }
    });

    const [knowledgeDocuments, setKnowledgeDocuments] = useState<KnowledgeDocument[]>(() => {
        try {
            const saved = localStorage.getItem('pms_knowledge_docs');
            return saved ? JSON.parse(saved) : initialKnowledgeDocuments;
        } catch (e) {
            console.error("Failed to parse knowledge docs from localStorage", e);
            localStorage.removeItem('pms_knowledge_docs');
            return initialKnowledgeDocuments;
        }
    });
    
    const [owningUnits, setOwningUnits] = useState<string[]>(() => {
        try {
            const saved = localStorage.getItem('pms_owning_units');
            return saved ? JSON.parse(saved) : ["Executive Unit", "IT Unit", "Construction Unit"];
        } catch (e) {
            return ["Executive Unit", "IT Unit", "Construction Unit"];
        }
    });

    const [projectStatuses, setProjectStatuses] = useState<string[]>(() => {
        try {
            const saved = localStorage.getItem('pms_project_statuses');
            return saved ? JSON.parse(saved) : ['Planning', 'In Progress', 'On Hold', 'Completed'];
        } catch (e) {
            return ['Planning', 'In Progress', 'On Hold', 'Completed'];
        }
    });
    
    const [delegations, setDelegations] = useState<Delegation[]>(() => {
        try {
            const saved = localStorage.getItem('pms_delegations');
            return saved ? JSON.parse(saved) : initialDelegations;
        } catch (e) {
            console.error("Failed to parse delegations from localStorage", e);
            localStorage.removeItem('pms_delegations');
            return initialDelegations;
        }
    });

    const [currentUser, setCurrentUser] = useState<User | null>(() => {
        try {
            const saved = sessionStorage.getItem('pms_current_user');
            return saved ? JSON.parse(saved) : null;
        } catch(e) {
            return null;
        }
    });
    const [page, setPage] = useState(currentUser ? 'main' : 'login');
    const [pageContext, setPageContext] = useState<any>(null);
    const [loginError, setLoginError] = useState<string | null>(null);
    const [infoModal, setInfoModal] = useState<{title: string, message: string} | null>(null);
    const [approvalCommentModalState, setApprovalCommentModalState] = useState<{ type: 'project' | 'progress', id: number, status: 'Approved' | 'Rejected' } | null>(null);

    // --- DATA PERSISTENCE ---
    useEffect(() => { localStorage.setItem('pms_users', JSON.stringify(users)); }, [users]);
    useEffect(() => { localStorage.setItem('pms_projects', JSON.stringify(projects)); }, [projects]);
    useEffect(() => { localStorage.setItem('pms_actions', JSON.stringify(actions)); }, [actions]);
    useEffect(() => { localStorage.setItem('pms_calendars', JSON.stringify(calendars)); }, [calendars]);
    useEffect(() => { localStorage.setItem('pms_strategies', JSON.stringify(strategies)); }, [strategies]);
    useEffect(() => { localStorage.setItem('pms_alignments', JSON.stringify(alignments)); }, [alignments]);
    useEffect(() => { localStorage.setItem('pms_progress_updates', JSON.stringify(progressUpdates)); }, [progressUpdates]);
    useEffect(() => { localStorage.setItem('pms_knowledge_docs', JSON.stringify(knowledgeDocuments)); }, [knowledgeDocuments]);
    useEffect(() => { localStorage.setItem('pms_owning_units', JSON.stringify(owningUnits)); }, [owningUnits]);
    useEffect(() => { localStorage.setItem('pms_project_statuses', JSON.stringify(projectStatuses)); }, [projectStatuses]);
    useEffect(() => { localStorage.setItem('pms_delegations', JSON.stringify(delegations)); }, [delegations]);
    
    useEffect(() => {
        if(currentUser) {
             sessionStorage.setItem('pms_current_user', JSON.stringify(currentUser));
        } else {
             sessionStorage.removeItem('pms_current_user');
        }
    }, [currentUser]);


    // --- NOTIFICATION COUNTS ---
    const allProcessedActivities = useMemo(() => {
        const activityMap = new Map<string, ProjectActivity>();
        projects.forEach(p => {
            if (p.schedule && p.schedule.length > 0) {
                const projectCalendar = calendars.find(c => c.id === p.calendarId) || calendars.find(c => c.isDefault)!;
                const { rootNode } = calculateScheduleTreeAndProgress(p, projectCalendar);

                const flattenActivities = (node: ProjectActivity) => {
                    if (node.id !== 'project-root') {
                       activityMap.set(node.id, node);
                    }
                    if (node.children) {
                        node.children.forEach(flattenActivities);
                    }
                };
                if(rootNode) flattenActivities(rootNode);
            }
        });
        return activityMap;
    }, [projects, calendars]);

    const overdueProjectsCount = useMemo(() => {
        if (!currentUser) return 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const visibleProjects = projects.filter(p => {
            if (p.approvalStatus !== 'Approved') return false;
            if (currentUser.role === 'Admin') return true;
            if (currentUser.role === 'Project Manager') return p.projectManagerId === currentUser.id;
            if (currentUser.role === 'Project Team') return p.teamMemberIds.includes(currentUser.id);
            return false;
        });

        return visibleProjects.filter(p => {
            const endDate = new Date(p.endDate);
            return endDate < today && p.status !== 'Completed';
        }).length;
    }, [projects, currentUser]);

    const pendingApprovalsCount = useMemo(() => {
        if (!currentUser) return 0;
    
        const itemsForCurrentUser = progressUpdates.filter(up => 
            up.status === 'Pending Approval' && up.currentApproverId === currentUser.id
        ).length;
    
        const projectApprovals = (currentUser.role === 'Admin')
            ? projects.filter(p => p.approvalStatus === 'Pending Approval').length
            : 0;
    
        return itemsForCurrentUser + projectApprovals;
    }, [progressUpdates, projects, currentUser]);

    const taskCenterNotificationCount = useMemo(() => {
        if (!currentUser) return 0;
    
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const notifiedTaskIds = new Set<string>();
    
        // Waterfall tasks
        projects
            .filter(p => p.approvalStatus === 'Approved' && p.type === 'waterfall' && p.schedule)
            .forEach(p => {
                p.schedule!.forEach(activity => {
                    if (activity.assignedToId !== currentUser.id) return;
                    
                    const processedActivity = allProcessedActivities.get(activity.id);
                    if (!processedActivity || processedActivity.isParent) return;
    
                    const hasPendingUpdate = progressUpdates.some(up =>
                        up.activityId === activity.id &&
                        up.projectId === p.id &&
                        up.status === 'Pending Approval'
                    );
                    if (hasPendingUpdate) return;
                    
                    const isNew = (processedActivity.actualProgress || 0) === 0;
                    const isOverdue = processedActivity.endDate && new Date(processedActivity.endDate) < today && (processedActivity.actualProgress || 0) < 100;
    
                    if (isNew || isOverdue) {
                        notifiedTaskIds.add(`w-${activity.id}`);
                    }
                });
            });
    
        // Agile tasks
        projects
            .filter(p => p.approvalStatus === 'Approved' && p.type === 'agile' && p.kanbanTasks)
            .forEach(p => {
                p.kanbanTasks!.forEach(task => {
                    if (task.assignedToId !== currentUser.id) return;
                    
                    const hasPendingUpdate = progressUpdates.some(up =>
                        up.taskId === task.id &&
                        up.projectId === p.id &&
                        up.status === 'Pending Approval'
                    );
                    if (hasPendingUpdate) return;
                    
                    const isNew = task.status === 'To-Do';
                    const isOverdue = task.dueDate && new Date(task.dueDate) < today && task.status !== 'Done';
                    
                    if (isNew || isOverdue) {
                        notifiedTaskIds.add(`a-${task.id}`);
                    }
                });
            });
    
        // Actions
        actions.forEach(action => {
            if (action.responsibleUserId !== currentUser.id) return;
            
            const hasPendingUpdate = progressUpdates.some(up =>
                up.actionId === action.id &&
                up.status === 'Pending Approval'
            );
            if (hasPendingUpdate) return;
            
            const isNew = action.status === 'Planning';
            const isOverdue = action.endDate && new Date(action.endDate) < today && action.status !== 'Completed';
            
            if (isNew || isOverdue) {
                notifiedTaskIds.add(`act-${action.id}`);
            }
        });
    
        return notifiedTaskIds.size;
    }, [projects, actions, currentUser, progressUpdates, allProcessedActivities]);

    const visibleProjectsForCurrentUser = useMemo(() => {
        if (!currentUser) return [];
        return projects.filter(p => {
            if (currentUser.role === 'Admin') return true;
            if (currentUser.role === 'Project Manager' && p.projectManagerId === currentUser.id) return true;
            if (p.approvalStatus === 'Approved' && currentUser.role === 'Project Team' && p.teamMemberIds.includes(currentUser.id)) return true;
            return false;
        });
    }, [projects, currentUser]);

    const visibleActionsForCurrentUser = useMemo(() => {
        if (!currentUser) return [];
        return actions.filter(a => {
            if (currentUser.role === 'Admin' || currentUser.role === 'Project Manager') return true;
            return a.responsibleUserId === currentUser.id;
        });
    }, [actions, currentUser]);


    // --- NAVIGATION ---
    const handleNavigate = (targetPage: string, context: any = null) => {
        setPage(targetPage);
        setPageContext(context);
    };

    // --- AUTHENTICATION ---
    const handleLogin = (username: string, password: string): void => {
        const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
        if (user) {
            if (user.isActive) {
                setCurrentUser(user);
                setLoginError(null);
                setPage('main');
            } else {
                setLoginError(t('loginErrorInactive'));
            }
        } else {
            setLoginError(t('loginErrorInvalid'));
        }
    };

    const handleLogout = (): void => {
        setCurrentUser(null);
        setPage('login');
    };

    // --- PROJECT & TASK HANDLERS ---
    const handleSaveProject = (project: Project, mode: 'draft' | 'sent') => {
        if (projects.some(p => p.name.toLowerCase() === project.name.toLowerCase())) {
            setInfoModal({ title: t('error'), message: t('projectNameExists')});
            return;
        }
        
        const newProject: Project = { ...project, id: Date.now() };

        if (mode === 'sent') {
            const newHistory: ProjectApprovalRecord = { action: 'Submitted', date: getISODateString(), actor: currentUser!.username };
            newProject.approvalHistory = [newHistory];
        }
        
        setProjects(prev => [...prev, newProject]);
        
        if (mode === 'draft') {
            setInfoModal({ title: t('saveProject'), message: t('projectSavedAsDraft') });
        } else {
            setInfoModal({ title: t('sendForApproval'), message: t('projectSubmittedForApproval') });
        }
        handleNavigate('portfolio');
    };

    const handleUpdateProject = (project: Project, mode: 'draft' | 'sent') => {
        const updatedProject = { ...project };
        
        if (mode === 'sent') {
            const newHistory: ProjectApprovalRecord = { action: 'Submitted', date: getISODateString(), actor: currentUser!.username };
            updatedProject.approvalHistory = [...(updatedProject.approvalHistory || []), newHistory];
            setInfoModal({ title: t('sendForApproval'), message: t('projectSubmittedForApproval') });
        } else {
            setInfoModal({ title: t('updateProject'), message: t('projectUpdatedSuccess') });
        }

        setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
        handleNavigate('portfolio');
    };

    const handlePartialUpdateProject = (updatedProject: Project) => {
        setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
    };

    const handleDeleteProject = (projectId: number) => {
        setProjects(prev => prev.filter(p => p.id !== projectId));
    };
    
    const handleSaveAction = (action: ActionItem, context?: any) => {
        let isNew = false;
        setActions(prev => {
            const existing = prev.find(a => a.id === action.id);
            if (existing) {
                return prev.map(a => a.id === action.id ? action : a);
            } else {
                isNew = true;
                return [...prev, action];
            }
        });

        if (isNew) {
            setInfoModal({ title: t('actionSaved'), message: t('actionSavedAndAssigned') });
        } else {
            setInfoModal({ title: t('actionSaved'), message: t('actionSaved') });
        }
        
        if (context?.fromProject) {
            const projectToReturnTo = projects.find(p => p.id === context.fromProject);
            if (projectToReturnTo) {
                const page = `create_${projectToReturnTo.type}_details`;
                handleNavigate(page, { 
                    project: projectToReturnTo, 
                    type: projectToReturnTo.type, 
                    initialTab: 'actions' 
                });
                return;
            }
        }
        
        handleNavigate('main');
    };

    const handleAddProgressUpdate = (projectId: number, activityId: string, progress: number, submissionComment: string, documentName?: string) => {
        const project = projects.find(p => p.id === projectId);
        const activity = project?.schedule?.find(a => a.id === activityId);
        if (!activity) return;
    
        const newUpdate: ProgressUpdate = {
            id: Date.now(),
            projectId,
            activityId,
            submittedBy: currentUser!.id,
            submittedProgress: progress,
            status: 'Pending Approval',
            submissionDate: getISODateString(),
            submissionComment,
            documentName,
            currentApproverId: activity.approver1Id,
        };
        setProgressUpdates(prev => [...prev, newUpdate]);
        setInfoModal({ title: t('submitForApproval'), message: t('progressUpdated') });
    };
    
    const handleAddKanbanStatusUpdate = (projectId: number, taskId: number, newStatus: KanbanStatus, comment: string) => {
        const project = projects.find(p => p.id === projectId);
        const task = project?.kanbanTasks?.find(t => t.id === taskId);
        if (!task) return;
    
        const newUpdate: ProgressUpdate = {
            id: Date.now(),
            projectId,
            taskId,
            submittedBy: currentUser!.id,
            submittedStatus: newStatus,
            currentStatus: task.status,
            status: 'Pending Approval',
            submissionDate: getISODateString(),
            submissionComment: comment,
            currentApproverId: task.approver1Id,
        };
        setProgressUpdates(prev => [...prev, newUpdate]);
        setInfoModal({ title: t('submitForApproval'), message: t('progressUpdated') });
    };

    const handleAddActionStatusUpdate = (actionId: number, newStatus: WorkStatus, currentStatus: WorkStatus, comment: string) => {
        const action = actions.find(a => a.id === actionId);
        if (!action) return;
        const newUpdate: ProgressUpdate = {
            id: Date.now(),
            actionId: actionId,
            submittedBy: currentUser!.id,
            submittedStatus: newStatus,
            currentStatus: currentStatus,
            status: 'Pending Approval',
            submissionDate: getISODateString(),
            submissionComment: comment,
            currentApproverId: action.approver1Id,
        };
        setProgressUpdates(prev => [...prev, newUpdate]);
        setInfoModal({ title: t('submitForApproval'), message: t('progressUpdated') });
    };
    
    const handleSaveApprovalComment = (comment: string) => {
        if (!approvalCommentModalState) return;
        const { type, id, status } = approvalCommentModalState;
    
        if (type === 'project') {
            setProjects(prev => prev.map(p => {
                if (p.id === id) {
                    const newHistory: ProjectApprovalRecord = { action: status, date: getISODateString(), actor: currentUser!.username, comment };
                    return {
                        ...p,
                        approvalStatus: status,
                        approvalComment: comment,
                        approvalHistory: [...(p.approvalHistory || []), newHistory]
                    };
                }
                return p;
            }));
            setInfoModal({ title: t('updateStatus'), message: t('projectApprovalReviewed') });
        } else if (type === 'progress') {
            const update = progressUpdates.find(up => up.id === id);
            if (!update) return;
    
            if (status === 'Rejected') {
                setProgressUpdates(prev => prev.map(up => 
                    up.id === id ? { ...up, status: 'Rejected', reviewComment: comment, reviewDate: getISODateString() } : up
                ));
                setInfoModal({ title: t('updateStatus'), message: t('reviewComplete') });
            } else if (status === 'Approved') {
                let sourceItem: ProjectActivity | KanbanTask | ActionItem | undefined;
                if (update.activityId) {
                    const project = projects.find(p => p.id === update.projectId);
                    sourceItem = project?.schedule?.find(a => a.id === update.activityId);
                } else if (update.taskId) {
                    const project = projects.find(p => p.id === update.projectId);
                    sourceItem = project?.kanbanTasks?.find(t => t.id === update.taskId);
                } else if (update.actionId) {
                    sourceItem = actions.find(a => a.id === update.actionId);
                }
    
                if (!sourceItem) return;
    
                let nextApproverId: number | null | undefined = null;
                let isFinalApproval = false;
    
                if (update.currentApproverId === sourceItem.approver1Id) {
                    if (sourceItem.approver2Id) {
                        nextApproverId = sourceItem.approver2Id;
                    } else {
                        isFinalApproval = true;
                    }
                } else if (update.currentApproverId === sourceItem.approver2Id) {
                    if (sourceItem.approver3Id) {
                        nextApproverId = sourceItem.approver3Id;
                    } else {
                        isFinalApproval = true;
                    }
                } else if (update.currentApproverId === sourceItem.approver3Id) {
                    isFinalApproval = true;
                }
    
                if (nextApproverId) {
                    setProgressUpdates(prev => prev.map(up =>
                        up.id === id ? { ...up, currentApproverId: nextApproverId, reviewComment: comment, reviewDate: getISODateString() } : up
                    ));
                    setInfoModal({ title: t('updateStatus'), message: `${t('reviewComplete')} مورد برای تایید کننده بعدی ارسال شد.` });
                } else if (isFinalApproval) {
                    setProgressUpdates(prev => prev.map(up =>
                        up.id === id ? { ...up, status: 'Approved', reviewComment: comment, reviewDate: getISODateString() } : up
                    ));
    
                    if (update.activityId) {
                         setProjects(prev => prev.map(p => {
                            if (p.id === update.projectId) {
                                return {
                                    ...p,
                                    schedule: p.schedule?.map(act => act.id === update.activityId ? { ...act, actualProgress: update.submittedProgress! } : act)
                                };
                            }
                            return p;
                        }));
                    } else if (update.taskId) {
                        setProjects(prev => prev.map(p => {
                            if (p.id === update.projectId) {
                                return {
                                    ...p,
                                    kanbanTasks: p.kanbanTasks?.map(t => t.id === update.taskId ? { ...t, status: update.submittedStatus as KanbanStatus } : t)
                                };
                            }
                            return p;
                        }));
                    } else if (update.actionId) {
                        setActions(prev => prev.map(a => 
                            a.id === update.actionId ? { ...a, status: update.submittedStatus as WorkStatus } : a
                        ));
                    }
                    setInfoModal({ title: t('updateStatus'), message: t('reviewComplete') });
                }
            }
        }
        setApprovalCommentModalState(null);
    };

    // --- CALENDAR & ADVANCED HANDLERS ---
    const handleSaveCalendar = (calendar: Calendar) => {
        setCalendars(prev => {
            const existing = prev.find(c => c.id === calendar.id);
            let newCalendars;
            if (existing) {
                newCalendars = prev.map(c => c.id === calendar.id ? calendar : c);
            } else {
                newCalendars = [...prev, { ...calendar, id: Date.now() }];
            }
            // Ensure only one default
            if (calendar.isDefault) {
                return newCalendars.map(c => c.id === calendar.id ? c : { ...c, isDefault: false });
            }
            return newCalendars;
        });
    };
    
    const handleDeleteCalendar = (id: number) => {
        setCalendars(prev => prev.filter(c => c.id !== id));
    };
    
    const handleSaveStrategies = (strategiesToSave: Strategy[]) => {
        setStrategies(strategiesToSave);
    };

    const handleSaveAlignments = (alignmentsToSave: ProjectStrategyAlignment[]) => {
        setAlignments(alignmentsToSave);
    };
    
    const handleSaveKnowledgeDoc = (doc: KnowledgeDocument) => {
        setKnowledgeDocuments(prev => [...prev, doc]);
    };
    
    const handleDeleteKnowledgeDoc = (id: number) => {
        setKnowledgeDocuments(prev => prev.filter(d => d.id !== id));
    };
    
    const handleDelegateTask = (type: 'waterfall' | 'agile' | 'action', itemId: string | number, projectId: number | undefined, delegateeId: number) => {
        // 1. Reassign the task
        if (type === 'action') {
            setActions(prevActions => prevActions.map(action =>
                action.id === itemId ? { ...action, responsibleUserId: delegateeId } : action
            ));
        } else {
            setProjects(prevProjects => prevProjects.map(p => {
                if (p.id === projectId) {
                    if (type === 'waterfall' && p.schedule) {
                        const newSchedule = p.schedule.map(activity => 
                            activity.id === itemId ? { ...activity, assignedToId: delegateeId } : activity
                        );
                        return { ...p, schedule: newSchedule };
                    } else if (type === 'agile' && p.kanbanTasks) {
                        const newTasks = p.kanbanTasks.map(task => 
                            task.id === itemId ? { ...task, assignedToId: delegateeId } : task
                        );
                        return { ...p, kanbanTasks: newTasks };
                    }
                }
                return p;
            }));
        }
    
        // 2. Create a new delegation record
        setDelegations(prev => {
            const newDelegation: Delegation = {
                id: Date.now(),
                type,
                itemId,
                projectId,
                delegatorId: currentUser!.id,
                delegateeId,
                delegationDate: getISODateString(),
                isActive: true,
            };
            return [...prev, newDelegation];
        });
        setInfoModal({ title: t('delegate'), message: t('taskDelegatedSuccess') });
    };

    const handleDeactivateDelegation = (delegationId: number) => {
        const delegationToDeactivate = delegations.find(d => d.id === delegationId);
        if (!delegationToDeactivate) return;
    
        const { type, itemId, projectId, delegatorId, delegateeId } = delegationToDeactivate;
    
        // 1. Reassign task back to the delegator of this specific link
        if (type === 'action') {
             setActions(prevActions => prevActions.map(action =>
                action.id === itemId ? { ...action, responsibleUserId: delegatorId } : action
            ));
        } else {
            setProjects(prevProjects => prevProjects.map(p => {
                if (p.id === projectId) {
                    if (type === 'waterfall' && p.schedule) {
                        return { ...p, schedule: p.schedule.map(a => a.id === itemId ? { ...a, assignedToId: delegatorId } : a) };
                    } else if (type === 'agile' && p.kanbanTasks) {
                        return { ...p, kanbanTasks: p.kanbanTasks.map(t => t.id === itemId ? { ...t, assignedToId: delegatorId } : t) };
                    }
                }
                return p;
            }));
        }
    
        // 2. Deactivate the entire subsequent chain of delegations
        setDelegations(prev => {
            const activeDelegationsForTask = prev.filter(d => 
                d.projectId === projectId && 
                d.itemId === itemId && 
                d.isActive
            );
            
            const idsToDeactivate = new Set<number>([delegationId]);
            const queue: number[] = [delegateeId]; // Start with the person this task was delegated to
    
            while (queue.length > 0) {
                const currentDelegatorId = queue.shift();
                const nextDelegation = activeDelegationsForTask.find(d => d.delegatorId === currentDelegatorId);
                if (nextDelegation) {
                    idsToDeactivate.add(nextDelegation.id);
                    queue.push(nextDelegation.delegateeId);
                }
            }
            
            return prev.map(d => idsToDeactivate.has(d.id) ? { ...d, isActive: false } : d);
        });
    
        setInfoModal({ title: t('deactivate'), message: t('delegationDeactivatedSuccess') });
    };

    // --- RENDER LOGIC ---
    const renderPage = () => {
        if (!currentUser) {
            return <LoginPage onLogin={handleLogin} error={loginError} />;
        }
        switch (page) {
            case 'main':
                return <MainMenu 
                            onNavigate={handleNavigate} 
                            currentUser={currentUser} 
                            overdueProjectsCount={overdueProjectsCount}
                            pendingApprovalsCount={pendingApprovalsCount}
                            taskCenterNotificationCount={taskCenterNotificationCount}
                        />;
            case 'users':
                return <UserManagementPage users={users} setUsers={setUsers} onNavigate={handleNavigate} />;
            case 'settings':
                return <SettingsPage onNavigate={handleNavigate} />;
            case 'create_project':
                return <CreateProjectPage onNavigate={handleNavigate} />;
            case 'create_waterfall_details':
            case 'create_agile_details':
                return <ProjectDetailsPage 
                            projectType={pageContext.type} 
                            users={users} 
                            onNavigate={handleNavigate}
                            onSaveProject={handleSaveProject}
                            onUpdateProject={handleUpdateProject}
                            onPartialUpdate={handlePartialUpdateProject}
                            existingProject={pageContext.project}
                            fromPage={pageContext.from}
                            initialTab={pageContext.initialTab}
                            calendars={calendars}
                            setInfoModal={setInfoModal}
                            progressUpdates={progressUpdates}
                            onAddKanbanStatusUpdate={handleAddKanbanStatusUpdate}
                            actions={actions}
                            owningUnits={owningUnits}
                            projectStatuses={projectStatuses}
                        />;
            case 'portfolio':
                return <ProjectPortfolioPage 
                            projects={projects} 
                            actions={actions}
                            users={users} 
                            currentUser={currentUser} 
                            onNavigate={handleNavigate} 
                            progressUpdates={progressUpdates}
                            owningUnits={owningUnits}
                        />;
            case 'delete_projects':
                return <DeleteProjectsPage projects={projects} onDeleteProject={handleDeleteProject} onNavigate={handleNavigate} />;
            case 'task_center':
                return <TaskCenterPage 
                            projects={projects}
                            actions={actions}
                            users={users} 
                            currentUser={currentUser} 
                            progressUpdates={progressUpdates}
                            calendars={calendars}
                            onAddProgressUpdate={handleAddProgressUpdate}
                            onAddKanbanStatusUpdate={handleAddKanbanStatusUpdate}
                            onAddActionStatusUpdate={handleAddActionStatusUpdate}
                            onNavigate={handleNavigate}
                            allProcessedActivities={allProcessedActivities}
                            delegations={delegations}
                            onDelegateTask={handleDelegateTask}
                            onDeactivateDelegation={handleDeactivateDelegation}
                        />;
            case 'approval_center':
                return <ApprovalCenterPage 
                            progressUpdates={progressUpdates} 
                            projects={projects} 
                            actions={actions}
                            users={users} 
                            currentUser={currentUser} 
                            setApprovalCommentModalState={setApprovalCommentModalState} 
                            onNavigate={handleNavigate}
                            allProcessedActivities={allProcessedActivities}
                        />;
            case 'calendar_management':
                return <CalendarManagementPage calendars={calendars} projects={projects} onNavigate={handleNavigate} onDelete={handleDeleteCalendar} />;
            case 'edit_calendar':
                return <EditCalendarPage onNavigate={handleNavigate} onSave={handleSaveCalendar} existingCalendar={pageContext?.calendar} />;
            case 'strategy_management':
                return <StrategyManagementHubPage onNavigate={handleNavigate} />;
            case 'define_strategies':
                return <DefineStrategiesPage strategies={strategies} onSaveStrategies={handleSaveStrategies} onNavigate={handleNavigate} setInfoModal={setInfoModal} />;
            case 'alignment_matrix':
                return <AlignmentMatrixPage projects={projects} strategies={strategies} alignments={alignments} onSaveAlignments={handleSaveAlignments} onNavigate={handleNavigate} />;
            case 'reference_tables':
                return <ReferenceTablesPage owningUnits={owningUnits} setOwningUnits={setOwningUnits} projectStatuses={projectStatuses} setProjectStatuses={setProjectStatuses} onNavigate={handleNavigate} />;
            case 'dashboard_hub':
                return <DashboardHubPage onNavigate={handleNavigate} projects={projects} users={users} calendars={calendars} initialModal={pageContext?.initialModal} />;
            case 'dashboard':
                return <ProjectDashboardPage projects={visibleProjectsForCurrentUser} users={users} calendars={calendars} onNavigate={handleNavigate} owningUnits={owningUnits} projectStatuses={projectStatuses} />;
            case 'action_dashboard':
                 return <ActionDashboardPage actions={visibleActionsForCurrentUser} users={users} onNavigate={handleNavigate} owningUnits={owningUnits} projectStatuses={projectStatuses} />;
            case 'project_dashboard_details':
                return <ProjectSpecificDashboardPage users={users} calendars={calendars} onNavigate={handleNavigate} progressUpdates={progressUpdates} actions={actions} pageContext={pageContext} />;
            case 'knowledge_management':
                return <KnowledgeManagementPage onNavigate={handleNavigate} knowledgeDocuments={knowledgeDocuments} onSave={handleSaveKnowledgeDoc} onDelete={handleDeleteKnowledgeDoc} />;
            case 'define_action':
                return <ActionDefinitionPage onNavigate={handleNavigate} onSaveAction={handleSaveAction} users={users} calendars={calendars} projects={projects} existingAction={pageContext?.action} pageContext={pageContext} setInfoModal={setInfoModal} owningUnits={owningUnits} />;
            case 'view_snapshot':
                return <ScheduleSnapshotPage 
                            pageContext={pageContext} 
                            onNavigate={handleNavigate} 
                            users={users}
                        />;
            default:
                return <div>Page not found</div>;
        }
    };

    return (
        <div className={`app-container ${language}`}>
            {currentUser && <Header user={currentUser} onLogout={handleLogout} />}
            <main>
                {renderPage()}
            </main>
            {currentUser && <Footer />}
            {infoModal && <InfoModal title={infoModal.title} message={infoModal.message} onClose={() => setInfoModal(null)} />}
            {approvalCommentModalState && (
                <ApprovalCommentModal 
                    title={t('registerMessage')}
                    onSave={handleSaveApprovalComment}
                    onClose={() => setApprovalCommentModalState(null)}
                />
            )}
        </div>
    );
};

export const App = () => {
    return (
        <LocalizationProvider>
            <AppContent />
        </LocalizationProvider>
    );
};