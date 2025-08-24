import React, { useState, useMemo, useEffect, useContext, useCallback, ChangeEvent, FormEvent, ReactElement, Fragment, useRef } from 'react';
import { LocalizationContext } from '../context';
import { 
    User, Project, ProjectRisk, ProjectStatusUpdate, ProjectDocument, ProjectActivity, KanbanTask, 
    ProgressUpdate, TranslationKey, KanbanStatus, ActionItem, WorkStatus, PlannedProgressType, ScheduleSnapshot, TaskPriority 
} from '../types';
import { getISODateString, calculateScheduleTreeAndProgress, formatDate } from '../utils';
import { ActivityDetailsModal, WBSModal, KanbanTaskModal, KanbanHistoryModal } from './Modals';
import { ProgressBar } from './Indicators';


export const ProjectActionsTab = ({ projectId, actions, users, onNavigate, isReadOnly = false }: {
    projectId: number;
    actions: ActionItem[];
    users: User[];
    onNavigate: (page: string, context: any) => void;
    isReadOnly?: boolean;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);

    const relatedActions = useMemo(() =>
        actions.filter(a => a.projectId === projectId)
    , [actions, projectId]);

    const workStatusTranslations: Record<WorkStatus, TranslationKey> = { 'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed' };

    return React.createElement("div", null,
        !isReadOnly && React.createElement("h4", null, t('relatedActions')),
        relatedActions.length === 0
            ? React.createElement("p", { style:{ marginTop: '1rem' } }, t('noActionsAssigned'))
            : React.createElement("div", { className: "table-responsive" },
                React.createElement("table", { className: "users-table" },
                    React.createElement("thead", null,
                        React.createElement("tr", null,
                            React.createElement("th", null, "#"),
                            React.createElement("th", null, t('actionTitleColumn')),
                            React.createElement("th", null, t('responsiblePerson')),
                            React.createElement("th", null, t('status')),
                            React.createElement("th", null, t('endDate')),
                            !isReadOnly && React.createElement("th", null, t('actions'))
                        )
                    ),
                    React.createElement("tbody", null,
                        relatedActions.map((action, index) => {
                            const responsibleUser = users.find(u => u.id === action.responsibleUserId);
                            return React.createElement("tr", { key: action.id },
                                React.createElement("td", null, index + 1),
                                React.createElement("td", null, action.title),
                                React.createElement("td", null, responsibleUser?.username || 'N/A'),
                                React.createElement("td", null, t(workStatusTranslations[action.status])),
                                React.createElement("td", null, formatDate(action.endDate)),
                                !isReadOnly && React.createElement("td", { className: "action-cell" },
                                    React.createElement("button", {
                                        onClick: () => onNavigate('define_action', { action }),
                                        className: "action-icon edit",
                                        "aria-label": t('edit')
                                    }, React.createElement("span", { className: "material-symbols-outlined" }, "edit"))
                                )
                            )
                        })
                    )
                )
            )
    );
};

export const ProjectTeamTab = ({ allUsers, teamMemberIds, onSaveTeam, isReadOnly = false }: { 
    allUsers: User[], 
    teamMemberIds: number[], 
    onSaveTeam: (ids: number[]) => void, 
    isReadOnly?: boolean 
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [localTeamIds, setLocalTeamIds] = useState(teamMemberIds);

    useEffect(() => {
        setLocalTeamIds(teamMemberIds);
    }, [teamMemberIds]);

    const teamMembers = useMemo(() => allUsers.filter(u => localTeamIds.includes(u.id)), [allUsers, localTeamIds]);
    const availableUsers = useMemo(() => allUsers.filter(u => !localTeamIds.includes(u.id) && u.isActive), [allUsers, localTeamIds]);

    const addUserToTeam = (userId: number) => {
        setLocalTeamIds(prev => [...prev, userId]);
    };

    const removeUserFromTeam = (userId: number) => {
        setLocalTeamIds(prev => prev.filter(id => id !== userId));
    };

    const handleSave = () => {
        onSaveTeam(localTeamIds);
    };

    if (isReadOnly) {
        return React.createElement("div", { className: "table-responsive" },
            React.createElement("table", { className: "users-table" },
                React.createElement("thead", null, React.createElement("tr", null,
                    React.createElement("th", null, "#"),
                    React.createElement("th", null, t('username')),
                    React.createElement("th", null, t('role'))
                )),
                React.createElement("tbody", null,
                    teamMembers.length > 0
                        ? teamMembers.map((user, index) => (
                            React.createElement("tr", { key: user.id },
                                React.createElement("td", null, index + 1),
                                React.createElement("td", null, user.username),
                                React.createElement("td", null, t(user.role === 'Admin' ? 'admin' : user.role === 'Project Manager' ? 'projectManagerRole' : 'projectTeamRole'))
                            )
                        ))
                        : React.createElement("tr", null, React.createElement("td", { colSpan: 3, style: { textAlign: 'center' } }, t('noTeamMembers')))
                )
            )
        );
    }

    return (
        React.createElement(Fragment, null,
            React.createElement("div", { className: "team-management-grid" },
                React.createElement("div", { className: "team-list-container" },
                    React.createElement("h4", null, t('availableUsers')),
                    React.createElement("ul", { className: "team-list" },
                        availableUsers.map(user => (
                            React.createElement("li", { key: user.id },
                                React.createElement("span", null, `${user.username} (${t(user.role === 'Admin' ? 'admin' : user.role === 'Project Manager' ? 'projectManagerRole' : 'projectTeamRole')})`),
                                React.createElement("button", { onClick: () => addUserToTeam(user.id), className: "add-team-member-btn", "aria-label": t('addUserToTeam', { user: user.username }) },
                                    React.createElement("span", { className: "material-symbols-outlined" }, "add_circle")
                                )
                            )
                        ))
                    )
                ),
                React.createElement("div", { className: "team-list-container" },
                    React.createElement("h4", null, t('projectTeamMembers')),
                    React.createElement("ul", { className: "team-list" },
                        teamMembers.length > 0
                            ? teamMembers.map(user => (
                                React.createElement("li", { key: user.id },
                                    React.createElement("span", null, `${user.username} (${t(user.role === 'Admin' ? 'admin' : user.role === 'Project Manager' ? 'projectManagerRole' : 'projectTeamRole')})`),
                                    React.createElement("button", { onClick: () => removeUserFromTeam(user.id), className: "action-icon remove-team-member-btn", "aria-label": t('removeUserFromTeam', { user: user.username }) },
                                        React.createElement("span", { className: "material-symbols-outlined" }, "remove_circle")
                                    )
                                )
                            ))
                            : React.createElement("li", { className: "empty-list-item" }, t('noTeamMembers'))
                    )
                )
            ),
            !isReadOnly && React.createElement("div", { style: { marginTop: '1.5rem', display: 'flex' } },
                React.createElement("button", { onClick: handleSave, className: "save-btn" },
                    React.createElement("span", { className: "material-symbols-outlined" }, "save"),
                    t('update')
                )
            )
        )
    );
};

export const ProjectRisksTab = ({ risks, onEdit, onDelete, isReadOnly = false }: { 
    risks: ProjectRisk[], 
    onEdit: (risk: ProjectRisk) => void,
    onDelete: (id: number) => void,
    isReadOnly?: boolean
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    
    return (
        React.createElement("div", null,
            !isReadOnly && React.createElement("div", { className: "tab-section-header" },
                React.createElement("h4", null, t('riskRegister'))
            ),
            React.createElement("table", { className: "tab-table" },
                React.createElement("thead", null,
                    React.createElement("tr", null,
                        React.createElement("th", null, "#"),
                        React.createElement("th", null, t('description')),
                        React.createElement("th", null, t('probability')),
                        React.createElement("th", null, t('impact')),
                        React.createElement("th", null, t('responsePlan')),
                        React.createElement("th", null, t('assignedTo')),
                        !isReadOnly && React.createElement("th", null, t('actions'))
                    )
                ),
                React.createElement("tbody", null,
                    risks.length > 0
                        ? risks.map((risk, index) => (
                            React.createElement("tr", { key: risk.id },
                                React.createElement("td", null, index + 1),
                                React.createElement("td", null, risk.description),
                                React.createElement("td", null, t(risk.probability.toLowerCase() as TranslationKey)),
                                React.createElement("td", null, t(risk.impact.toLowerCase() as TranslationKey)),
                                React.createElement("td", null, risk.responsePlan),
                                React.createElement("td", null, risk.assignedTo),
                                !isReadOnly && React.createElement("td", { className: "action-cell" },
                                    React.createElement("button", { onClick: () => onEdit(risk), className: "action-icon edit", "aria-label": t('editRisk') }, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                    React.createElement("button", { onClick: () => onDelete(risk.id), className: "action-icon delete", "aria-label": t('deleteRisk') }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                )
                            )
                        ))
                        : React.createElement("tr", null, React.createElement("td", { colSpan: isReadOnly ? 6 : 7, style: { textAlign: 'center' } }, t('noRisksDefined')))
                )
            )
        )
    );
};

export const ProjectStatusTab = ({ statusUpdates, onEdit, onDelete, isReadOnly = false }: { 
    statusUpdates: ProjectStatusUpdate[], 
    onEdit: (update: ProjectStatusUpdate) => void,
    onDelete: (id: number) => void,
    isReadOnly?: boolean
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    
    return (
        React.createElement("div", null,
            !isReadOnly && React.createElement("div", { className: "tab-section-header" },
                React.createElement("h4", null, t('projectStatus'))
            ),
            React.createElement("table", { className: "tab-table" },
                React.createElement("thead", null,
                    React.createElement("tr", null,
                        React.createElement("th", null, "#"),
                        React.createElement("th", null, t('startDate')),
                        React.createElement("th", null, t('description')),
                        !isReadOnly && React.createElement("th", null, t('actions'))
                    )
                ),
                React.createElement("tbody", null,
                    statusUpdates.length > 0
                        ? statusUpdates.map((update, index) => (
                            React.createElement("tr", { key: update.id },
                                React.createElement("td", null, index + 1),
                                React.createElement("td", null, formatDate(update.date)),
                                React.createElement("td", null, update.description),
                                !isReadOnly && React.createElement("td", { className: "action-cell" },
                                    React.createElement("button", { onClick: () => onEdit(update), className: "action-icon edit", "aria-label": t('edit') }, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                    React.createElement("button", { onClick: () => onDelete(update.id), className: "action-icon delete", "aria-label": t('delete') }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                )
                            )
                        ))
                        : React.createElement("tr", null, React.createElement("td", { colSpan: isReadOnly ? 3 : 4, style: { textAlign: 'center' } }, t('noStatusUpdates')))
                )
            )
        )
    );
};

export const ProjectDocumentsTab = ({ documents, onEdit, onDelete, isReadOnly = false }: { 
    documents: ProjectDocument[], 
    onEdit: (doc: ProjectDocument) => void,
    onDelete: (id: number) => void,
    isReadOnly?: boolean
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
   
    const docTypeTranslations: Record<ProjectDocument['type'], TranslationKey> = {
        Report: 'report',
        Letter: 'letter',
        'Meeting Minutes': 'meetingMinutes',
        Other: 'other'
    };

    return (
        React.createElement("div", null,
            !isReadOnly && React.createElement("div", { className: "tab-section-header" },
                React.createElement("h4", null, t('projectDocuments'))
            ),
            React.createElement("table", { className: "tab-table", style: { marginTop: '1rem' } },
                React.createElement("thead", null, React.createElement("tr", null,
                    React.createElement("th", null, "#"),
                    React.createElement("th", null, t('fileName')),
                    React.createElement("th", null, t('description')),
                    React.createElement("th", null, t('docType')),
                    !isReadOnly && React.createElement("th", null, t('actions'))
                )),
                React.createElement("tbody", null,
                    documents.length > 0
                        ? documents.map((doc, index) => (
                            React.createElement("tr", { key: doc.id },
                                React.createElement("td", null, index + 1),
                                React.createElement("td", null, doc.name),
                                React.createElement("td", null, doc.description),
                                React.createElement("td", null, t(docTypeTranslations[doc.type])),
                                !isReadOnly && React.createElement("td", { className: "action-cell" },
                                    React.createElement("button", { onClick: () => onEdit(doc), className: "action-icon edit", "aria-label": t('edit') }, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                    React.createElement("button", { onClick: () => onDelete(doc.id), className: "action-icon delete", "aria-label": t('delete') }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                )
                            )
                        ))
                        : React.createElement("tr", null, React.createElement("td", { colSpan: isReadOnly ? 4 : 5, style: { textAlign: 'center' } }, t('noDocuments')))
                )
            )
        )
    );
};

export const ProjectScheduleTab = ({ project, users, calendars, onUpdateSchedule }: { 
    project: Project, 
    users: User[], 
    calendars: any[], 
    onUpdateSchedule: (schedule: ProjectActivity[]) => void
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [localSchedule, setLocalSchedule] = useState<ProjectActivity[]>(project.schedule || []);
    const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({ "project-root": true });
    const [wbsModalOpen, setWbsModalOpen] = useState(false);
    const [detailsModalActivity, setDetailsModalActivity] = useState<ProjectActivity | null>(null);
    const lastWeightingType = useRef(project.weightingType);

    const teamMembers = useMemo(() => {
        const ids = project?.teamMemberIds || [];
        const assignableUsers = users.filter(u => ids.includes(u.id));
        return assignableUsers;
    }, [users, project?.teamMemberIds]);
    
    const projectCalendar = useMemo(() => {
        return calendars.find(c => c.id === project.calendarId) || calendars.find(c => c.isDefault)!;
    }, [calendars, project.calendarId]);
    
    const processedSchedule = useMemo(() => {
        const projectWithLocalSchedule = { ...project, schedule: localSchedule };
        const { rootNode } = calculateScheduleTreeAndProgress(projectWithLocalSchedule, projectCalendar, project.weightingType, project.plannedProgressType);
        return rootNode ? [rootNode] : [];
    }, [localSchedule, project, projectCalendar]);

    useEffect(() => {
        const scheduleChanged = JSON.stringify(localSchedule) !== JSON.stringify(project.schedule || []);
        if (scheduleChanged) {
            onUpdateSchedule(localSchedule);
        }
    }, [localSchedule, onUpdateSchedule, project.schedule]);
    
     useEffect(() => {
        setLocalSchedule(project.schedule || []);
    }, [project.schedule]);

    useEffect(() => {
        if (project.weightingType === lastWeightingType.current) return;
        lastWeightingType.current = project.weightingType;

        const projectWithCurrentState = { ...project, schedule: localSchedule };
        const { rootNode } = calculateScheduleTreeAndProgress(projectWithCurrentState, projectCalendar, project.weightingType, project.plannedProgressType);

        if (!rootNode) return;

        const processedActivitiesMap = new Map<string, ProjectActivity>();
        const flatten = (nodes: ProjectActivity[] | undefined) => {
            if (!nodes) return;
            nodes.forEach(node => {
                if(node.id !== 'project-root') {
                    processedActivitiesMap.set(node.id, node);
                }
                if (node.children) flatten(node.children);
            });
        };
        flatten(rootNode.children);
        
        const newSchedule = localSchedule.map(activity => {
            const processed = processedActivitiesMap.get(activity.id);
            if (processed && typeof processed.weight === 'number') {
                return { ...activity, weight: processed.weight };
            }
            return activity;
        });

        if (JSON.stringify(newSchedule) !== JSON.stringify(localSchedule)) {
            setLocalSchedule(newSchedule);
        }
    }, [project.weightingType, localSchedule, project, projectCalendar, project.plannedProgressType]);


    const handleUpdate = (id: string, field: keyof ProjectActivity, value: any) => {
        setLocalSchedule(prev => prev.map(act => act.id === id ? { ...act, [field]: value } : act));
    };

    const handleAddActivity = (parentId: string | null) => {
        const newActivity: ProjectActivity = {
            id: `task-${Date.now()}`,
            name: t('newActivity'),
            duration: 1,
            prerequisiteId: null,
            weight: 0,
            assignedToId: null,
            actualProgress: 0,
            parentId: parentId,
            cost: 0,
            manHour: 0,
            importance: 'Medium',
            complexity: 'Medium',
            lag: 0,
            prerequisiteType: 'FS',
            approver1Id: project.projectManagerId,
            approver2Id: null,
            approver3Id: null,
        };
        setLocalSchedule(prev => [...prev, newActivity]);
        if (parentId) {
            setExpandedRows(prev => ({ ...prev, [parentId]: true }));
        }
    };

    const handleDeleteActivity = (id: string) => {
        if (!window.confirm(t('confirmActivityDelete'))) return;
        
        const idsToDelete = new Set<string>([id]);
        const queue = [id];
        
        while(queue.length > 0) {
            const currentId = queue.shift()!;
            localSchedule.forEach(act => {
                if(act.parentId === currentId) {
                    idsToDelete.add(act.id);
                    queue.push(act.id);
                }
            });
        }
        
        setLocalSchedule(prev => prev.filter(act => !idsToDelete.has(act.id)));
    };
    
    const handleSaveActivityDetails = (updatedActivity: ProjectActivity) => {
        setLocalSchedule(prev => prev.map(act => (act.id === updatedActivity.id ? { ...act, ...updatedActivity } : act)));
        setDetailsModalActivity(null);
    };
    
    const flatProcessedSchedule = useMemo(() => {
        const list: ProjectActivity[] = [];
        const dive = (nodes: ProjectActivity[]) => {
            nodes.forEach(node => {
                list.push(node);
                if (node.children) dive(node.children);
            });
        };
        dive(processedSchedule);
        return list;
    }, [processedSchedule]);
    
    const activityForModal = useMemo(() => {
        if (!detailsModalActivity) return null;
        return flatProcessedSchedule.find(a => a.id === detailsModalActivity.id);
    }, [detailsModalActivity, flatProcessedSchedule]);


    const toggleRow = (id: string) => setExpandedRows(prev => ({...prev, [id]: !prev[id]}));
    
    const renderTaskRows = (tasks: ProjectActivity[], level: number): ReactElement[] => {
        return tasks.flatMap(task => {
            const isExpanded = !!expandedRows[task.id];
            
            const rows: ReactElement[] = [React.createElement("tr", { key: task.id, className: `task-row ${task.isParent ? 'parent-task summary-row' : 'child-task'}` },
                React.createElement("td", { style: { paddingInlineStart: `${level * 20 + 10}px` } },
                    React.createElement("div", { className: "task-name-cell" },
                        task.isParent && React.createElement("button", { className: "expand-collapse-icon", onClick: () => toggleRow(task.id) },
                            React.createElement("span", { className: "material-symbols-outlined" }, isExpanded ? 'expand_more' : 'chevron_right')
                        ),
                        task.id === 'project-root' ? React.createElement("strong", null, task.name) : React.createElement("input", { type: "text", value: task.name, onChange: (e: ChangeEvent<HTMLInputElement>) => handleUpdate(task.id, 'name', e.target.value) })
                    )
                ),
                React.createElement("td", null,
                    task.id !== 'project-root' && !task.isParent ? 
                       React.createElement("input", { type: "number", min: 1, value: task.duration, onChange: (e: ChangeEvent<HTMLInputElement>) => handleUpdate(task.id, 'duration', parseInt(e.target.value) || 1), className: "short-input" }) 
                       : (task.duration || 0)
                ),
                React.createElement("td", null, task.startDate ? formatDate(task.startDate) : ''),
                React.createElement("td", null, task.endDate ? formatDate(task.endDate) : ''),
                React.createElement("td", null,
                    task.id !== 'project-root' && !task.isParent && project.weightingType === 'manual' ?
                        React.createElement("input", { type: "number", min: 0, max: 100, value: task.weight, onChange: (e: ChangeEvent<HTMLInputElement>) => handleUpdate(task.id, 'weight', parseInt(e.target.value) || 0), className: "weight-input" })
                        : Math.round(task.weight || 0)
                ),
                React.createElement("td", null,
                    task.id !== 'project-root' && !task.isParent && React.createElement("select", { value: task.assignedToId || '', onChange: (e: ChangeEvent<HTMLSelectElement>) => handleUpdate(task.id, 'assignedToId', parseInt(e.target.value) || null) },
                        React.createElement("option", { value: "" }, "-"),
                        teamMembers.map(m => React.createElement("option", { key: m.id, value: m.id }, m.username))
                    )
                ),
                React.createElement("td", null, React.createElement(ProgressBar, { value: task.plannedProgress || 0, type: 'planned' })),
                React.createElement("td", null, React.createElement(ProgressBar, { value: task.actualProgress, type: 'actual' })),
                React.createElement("td", { className: "action-cell" },
                     task.id !== 'project-root' && React.createElement(Fragment, null,
                        React.createElement("button", { onClick: () => setDetailsModalActivity(task), className: "action-icon", title: t('activityDetails') }, React.createElement("span", { className: "material-symbols-outlined" }, "info")),
                        React.createElement("button", { onClick: () => handleAddActivity(task.id), className: "action-icon add-sub-item-icon", title: t('addSubActivity') }, React.createElement("span", { className: "material-symbols-outlined" }, "add_task")),
                        React.createElement("button", { onClick: () => handleDeleteActivity(task.id), className: "action-icon delete", title: t('deleteActivity') }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                     )
                )
            )];
            if(isExpanded && task.children) {
                rows.push(...renderTaskRows(task.children, level + 1));
            }
            return rows;
        });
    };
    
    return (
        React.createElement("div", null,
            activityForModal && React.createElement(ActivityDetailsModal, {
                activity: activityForModal,
                allActivities: flatProcessedSchedule,
                onSave: handleSaveActivityDetails,
                onClose: () => setDetailsModalActivity(null),
                users: users
            }),
            wbsModalOpen && processedSchedule[0] && React.createElement(WBSModal, { 
                root: processedSchedule[0], 
                onClose: () => setWbsModalOpen(false),
                onNodeClick: (activity) => {
                    setDetailsModalActivity(activity);
                    setWbsModalOpen(false);
                }
            }),
            React.createElement("div", { className: "schedule-toolbar" },
                React.createElement("div", { className: "toolbar-actions-left" },
                    React.createElement("button", { className: "action-button", onClick: () => handleAddActivity(null), title: t('createMainActivity'), style: { padding: '0.6rem' } }, 
                        React.createElement("span", { className: "material-symbols-outlined" }, "playlist_add")
                    ),
                    React.createElement("button", { className: "action-button", onClick: () => setWbsModalOpen(true), title: t('wbs'), style: { padding: '0.6rem' } }, 
                        React.createElement("span", { className: "material-symbols-outlined" }, "toc")
                    )
                )
            ),
            React.createElement("div", { className: "schedule-table-container" },
                React.createElement("table", { className: "schedule-table" },
                    React.createElement("thead", null,
                        React.createElement("tr", null,
                            React.createElement("th", { className: "th-name" }, t('activityName')),
                            React.createElement("th", { className: "th-short" }, t('durationDays')),
                            React.createElement("th", { className: "th-date" }, t('startDate')),
                            React.createElement("th", { className: "th-date" }, t('endDate')),
                            React.createElement("th", { className: "th-weight" }, t('weight')),
                            React.createElement("th", { className: "th-assign" }, t('assignedTo')),
                            React.createElement("th", { className: "th-progress" }, t('plannedPercent')),
                            React.createElement("th", { className: "th-progress" }, t('actualPercent')),
                            React.createElement("th", { className: "th-actions" }, t('actions'))
                        )
                    ),
                    React.createElement("tbody", null,
                        processedSchedule.length > 0 && renderTaskRows(processedSchedule, 0)
                    )
                )
            )
        )
    );
};

export const ProjectKanbanTab = ({ project, users, onUpdateTasks, progressUpdates, onAddKanbanStatusUpdate, isReadOnly = false }: { 
    project: Project, 
    users: User[], 
    onUpdateTasks: (tasks: KanbanTask[]) => void,
    progressUpdates: ProgressUpdate[],
    onAddKanbanStatusUpdate?: (projectId: number, taskId: number, newStatus: KanbanStatus, comment: string) => void,
    isReadOnly?: boolean
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Partial<KanbanTask> | null>(null);
    const [historyModalInfo, setHistoryModalInfo] = useState<{ taskId: number; projectId: number } | null>(null);


    const teamMembers = useMemo(() => {
        const ids = project?.teamMemberIds || [];
        const projectManagerId = project?.projectManagerId;
        const assignableUsers = users.filter(u => 
            ids.includes(u.id) || 
            u.id === projectManagerId ||
            u.role === 'Admin'
        );
        return Array.from(new Map(assignableUsers.map(item => [item['id'], item])).values());
    }, [users, project.teamMemberIds, project.projectManagerId]);

    const handleAddTask = (status: KanbanStatus) => {
        if (isReadOnly) return;
        setEditingTask({ status: status, priority: 'Medium', sprintNumber: 1, approver1Id: project.projectManagerId, approver2Id: null, approver3Id: null });
        setIsModalOpen(true);
    };

    const handleEditTask = (task: KanbanTask) => {
        setEditingTask(task);
        setIsModalOpen(true);
    };

    const handleDeleteTask = (taskId: number) => {
        if(window.confirm(t('confirmTaskDelete'))) {
            const updatedTasks = (project.kanbanTasks || []).filter(t => t.id !== taskId);
            onUpdateTasks(updatedTasks);
        }
    };
    
    const handleSaveTask = (taskData: KanbanTask) => {
        let updatedTasks;
        if(taskData.id) { 
            updatedTasks = (project.kanbanTasks || []).map(t => t.id === taskData.id ? taskData : t);
        } else {
            updatedTasks = [...(project.kanbanTasks || []), {...taskData, id: Date.now() }];
        }
        onUpdateTasks(updatedTasks);
        setIsModalOpen(false);
        setEditingTask(null);
    };

    const handleSendForApproval = (taskId: number) => {
        if (onAddKanbanStatusUpdate) {
            onAddKanbanStatusUpdate(project.id, taskId, 'Doing', t('sendForApproval'));
        }
    };

    const columns: KanbanStatus[] = ['To-Do', 'Doing', 'Done'];
    const columnTranslations: Record<KanbanStatus, TranslationKey> = {
        'To-Do': 'toDo',
        'Doing': 'doing',
        'Done': 'done'
    };
    const tasks = project.kanbanTasks || [];

    return (
        React.createElement("div", null,
            React.createElement(KanbanTaskModal, {
                isOpen: isModalOpen,
                onClose: () => setIsModalOpen(false),
                onSave: handleSaveTask,
                task: editingTask,
                teamMembers: teamMembers,
                sprintCount: project.sprintCount || 1
            }),
             historyModalInfo && React.createElement(KanbanHistoryModal, {
                taskId: historyModalInfo.taskId,
                projectId: historyModalInfo.projectId,
                users: users,
                progressUpdates: progressUpdates,
                onClose: () => setHistoryModalInfo(null),
                projects: [project]
            }),
            React.createElement("div", { className: "kanban-board" },
                columns.map(columnStatus => (
                    React.createElement("div", { key: columnStatus, className: "kanban-column" },
                        React.createElement("div", { className: "kanban-column-header" },
                            React.createElement("h3", { className: "kanban-column-title" }, t(columnTranslations[columnStatus])),
                             !isReadOnly && columnStatus === 'To-Do' && (
                                React.createElement("button", { onClick: () => handleAddTask(columnStatus), className: "add-task-btn", "aria-label": t('addTaskTo', { status: t(columnTranslations[columnStatus]) }) },
                                    React.createElement("span", { className: "material-symbols-outlined" }, "add")
                                )
                            )
                        ),
                        React.createElement("div", { className: "kanban-cards" },
                            tasks.filter(t => t.status === columnStatus).map(task => {
                                const isPending = progressUpdates.some(up => up.taskId === task.id && up.status === 'Pending Approval');
                                return React.createElement("div", { key: task.id, className: `kanban-card priority-${task.priority.toLowerCase()}` },
                                    React.createElement("div", { className: "kanban-card-header" },
                                        React.createElement("p", { className: "kanban-card-desc" }, task.description),
                                        !isReadOnly && React.createElement("div", { className: "kanban-card-actions" },
                                            React.createElement("button", { onClick: () => setHistoryModalInfo({ taskId: task.id, projectId: project.id }), className: "action-icon history", title: t('history') }, 
                                                React.createElement("span", { className: "material-symbols-outlined" }, "history")
                                            ),
                                            React.createElement("button", { onClick: () => handleEditTask(task), className: "action-icon edit", title: isPending ? t('updateAlreadyPending') : t('edit'), disabled: isPending || isReadOnly }, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                            React.createElement("button", { onClick: () => handleDeleteTask(task.id), className: "action-icon delete", title: isPending ? t('updateAlreadyPending') : t('delete'), disabled: isPending || isReadOnly }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                        )
                                    ),
                                    React.createElement("div", { className: "kanban-card-footer" },
                                        React.createElement("div", { className: "kanban-card-detail", title: t('dueDate') },
                                            React.createElement("span", { className: "material-symbols-outlined" }, "event"),
                                            React.createElement("span", null, task.dueDate || 'N/A')
                                        ),
                                        React.createElement("div", { className: "kanban-card-detail", title: t('assignedTo') },
                                            React.createElement("span", { className: "material-symbols-outlined" }, "person"),
                                            React.createElement("span", null, users.find(u => u.id === task.assignedToId)?.username || 'N/A')
                                        )
                                    ),
                                     isPending && (
                                        React.createElement("div", { className: "kanban-card-pending-tag" },
                                            React.createElement("span", { className: "status-badge status-pending" }, t('pendingApproval'))
                                        )
                                    )
                                )
                            }),
                             tasks.filter(t => t.status === columnStatus).length === 0 && (
                                React.createElement("div", { className: "kanban-card-placeholder" }, t('noTasksHere'))
                            )
                        )
                    )
                ))
            )
        )
    );
};

export const ProjectSprintsTab = ({ project, users }: { 
    project: Project, 
    users: User[] 
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [expandedSprints, setExpandedSprints] = useState<Record<string, boolean>>({});

    const sprints = useMemo(() => {
        const sprintMap: Record<number, KanbanTask[]> = {};
        const backlog: KanbanTask[] = [];

        (project.kanbanTasks || []).forEach(task => {
            const sprintNum = task.sprintNumber;
            if (sprintNum && sprintNum > 0) {
                if (!sprintMap[sprintNum]) {
                    sprintMap[sprintNum] = [];
                }
                sprintMap[sprintNum].push(task);
            } else {
                backlog.push(task);
            }
        });

        const sortedSprints = Object.entries(sprintMap).sort(([a], [b]) => Number(a) - Number(b));
        if (backlog.length > 0) {
            sortedSprints.unshift(["0", backlog]); // 0 represents the backlog
        }

        return sortedSprints;
    }, [project.kanbanTasks]);

    const toggleSprint = (sprintNum: string) => {
        setExpandedSprints(prev => ({ ...prev, [sprintNum]: !prev[sprintNum] }));
    };

    const taskPriorityTranslations: Record<TaskPriority, TranslationKey> = { 'Low': 'low', 'Medium': 'medium', 'High': 'high' };
    const kanbanStatusTranslations: Record<KanbanStatus, TranslationKey> = { 'To-Do': 'toDo', 'Doing': 'doing', 'Done': 'done' };

    return React.createElement("div", { className: "sprints-container" },
        sprints.length > 0 ? sprints.map(([sprintNum, tasks]) => {
            const isExpanded = !!expandedSprints[sprintNum];
            return React.createElement("div", { key: sprintNum, className: "sprint-group" },
                React.createElement("h4", {
                    className: "subgroup-header",
                    onClick: () => toggleSprint(sprintNum)
                },
                    React.createElement("span", { className: "material-symbols-outlined" }, isExpanded ? 'expand_less' : 'expand_more'),
                    Number(sprintNum) > 0 ? `${t('sprintNumber')} ${sprintNum}` : t('unassigned')
                ),
                isExpanded && React.createElement("div", { className: "table-responsive" },
                    React.createElement("table", { className: "tab-table" },
                        React.createElement("thead", null, React.createElement("tr", null,
                            React.createElement("th", null, t('kanbanDesc')),
                            React.createElement("th", null, t('assignedTo')),
                            React.createElement("th", null, t('importance')),
                            React.createElement("th", null, t('status')),
                            React.createElement("th", null, t('dueDate'))
                        )),
                        React.createElement("tbody", null,
                            tasks.map(task => {
                                const assignee = users.find(u => u.id === task.assignedToId);
                                return React.createElement("tr", { key: task.id },
                                    React.createElement("td", null, task.description),
                                    React.createElement("td", null, assignee?.username || t('unassigned')),
                                    React.createElement("td", null, t(taskPriorityTranslations[task.priority])),
                                    React.createElement("td", null, t(kanbanStatusTranslations[task.status])),
                                    React.createElement("td", null, task.dueDate)
                                );
                            })
                        )
                    )
                )
            )
        }) : React.createElement("p", null, t('noTasksHere'))
    );
};

export const ProjectSettingsTab = ({ 
    project,
    onSaveSettings,
    scheduleSnapshots, 
    onSaveSnapshot, 
    onDeleteSnapshot, 
    onViewSnapshot
}: {
    project: Project,
    onSaveSettings: (settings: Partial<Project>) => void,
    scheduleSnapshots: ScheduleSnapshot[],
    onSaveSnapshot: (name: string, type: 'Baseline' | 'Progress Information') => void,
    onDeleteSnapshot: (id: number) => void,
    onViewSnapshot: (snapshot: ScheduleSnapshot) => void
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [snapshotName, setSnapshotName] = useState('');
    const [snapshotType, setSnapshotType] = useState<'Baseline' | 'Progress Information'>('Baseline');
    const [localWeightingType, setLocalWeightingType] = useState(project.weightingType || 'manual');
    const [localPlannedProgressType, setLocalPlannedProgressType] = useState(project.plannedProgressType || 'continuous');
    const [timeWeightFactor, setTimeWeightFactor] = useState(project.timeWeightFactor || 34);
    const [costWeightFactor, setCostWeightFactor] = useState(project.costWeightFactor || 33);
    const [complexityWeightFactor, setComplexityWeightFactor] = useState(project.complexityWeightFactor || 33);

    useEffect(() => {
        setLocalWeightingType(project.weightingType || 'manual');
        setLocalPlannedProgressType(project.plannedProgressType || 'continuous');
        setTimeWeightFactor(project.timeWeightFactor || 34);
        setCostWeightFactor(project.costWeightFactor || 33);
        setComplexityWeightFactor(project.complexityWeightFactor || 33);
    }, [project]);
    
    const totalWeightFactor = timeWeightFactor + costWeightFactor + complexityWeightFactor;

    const handleSave = () => {
        if (localWeightingType === 'combined' && totalWeightFactor !== 100) {
            alert(t('weightFactorsMustSum100'));
            return;
        }
        onSaveSettings({ 
            weightingType: localWeightingType, 
            plannedProgressType: localPlannedProgressType,
            timeWeightFactor,
            costWeightFactor,
            complexityWeightFactor,
        });
    };

    const handleSaveSnapshotClick = () => {
        onSaveSnapshot(snapshotName, snapshotType);
        setSnapshotName('');
    };

    return React.createElement("div", { className: "project-settings-tab" },
        React.createElement("div", { className: "form-section" },
            React.createElement("h4", null, t('projectSettings')),
            React.createElement("div", { className: "settings-form" },
                React.createElement("div", { className: "settings-grid-2col" },
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "weightingType" }, t('weightingType')),
                        React.createElement("select", { id: "weightingType", value: localWeightingType, onChange: (e: ChangeEvent<HTMLSelectElement>) => setLocalWeightingType(e.target.value as any) },
                            React.createElement("option", { value: "manual" }, t('manual')),
                            React.createElement("option", { value: "time-based" }, t('timeBased')),
                            React.createElement("option", { value: "cost-based" }, t('costBased')),
                            React.createElement("option", { value: "complexity-based" }, t('complexityBased')),
                            React.createElement("option", { value: "combined" }, t('combined'))
                        )
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "plannedProgressCalculation" }, t('plannedProgressCalculation')),
                        React.createElement("select", { id: "plannedProgressCalculation", value: localPlannedProgressType, onChange: (e: ChangeEvent<HTMLSelectElement>) => setLocalPlannedProgressType(e.target.value as any) },
                            React.createElement("option", { value: "continuous" }, t('continuousTime')),
                            React.createElement("option", { value: "zero-hundred" }, t('zeroHundred'))
                        )
                    )
                ),
                localWeightingType === 'combined' && React.createElement("div", { className: "combined-weight-factors" },
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "timeWeightFactor" }, t('timeWeightFactor')),
                        React.createElement("input", { type: "number", id: "timeWeightFactor", value: timeWeightFactor, onChange: (e) => setTimeWeightFactor(Number(e.target.value)), min: "0", max: "100" })
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "costWeightFactor" }, t('costWeightFactor')),
                        React.createElement("input", { type: "number", id: "costWeightFactor", value: costWeightFactor, onChange: (e) => setCostWeightFactor(Number(e.target.value)), min: "0", max: "100" })
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "complexityWeightFactor" }, t('complexityWeightFactor')),
                        React.createElement("input", { type: "number", id: "complexityWeightFactor", value: complexityWeightFactor, onChange: (e) => setComplexityWeightFactor(Number(e.target.value)), min: "0", max: "100" })
                    ),
                    React.createElement("div", { className: `combined-weight-factors-total ${totalWeightFactor !== 100 ? 'error' : ''}` }, `${t('totalWeight')}: ${totalWeightFactor}%`)
                )
            ),
            React.createElement("button", { onClick: handleSave, className: "save-btn" }, t('save'))
        ),
        React.createElement("div", { className: "form-section" },
            React.createElement("h4", null, t('saveProgressInformation')),
            React.createElement("div", { className: "inline-form snapshot-form" },
                 React.createElement("input", { type: "text", value: snapshotName, onChange: (e: ChangeEvent<HTMLInputElement>) => setSnapshotName(e.target.value), placeholder: t('snapshotName'), "aria-label": t('snapshotName') }),
                 React.createElement("select", { value: snapshotType, onChange: (e: ChangeEvent<HTMLSelectElement>) => setSnapshotType(e.target.value as any) },
                    React.createElement("option", { value: "Baseline" }, t('baseline')),
                    React.createElement("option", { value: "Progress Information" }, t('progressInfo'))
                 ),
                 React.createElement("button", { onClick: handleSaveSnapshotClick, className: "action-button" }, t('save'))
            ),
            React.createElement("h4", { style: { marginTop: '1.5rem' } }, t('savedSnapshots')),
            scheduleSnapshots.length === 0 ? React.createElement("p", null, t('noSnapshotsSaved')) : (
                React.createElement("div", { className: "table-responsive" },
                    React.createElement("table", { className: "users-table" },
                        React.createElement("thead", null, React.createElement("tr", null,
                            React.createElement("th", null, t('snapshotName')),
                            React.createElement("th", null, t('snapshotType')),
                            React.createElement("th", null, t('snapshotDate')),
                            React.createElement("th", null, t('actions'))
                        )),
                        React.createElement("tbody", null,
                            scheduleSnapshots.map(snapshot => (
                                React.createElement("tr", { key: snapshot.id },
                                    React.createElement("td", null, snapshot.name),
                                    React.createElement("td", null, t(snapshot.type === 'Baseline' ? 'baseline' : 'progressInfo')),
                                    React.createElement("td", null, formatDate(snapshot.date)),
                                    React.createElement("td", { className: "action-cell" },
                                        React.createElement("button", { onClick: () => onViewSnapshot(snapshot), className: "action-icon view", title: t('viewSnapshot') }, React.createElement("span", { className: "material-symbols-outlined" }, "visibility")),
                                        React.createElement("button", { onClick: () => onDeleteSnapshot(snapshot.id), className: "action-icon delete", title: t('delete') }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                    )
                                )
                            ))
                        )
                    )
                )
            )
        )
    );
};