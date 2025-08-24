import React, { useState, useContext, useEffect, useMemo, FormEvent, ChangeEvent, ReactElement, Fragment } from 'react';
import { LocalizationContext } from '../context';
import { 
    User, Project, ProjectActivity, KanbanTask, ProgressUpdate, EnrichedTask, KanbanStatus,
    UserRole, TranslationKey, ProgressUpdateStatus, TaskPriority, EnrichedKanbanTask,
    ActionItem, WorkStatus, Delegation
} from '../types';
import { 
    UserEditModal, TaskSubmissionModal, ActivityHistoryModal, KanbanStatusUpdateModal, KanbanHistoryModal, ProjectHistoryModal,
    ActionStatusUpdateModal, ActionHistoryModal, ApprovalHistoryModal, DelegationModal, MyDelegationsModal
} from '../components/Modals';
import { formatDate } from '../utils';
import { ProgressBar } from '../components/Indicators';

// --- UserManagementPage ---
export const UserManagementPage = ({ users, setUsers, onNavigate }: { users: User[], setUsers: React.Dispatch<React.SetStateAction<User[]>>, onNavigate: (page: string) => void }): ReactElement => {
  const { t } = useContext(LocalizationContext);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Project Team');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const backIcon = 'arrow_back';

  const handleAddUser = (e: FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      alert(t('usernameRequired'));
      return;
    }
    if (users.some(user => user.username.toLowerCase() === username.toLowerCase())) {
      alert(t('usernameExists'));
      return;
    }
    const newUser: User = {
      id: Date.now(),
      username,
      password,
      role,
      isActive: true,
    };
    setUsers(prev => [...prev, newUser]);
    setUsername('');
    setPassword('');
    setRole('Project Team');
  };
  
  const handleDeleteUser = (userId: number) => {
    if (window.confirm(t('confirmUserDelete'))) {
        setUsers(prev => prev.filter(user => user.id !== userId));
    }
  };

  const handleToggleStatus = (userId: number) => {
    setUsers(prev => prev.map(user => 
      user.id === userId ? { ...user, isActive: !user.isActive } : user
    ));
  };

  const handleEditUserClick = (userToEdit: User) => {
    setEditingUser(userToEdit);
    setIsEditModalOpen(true);
  };
  
  const handleUpdateUser = (updatedUser: User) => {
    if (users.some(u => u.id !== updatedUser.id && u.username.toLowerCase() === updatedUser.username.toLowerCase())) {
        alert(t('usernameExists'));
        return;
    }
    
    setUsers(prev => prev.map(u => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u)));
    setIsEditModalOpen(false);
    setEditingUser(null);
  };
  
  const roleTranslations: Record<UserRole, TranslationKey> = {
      Admin: 'admin',
      'Project Manager': 'projectManagerRole',
      'Project Team': 'projectTeamRole'
  };

  return (
    React.createElement(Fragment, null,
      React.createElement(UserEditModal, { 
        isOpen: isEditModalOpen,
        onClose: () => setIsEditModalOpen(false),
        onSave: handleUpdateUser,
        user: editingUser
      }),
      React.createElement("div", { className: "content-container" },
        React.createElement("div", { className: "page-header" },
          React.createElement("h2", null, t('userManagement')),
          React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
            React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
            t('backToMenu')
          )
        ),
        React.createElement("div", { className: "form-section" },
          React.createElement("h3", null, t('createUser')),
          React.createElement("form", { onSubmit: handleAddUser, className: "user-form" },
            React.createElement("div", { className: "form-group" },
              React.createElement("label", { htmlFor: "username" }, t('username') + '*'),
              React.createElement("input", { type: "text", id: "username", value: username, onChange: (e: ChangeEvent<HTMLInputElement>) => setUsername(e.target.value), required: true })
            ),
            React.createElement("div", { className: "form-group" },
              React.createElement("label", { htmlFor: "password" }, t('password') + '*'),
              React.createElement("input", { type: "password", id: "password", value: password, onChange: (e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value), required: true })
            ),
            React.createElement("div", { className: "form-group" },
              React.createElement("label", { htmlFor: "role" }, t('role')),
              React.createElement("select", { id: "role", value: role, onChange: (e: ChangeEvent<HTMLSelectElement>) => setRole(e.target.value as UserRole) },
                React.createElement("option", { value: "Admin" }, t('admin')),
                React.createElement("option", { value: "Project Manager" }, t('projectManagerRole')),
                React.createElement("option", { value: "Project Team" }, t('projectTeamRole'))
              )
            ),
            React.createElement("button", { type: "submit", className: "add-user-btn" },
              React.createElement("span", { className: "material-symbols-outlined" }, "person_add"),
              t('addUser')
            )
          )
        ),
        React.createElement("div", { className: "list-section" },
          React.createElement("h3", null, t('existingUsers')),
          React.createElement("div", { className: "table-responsive" },
            React.createElement("table", { className: "users-table" },
              React.createElement("thead", null,
                React.createElement("tr", null,
                  React.createElement("th", null, t('username')),
                  React.createElement("th", null, t('role')),
                  React.createElement("th", null, t('status')),
                  React.createElement("th", null, t('actions'))
                )
              ),
              React.createElement("tbody", null,
                users.map(user => (
                  React.createElement("tr", { key: user.id, className: !user.isActive ? 'inactive' : '' },
                    React.createElement("td", null, user.username),
                    React.createElement("td", null, t(roleTranslations[user.role])),
                    React.createElement("td", null, user.isActive ? t('active') : t('inactive')),
                    React.createElement("td", { className: "action-cell" },
                      React.createElement("button", { onClick: () => handleEditUserClick(user), className: "action-icon edit", "aria-label": t('editUser') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                      React.createElement("button", { onClick: () => handleToggleStatus(user.id), className: `action-icon ${user.isActive ? 'deactivate' : 'activate'}`, "aria-label": t('toggleUserStatus') } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, user.isActive ? 'toggle_off' : 'toggle_on')
                      ),
                      React.createElement("button", { onClick: () => handleDeleteUser(user.id), className: "action-icon delete", "aria-label": t('deleteUser') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                    )
                  )
                ))
              )
            )
          )
        )
      )
    )
  );
};

// --- TaskCenterPage ---
export const TaskCenterPage = ({ projects, actions, users, currentUser, progressUpdates, onAddProgressUpdate, onAddKanbanStatusUpdate, onAddActionStatusUpdate, onNavigate, allProcessedActivities, delegations, onDelegateTask, onDeactivateDelegation }: { 
    projects: Project[], 
    actions: ActionItem[],
    users: User[], 
    currentUser: User, 
    progressUpdates: ProgressUpdate[], 
    calendars: any[],
    onAddProgressUpdate: (projectId: number, activityId: string, progress: number, submissionComment: string, documentName?: string) => void,
    onAddKanbanStatusUpdate: (projectId: number, taskId: number, newStatus: KanbanStatus, comment: string) => void,
    onAddActionStatusUpdate: (actionId: number, newStatus: WorkStatus, currentStatus: WorkStatus, comment: string) => void,
    onNavigate: (page: string) => void,
    allProcessedActivities: Map<string, ProjectActivity>,
    delegations: Delegation[],
    onDelegateTask: (type: 'waterfall' | 'agile' | 'action', itemId: string | number, projectId: number | undefined, delegateeId: number) => void,
    onDeactivateDelegation: (delegationId: number) => void
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ waterfall: true, agile: true, actions: true });
    
    // Waterfall state
    const [progressValues, setProgressValues] = useState<Record<string, number>>({});
    const [submissionModalTask, setSubmissionModalTask] = useState<EnrichedTask | null>(null);
    const [historyModalInfo, setHistoryModalInfo] = useState<{type: 'activity', id: string, projectId: number} | null>(null);

    // Agile state
    const [statusUpdateModalTask, setStatusUpdateModalTask] = useState<EnrichedKanbanTask | null>(null);
    const [kanbanHistoryModalInfo, setKanbanHistoryModalInfo] = useState<{ taskId: number, projectId: number } | null>(null);
    
    // Action state
    const [actionStatusUpdateModal, setActionStatusUpdateModal] = useState<ActionItem | null>(null);
    const [actionHistoryModalId, setActionHistoryModalId] = useState<number | null>(null);
    
    // Delegation state
    const [delegationModalTask, setDelegationModalTask] = useState<{type: 'waterfall' | 'agile' | 'action', item: EnrichedTask | EnrichedKanbanTask | ActionItem} | null>(null);
    const [isMyDelegationsModalOpen, setIsMyDelegationsModalOpen] = useState<boolean>(false);

    const backIcon = 'arrow_back';

    const myWaterfallTasks = useMemo(() => {
        const tasks: EnrichedTask[] = [];
        projects
        .filter(p => p.approvalStatus === 'Approved' && p.type === 'waterfall')
        .forEach(p => {
            if (p.schedule) {
                const activityMap = new Map(p.schedule.map(a => [a.id, a]));
                p.schedule.forEach(a => {
                    const processedActivity = allProcessedActivities.get(a.id);
                    if (a.assignedToId === currentUser.id && !processedActivity?.isParent) {
                        const approver = users.find(u => u.id === a.approver1Id);
                        const parent = a.parentId ? activityMap.get(a.parentId) : null;
                        const existingUpdate = progressUpdates.find(up => up.projectId === p.id && up.activityId === a.id && up.status === 'Pending Approval');
                        
                        tasks.push({
                            ...(processedActivity || a),
                            projectName: p.name,
                            projectId: p.id,
                            parentActivityName: parent?.name || '-',
                            approverName: approver?.username || 'N/A',
                            submissionStatus: existingUpdate ? existingUpdate.status : 'Unsubmitted',
                            reviewComment: existingUpdate?.reviewComment,
                        });
                    }
                });
            }
        });
        return tasks.reduce((acc, task) => {
            const key = task.projectId;
            if (!acc[key]) acc[key] = { name: task.projectName, tasks: [] };
            acc[key].tasks.push(task);
            return acc;
        }, {} as Record<number, { name: string, tasks: EnrichedTask[] }>);
    }, [projects, currentUser.id, users, progressUpdates, allProcessedActivities]);

     const myAgileTasks = useMemo(() => {
        const tasks: EnrichedKanbanTask[] = [];
        projects
            .filter(p => p.approvalStatus === 'Approved' && p.type === 'agile')
            .forEach(p => {
                if (p.kanbanTasks) {
                    p.kanbanTasks.forEach(task => {
                        if (task.assignedToId === currentUser.id) {
                            const existingUpdate = progressUpdates.find(up => up.projectId === p.id && up.taskId === task.id && up.status === 'Pending Approval');
                            const approver = users.find(u => u.id === task.approver1Id);
                            tasks.push({
                                ...task,
                                projectName: p.name,
                                projectId: p.id,
                                approverName: approver?.username || 'N/A',
                                submissionStatus: existingUpdate ? existingUpdate.status : 'Unsubmitted',
                                reviewComment: existingUpdate?.reviewComment,
                            });
                        }
                    });
                }
            });

        return tasks.reduce((acc, task) => {
            const key = task.projectId;
            if (!acc[key]) acc[key] = { name: task.projectName, tasks: [] };
            acc[key].tasks.push(task);
            return acc;
        }, {} as Record<number, { name: string, tasks: EnrichedKanbanTask[] }>);
    }, [projects, currentUser.id, progressUpdates, users]);

    const myActions = useMemo(() => {
        return actions
          .filter(a => a.responsibleUserId === currentUser.id)
          .map(action => {
              const isPending = progressUpdates.some(up => up.actionId === action.id && up.status === 'Pending Approval');
              return { ...action, isPending };
          });
    }, [actions, currentUser.id, progressUpdates]);

    useEffect(() => {
        const initialProgress: Record<string, number> = {};
        Object.values(myWaterfallTasks).forEach(({ tasks }) => {
            tasks.forEach(task => {
                initialProgress[task.id] = task.actualProgress;
            });
        });
        setProgressValues(initialProgress);
    }, [myWaterfallTasks]);
    
    const handleProgressChange = (activityId: string, value: string) => {
        const numericValue = parseInt(value, 10);
        if(!isNaN(numericValue) && numericValue >= 0 && numericValue <= 100) {
            setProgressValues(prev => ({ ...prev, [activityId]: numericValue }));
        } else if (value === '') {
            setProgressValues(prev => ({ ...prev, [activityId]: 0 }));
        }
    };
    
    const handleSubmitClick = (task: EnrichedTask) => {
        const pending = progressUpdates.find(up => up.projectId === task.projectId && up.activityId === task.id && up.status === 'Pending Approval');
        if(pending) {
            alert(t('updateAlreadyPending'));
            return;
        }
        setSubmissionModalTask(task);
    };

    const handleSaveSubmission = (submissionComment: string, documentName?: string) => {
        if (submissionModalTask) {
            onAddProgressUpdate(
                submissionModalTask.projectId, 
                submissionModalTask.id, 
                progressValues[submissionModalTask.id] || 0,
                submissionComment,
                documentName
            );
            setSubmissionModalTask(null);
        }
    };

    const handleAgileStatusChangeClick = (task: EnrichedKanbanTask) => {
        const pending = progressUpdates.find(up => up.projectId === task.projectId && up.taskId === task.id && up.status === 'Pending Approval');
        if (pending) {
            alert(t('updateAlreadyPending'));
            return;
        }
        setStatusUpdateModalTask(task);
    };
    
    const handleSaveAgileStatus = (taskId: number, newStatus: KanbanStatus, comment: string) => {
        if (statusUpdateModalTask) {
            onAddKanbanStatusUpdate(statusUpdateModalTask.projectId, taskId, newStatus, comment);
            setStatusUpdateModalTask(null);
        }
    };

    const handleSaveActionStatus = (actionId: number, newStatus: WorkStatus, currentStatus: WorkStatus, comment: string) => {
        onAddActionStatusUpdate(actionId, newStatus, currentStatus, comment);
        setActionStatusUpdateModal(null);
    };
    
    const statusTranslations: Record<ProgressUpdateStatus | 'Unsubmitted', TranslationKey> = {
        'Unsubmitted': 'unsubmitted',
        'Pending Approval': 'pendingApproval',
        'Approved': 'approved',
        'Rejected': 'rejected'
    };
    
    const statusClasses: Record<ProgressUpdateStatus | 'Unsubmitted', string> = {
        'Unsubmitted': 'status-unsubmitted',
        'Pending Approval': 'status-pending',
        'Approved': 'status-approved',
        'Rejected': 'status-rejected'
    };
    
    const kanbanStatusTranslations: Record<KanbanStatus, TranslationKey> = {
        'To-Do': 'toDo', 'Doing': 'doing', 'Done': 'done'
    };
    
    const workStatusTranslations: Record<WorkStatus, TranslationKey> = { 
        'Planning': 'planning', 
        'In Progress': 'inProgress', 
        'On Hold': 'onHold', 
        'Completed': 'completed' 
    };

    const taskPriorityTranslations: Record<TaskPriority, TranslationKey> = {
        'Low': 'low', 'Medium': 'medium', 'High': 'high'
    };

    const noWaterfallTasks = Object.keys(myWaterfallTasks).length === 0;
    const noAgileTasks = Object.keys(myAgileTasks).length === 0;
    const noActions = myActions.length === 0;
    
    return (
        React.createElement("div", { className: "content-container" },
            submissionModalTask && (
                React.createElement(TaskSubmissionModal, {
                    task: submissionModalTask,
                    progress: progressValues[submissionModalTask.id] || 0,
                    onSave: handleSaveSubmission,
                    onClose: () => setSubmissionModalTask(null)
                })
            ),
            historyModalInfo?.type === 'activity' && (
                React.createElement(ActivityHistoryModal, { 
                    activityId: historyModalInfo.id,
                    projectId: historyModalInfo.projectId,
                    users: users,
                    progressUpdates: progressUpdates,
                    onClose: () => setHistoryModalInfo(null)
                })
            ),
            statusUpdateModalTask && (
                React.createElement(KanbanStatusUpdateModal, {
                    isOpen: !!statusUpdateModalTask,
                    onClose: () => setStatusUpdateModalTask(null),
                    task: statusUpdateModalTask,
                    onSubmit: handleSaveAgileStatus,
                })
            ),
            kanbanHistoryModalInfo && (
                React.createElement(KanbanHistoryModal, {
                    taskId: kanbanHistoryModalInfo.taskId,
                    projectId: kanbanHistoryModalInfo.projectId,
                    users: users,
                    progressUpdates: progressUpdates,
                    projects: projects,
                    onClose: () => setKanbanHistoryModalInfo(null)
                })
            ),
            actionStatusUpdateModal && (
                React.createElement(ActionStatusUpdateModal, {
                    isOpen: !!actionStatusUpdateModal,
                    onClose: () => setActionStatusUpdateModal(null),
                    action: actionStatusUpdateModal,
                    onSubmit: handleSaveActionStatus,
                })
            ),
            actionHistoryModalId && (
                React.createElement(ActionHistoryModal, {
                    actionId: actionHistoryModalId,
                    users,
                    progressUpdates,
                    actions,
                    onClose: () => setActionHistoryModalId(null)
                })
            ),
            delegationModalTask && (
                React.createElement(DelegationModal, {
                    isOpen: !!delegationModalTask,
                    onClose: () => setDelegationModalTask(null),
                    taskName: delegationModalTask.type === 'action' 
                        ? (delegationModalTask.item as ActionItem).title 
                        : delegationModalTask.type === 'waterfall' 
                            ? (delegationModalTask.item as EnrichedTask).name 
                            : (delegationModalTask.item as EnrichedKanbanTask).description,
                    users: users,
                    currentUserId: currentUser.id,
                    onSave: (delegateeId: number) => {
                        const { type, item } = delegationModalTask;
                        onDelegateTask(type, item.id, item.projectId, delegateeId);
                        setDelegationModalTask(null);
                    }
                })
            ),
            isMyDelegationsModalOpen && (
                React.createElement(MyDelegationsModal, {
                    isOpen: isMyDelegationsModalOpen,
                    onClose: () => setIsMyDelegationsModalOpen(false),
                    delegations: delegations.filter(d => d.delegatorId === currentUser.id && d.isActive),
                    projects: projects,
                    actions: actions,
                    users: users,
                    onDeactivate: onDeactivateDelegation
                })
            ),
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('myTasks')),
                 React.createElement("div", { className: "page-header-actions" },
                    React.createElement("button", { onClick: () => setIsMyDelegationsModalOpen(true), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, "assignment_ind"),
                        t('myDelegations')
                    ),
                    React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                        t('backToMenu')
                    )
                )
            ),

            noWaterfallTasks && noAgileTasks && noActions ? (
                React.createElement("div", { className: "placeholder-content" }, t('noTasksAssigned'))
            ) : (
                React.createElement("div", { className: "task-center-container" },
                    // Actions
                    React.createElement("div", { className: "project-group" },
                        React.createElement("h3", { className: "project-group-header", onClick: () => setOpenGroups(p => ({...p, actions: !p.actions})) } as React.HTMLAttributes<HTMLHeadingElement>,
                            React.createElement("span", { className: "material-symbols-outlined" }, openGroups.actions ? 'expand_less' : 'expand_more'),
                            t('actionsGroup')
                        ),
                        openGroups.actions && (
                            noActions ? (
                                React.createElement("p", { style: { padding: '1rem' } }, t('noActionsAssigned'))
                            ) : (
                                React.createElement("div", { className: "table-responsive" },
                                    React.createElement("table", { className: "tab-table" },
                                        React.createElement("thead", null,
                                            React.createElement("tr", null,
                                                React.createElement("th", null, t('actionTitleColumn')),
                                                React.createElement("th", null, t('startDate')),
                                                React.createElement("th", null, t('endDate')),
                                                React.createElement("th", null, t('approver')),
                                                React.createElement("th", null, t('status')),
                                                React.createElement("th", null, t('actions')),
                                            )
                                        ),
                                        React.createElement("tbody", null,
                                            myActions.map(action => {
                                                const approver = users.find(u => u.id === action.approver1Id);
                                                const isDelegatee = delegations.some(d => d.isActive && d.type === 'action' && d.itemId === action.id && d.delegateeId === currentUser.id);
                                                return (
                                                    React.createElement("tr", { key: action.id },
                                                        React.createElement("td", null, action.title),
                                                        React.createElement("td", null, formatDate(action.startDate)),
                                                        React.createElement("td", null, formatDate(action.endDate)),
                                                        React.createElement("td", null, approver?.username || 'N/A'),
                                                        React.createElement("td", null,
                                                            action.isPending 
                                                                ? React.createElement("span", { className: "status-badge status-pending" }, t('pendingApproval'))
                                                                : t(workStatusTranslations[action.status as WorkStatus])
                                                        ),
                                                        React.createElement("td", { className: "action-cell" },
                                                            React.createElement("button", { onClick: () => setActionHistoryModalId(action.id), className: "action-icon history", title: t('history') } as React.HTMLAttributes<HTMLButtonElement>, 
                                                                React.createElement("span", { className: "material-symbols-outlined" }, "history")
                                                            ),
                                                            React.createElement("button", { onClick: () => setDelegationModalTask({type: 'action', item: action}), className: "action-icon", title: t('delegate'), disabled: isDelegatee } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "assignment_ind")),
                                                            React.createElement("button", { onClick: () => setActionStatusUpdateModal(action), className: "action-button", disabled: action.isPending || action.status === 'Completed' } as React.HTMLAttributes<HTMLButtonElement>, 
                                                                t('changeStatusAction')
                                                            )
                                                        )
                                                    )
                                                )
                                            })
                                        )
                                    )
                                )
                            )
                        )
                    ),
                    // Waterfall Tasks
                    React.createElement("div", { className: "project-group" },
                        React.createElement("h3", { className: "project-group-header", onClick: () => setOpenGroups(p => ({...p, waterfall: !p.waterfall})) } as React.HTMLAttributes<HTMLHeadingElement>,
                             React.createElement("span", { className: "material-symbols-outlined" }, openGroups.waterfall ? 'expand_less' : 'expand_more'),
                            t('waterfallTasks')
                        ),
                        openGroups.waterfall && (
                            noWaterfallTasks ? (
                                React.createElement("p", { style: { padding: '1rem' } }, t('noTasksAssigned'))
                            ) : (
                                Object.entries(myWaterfallTasks).map(([projectId, { name, tasks }]) => (
                                    React.createElement("div", { key: projectId, className: "project-sub-group" },
                                        React.createElement("h4", null, name),
                                        React.createElement("div", { className: "table-responsive" },
                                            React.createElement("table", { className: "tab-table" },
                                                React.createElement("thead", null,
                                                    React.createElement("tr", null,
                                                        React.createElement("th", null, t('activityDescription')),
                                                        React.createElement("th", null, t('parentActivity')),
                                                        React.createElement("th", null, t('startDate')),
                                                        React.createElement("th", null, t('endDate')),
                                                        React.createElement("th", null, t('approver')),
                                                        React.createElement("th", null, t('plannedPercent')),
                                                        React.createElement("th", null, t('actualPercent')),
                                                        React.createElement("th", null, t('actualPercentShort')),
                                                        React.createElement("th", null, t('lastStatus')),
                                                        React.createElement("th", null, t('actions'))
                                                    )
                                                ),
                                                React.createElement("tbody", null,
                                                    tasks.map(task => {
                                                        const isDelegatee = delegations.some(d => d.isActive && d.type === 'waterfall' && d.itemId === task.id && d.delegateeId === currentUser.id);
                                                        return React.createElement("tr", { key: task.id },
                                                            React.createElement("td", null, task.name),
                                                            React.createElement("td", null, task.parentActivityName),
                                                            React.createElement("td", null, task.startDate ? formatDate(task.startDate) : ''),
                                                            React.createElement("td", null, task.endDate ? formatDate(task.endDate) : ''),
                                                            React.createElement("td", null, task.approverName),
                                                            React.createElement("td", null, React.createElement(ProgressBar, { value: task.plannedProgress || 0, type: 'planned' })),
                                                            React.createElement("td", null, React.createElement(ProgressBar, { value: task.actualProgress || 0, type: 'actual' })),
                                                            React.createElement("td", null,
                                                                React.createElement("div", { className: "progress-input-wrapper" },
                                                                React.createElement("input", { type: "number", min: "0", max: "100", value: progressValues[task.id] || 0, onChange: (e) => handleProgressChange(task.id, e.target.value), disabled: task.submissionStatus === 'Pending Approval' }),
                                                                React.createElement("span", null, "%")
                                                                )
                                                            ),
                                                            React.createElement("td", null,
                                                                React.createElement("div", { className: "status-cell" },
                                                                    React.createElement("span", { className: `status-badge ${statusClasses[task.submissionStatus]}` }, t(statusTranslations[task.submissionStatus])),
                                                                    task.reviewComment && (React.createElement("span", { className: "comment-icon", title: `${t('approvalComment')}: ${task.reviewComment}` }, React.createElement("span", { className: "material-symbols-outlined" }, "chat_bubble")))
                                                                )
                                                            ),
                                                            React.createElement("td", { className: "action-cell" },
                                                                React.createElement("button", { onClick: () => setHistoryModalInfo({type: 'activity', id: task.id, projectId: task.projectId}), className: "action-icon history", title: t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                                React.createElement("button", { onClick: () => setDelegationModalTask({type: 'waterfall', item: task}), className: "action-icon", title: t('delegate'), disabled: isDelegatee } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "assignment_ind")),
                                                                React.createElement("button", { onClick: () => handleSubmitClick(task), className: "submit-progress-btn", disabled: task.submissionStatus === 'Pending Approval' } as React.HTMLAttributes<HTMLButtonElement>, t('submitForApproval'))
                                                            )
                                                        )
                                                    })
                                                )
                                            )
                                        )
                                    )
                                ))
                            )
                        )
                    ),
                     // Agile Tasks
                     React.createElement("div", { className: "project-group" },
                        React.createElement("h3", { className: "project-group-header", onClick: () => setOpenGroups(p => ({...p, agile: !p.agile})) } as React.HTMLAttributes<HTMLHeadingElement>,
                             React.createElement("span", { className: "material-symbols-outlined" }, openGroups.agile ? 'expand_less' : 'expand_more'),
                            t('agileTasks')
                        ),
                        openGroups.agile && (
                            noAgileTasks ? (
                                React.createElement("p", { style: { padding: '1rem' } }, t('noTasksAssigned'))
                            ) : (
                                Object.entries(myAgileTasks).map(([projectId, { name, tasks }]) => (
                                    React.createElement("div", { key: projectId, className: "project-sub-group" },
                                        React.createElement("h4", null, name),
                                        React.createElement("div", { className: "table-responsive" },
                                            React.createElement("table", { className: "tab-table" },
                                                React.createElement("thead", null,
                                                    React.createElement("tr", null,
                                                        React.createElement("th", null, t('activityDescription')),
                                                        React.createElement("th", null, t('dueDate')),
                                                        React.createElement("th", null, t('importance')),
                                                        React.createElement("th", null, t('lastStatus')),
                                                        React.createElement("th", null, t('actions'))
                                                    )
                                                ),
                                                React.createElement("tbody", null,
                                                    tasks.map(task => {
                                                        const isDelegatee = delegations.some(d => d.isActive && d.type === 'agile' && d.itemId === task.id && d.delegateeId === currentUser.id);
                                                        return React.createElement("tr", { key: task.id },
                                                            React.createElement("td", null, task.description),
                                                            React.createElement("td", null, task.dueDate),
                                                            React.createElement("td", null, t(taskPriorityTranslations[task.priority])),
                                                            React.createElement("td", null,
                                                                React.createElement("div", { className: "status-cell" },
                                                                    React.createElement("span", { className: `status-badge ${statusClasses[task.submissionStatus]}` },
                                                                        task.submissionStatus === 'Unsubmitted' ? t(kanbanStatusTranslations[task.status]) : t(statusTranslations[task.submissionStatus])
                                                                    ),
                                                                    task.reviewComment && (React.createElement("span", { className: "comment-icon", title: `${t('approvalComment')}: ${task.reviewComment}` }, React.createElement("span", { className: "material-symbols-outlined" }, "chat_bubble")))
                                                                )
                                                            ),
                                                            React.createElement("td", { className: "action-cell" },
                                                                React.createElement("button", { onClick: () => setKanbanHistoryModalInfo({ taskId: task.id, projectId: task.projectId }), className: "action-icon history", title: t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                                React.createElement("button", { onClick: () => setDelegationModalTask({type: 'agile', item: task}), className: "action-icon", title: t('delegate'), disabled: isDelegatee } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "assignment_ind")),
                                                                React.createElement("button", { onClick: () => handleAgileStatusChangeClick(task), className: "action-button", disabled: task.submissionStatus === 'Pending Approval' || task.status === 'Done' } as React.HTMLAttributes<HTMLButtonElement>, t('changeStatusAction'))
                                                            )
                                                        )
                                                    })
                                                )
                                            )
                                        )
                                    )
                                ))
                            )
                        )
                    )
                )
            )
        )
    );
};

// --- ApprovalCenterPage ---
export const ApprovalCenterPage = ({ progressUpdates, projects, actions, users, currentUser, setApprovalCommentModalState, onNavigate, allProcessedActivities }: { 
    progressUpdates: ProgressUpdate[],
    projects: Project[],
    actions: ActionItem[],
    users: User[],
    currentUser: User,
    setApprovalCommentModalState: (review: any) => void,
    onNavigate: (page: string, context?: any) => void,
    allProcessedActivities: Map<string, ProjectActivity>
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';
    const [historyModalInfo, setHistoryModalInfo] = useState<{ type: 'activity' | 'project' | 'kanban' | 'action', id: number | string, projectId?: number, project?: Project, taskId?: number, actionId?: number } | null>(null);
    const [isApprovalHistoryModalOpen, setIsApprovalHistoryModalOpen] = useState(false);


    const handleViewProject = (project: Project) => {
        const page = `create_${project.type}_details`;
        onNavigate(page, { project: project, type: project.type, from: 'approval_center' });
    };
    
    const pendingActivityApprovals = useMemo(() => {
        return progressUpdates
            .filter(up => up.status === 'Pending Approval' && up.activityId && up.currentApproverId === currentUser.id)
            .map(up => {
                const project = projects.find(p => p.id === up.projectId);
                if (!project) {
                    return null;
                }
                const activity = allProcessedActivities.get(up.activityId!);
                const submitter = users.find(u => u.id === up.submittedBy);
                const processedActivity = allProcessedActivities.get(up.activityId!);
                return { 
                    ...up, 
                    projectName: project?.name, 
                    activityName: activity?.name, 
                    submitterName: submitter?.username,
                    startDate: processedActivity?.startDate,
                    endDate: processedActivity?.endDate,
                    plannedProgress: processedActivity?.plannedProgress || 0
                };
            })
            .filter((up): up is NonNullable<typeof up> => up !== null);
    }, [progressUpdates, projects, users, allProcessedActivities, currentUser]);

    const pendingKanbanApprovals = useMemo(() => {
        return progressUpdates
            .filter(up => up.status === 'Pending Approval' && up.taskId && up.submittedStatus && up.currentApproverId === currentUser.id)
            .map(up => {
                const project = projects.find(p => p.id === up.projectId);
                 if (!project) {
                    return null;
                }
                const submitter = users.find(u => u.id === up.submittedBy);
                const task = project.kanbanTasks?.find(t => t.id === up.taskId);
                if (!submitter || !task) return null;
                
                return {
                    ...up,
                    projectName: project.name,
                    taskDescription: task.description,
                    submitterName: submitter.username,
                };
            })
            .filter((up): up is NonNullable<typeof up> => up !== null);
    }, [progressUpdates, projects, users, currentUser]);
    
    const pendingProjectApprovals = useMemo(() => {
        if (currentUser.role !== 'Admin') return [];
        return projects
            .filter(p => p.approvalStatus === 'Pending Approval')
            .map(p => {
                const submitter = users.find(u => u.id === p.projectManagerId);
                return {
                    ...p,
                    submitterName: submitter?.username || 'N/A',
                };
            });
    }, [projects, currentUser, users]);

    const pendingActionStatusApprovals = useMemo(() => {
        return progressUpdates
            .filter(up => up.status === 'Pending Approval' && up.actionId && up.currentApproverId === currentUser.id)
            .map(up => {
                const action = actions.find(a => a.id === up.actionId);
                if (!action) {
                    return null;
                }
                const submitter = users.find(u => u.id === up.submittedBy);
                return { ...up, action, submitterName: submitter?.username };
            })
            .filter((up): up is NonNullable<typeof up> => up !== null);
    }, [progressUpdates, actions, users, currentUser]);

    const hasPendingProjects = pendingProjectApprovals.length > 0;
    const hasPendingActivities = pendingActivityApprovals.length > 0;
    const hasPendingKanbanApprovals = pendingKanbanApprovals.length > 0;
    const hasPendingActionStatusApprovals = pendingActionStatusApprovals.length > 0;
    const isProjectApprover = currentUser.role === 'Admin';
    const kanbanStatusTranslations: Record<KanbanStatus, TranslationKey> = { 'To-Do': 'toDo', 'Doing': 'doing', 'Done': 'done' };
    const workStatusTranslations: Record<WorkStatus, TranslationKey> = { 'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed' };


    return (
        React.createElement("div", { className: "content-container" },
            historyModalInfo?.type === 'activity' && historyModalInfo.projectId && (
                React.createElement(ActivityHistoryModal, { 
                    activityId: historyModalInfo.id as string,
                    projectId: historyModalInfo.projectId,
                    users: users,
                    progressUpdates: progressUpdates,
                    onClose: () => setHistoryModalInfo(null)
                })
            ),
            historyModalInfo?.type === 'project' && historyModalInfo.project && (
                React.createElement(ProjectHistoryModal, { 
                    project: historyModalInfo.project,
                    onClose: () => setHistoryModalInfo(null)
                })
            ),
             historyModalInfo?.type === 'kanban' && historyModalInfo.taskId && historyModalInfo.projectId && (
                React.createElement(KanbanHistoryModal, {
                    taskId: historyModalInfo.taskId as number,
                    projectId: historyModalInfo.projectId,
                    users,
                    progressUpdates,
                    projects,
                    onClose: () => setHistoryModalInfo(null)
                })
            ),
            historyModalInfo?.type === 'action' && historyModalInfo.actionId && (
                React.createElement(ActionHistoryModal, {
                    actionId: historyModalInfo.actionId as number,
                    users,
                    progressUpdates,
                    actions,
                    onClose: () => setHistoryModalInfo(null)
                })
            ),
            isApprovalHistoryModalOpen && (
                React.createElement(ApprovalHistoryModal, {
                    progressUpdates: progressUpdates,
                    projects: projects,
                    actions: actions,
                    users: users,
                    allProcessedActivities: allProcessedActivities,
                    onClose: () => setIsApprovalHistoryModalOpen(false)
                })
            ),
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('approvalCenter')),
                React.createElement("div", { className: "page-header-actions" },
                    React.createElement("button", { onClick: () => setIsApprovalHistoryModalOpen(true), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, "history"),
                        t('history')
                    ),
                    React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                        t('backToMenu')
                    )
                )
            ),

            !hasPendingProjects && !hasPendingActivities && !hasPendingKanbanApprovals && !hasPendingActionStatusApprovals ? (
                 React.createElement("div", { className: "placeholder-content" }, t('noApprovals'))
            ) : (
                React.createElement(Fragment, null,
                    // Projects Section - only for Admins
                    isProjectApprover && (
                        React.createElement("div", { className: "form-section" },
                            React.createElement("h3", null, t('projectsPendingApproval')),
                            hasPendingProjects ? (
                                React.createElement("div", { className: "table-responsive" },
                                    React.createElement("table", { className: "users-table" },
                                        React.createElement("thead", null,
                                            React.createElement("tr", null,
                                                React.createElement("th", null, t('projectNameColumn')),
                                                React.createElement("th", null, t('submitter')),
                                                React.createElement("th", null, t('submissionDate')),
                                                React.createElement("th", null, t('actions'))
                                            )
                                        ),
                                        React.createElement("tbody", null,
                                            pendingProjectApprovals.map(p => (
                                                React.createElement("tr", { key: p.id },
                                                    React.createElement("td", null, p.name),
                                                    React.createElement("td", null, p.submitterName),
                                                    React.createElement("td", null, p.submissionDate ? formatDate(p.submissionDate) : 'N/A'),
                                                    React.createElement("td", { className: "action-cell" },
                                                        React.createElement("button", { onClick: () => handleViewProject(p), className: "action-icon view", title: t('viewProject') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "visibility")),
                                                        React.createElement("button", { onClick: () => setHistoryModalInfo({ type: 'project', id: p.id, project: p }), className: "action-icon history", title: t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                        React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'project', id: p.id, status: 'Approved' }), className: "approve-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('approve')),
                                                        React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'project', id: p.id, status: 'Rejected' }), className: "reject-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('reject')),
                                                    )
                                                )
                                            ))
                                        )
                                    )
                                )
                            ) : (
                                React.createElement("p", null, t('noProjectsPendingApproval'))
                            )
                        )
                    ),
                    // Action Status Approvals Section
                    hasPendingActionStatusApprovals && React.createElement("div", { className: "form-section" },
                        React.createElement("h3", null, t('pendingActionStatusApprovals')),
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('actionTitleColumn')),
                                        React.createElement("th", null, t('submitter')),
                                        React.createElement("th", null, t('submissionDate')),
                                        React.createElement("th", null, t('statusChange')),
                                        React.createElement("th", null, t('submissionComment')),
                                        React.createElement("th", null, t('actions'))
                                    )
                                ),
                                React.createElement("tbody", null,
                                    pendingActionStatusApprovals.map(up => (
                                        React.createElement("tr", { key: up.id },
                                            React.createElement("td", null, up.action.title),
                                            React.createElement("td", null, up.submitterName),
                                            React.createElement("td", null, formatDate(up.submissionDate)),
                                            React.createElement("td", null, `${t(workStatusTranslations[up.currentStatus as WorkStatus])} -> ${t(workStatusTranslations[up.submittedStatus as WorkStatus])}`),
                                            React.createElement("td", null, up.submissionComment || '-'),
                                            React.createElement("td", { className: "action-cell" },
                                                React.createElement("button", { onClick: () => setHistoryModalInfo({ type: 'action', id: up.id, actionId: up.actionId }), className: "action-icon history", title: t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'progress', id: up.id, status: 'Approved' }), className: "approve-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('approve')),
                                                React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'progress', id: up.id, status: 'Rejected' }), className: "reject-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('reject')),
                                            )
                                        )
                                    ))
                                )
                            )
                        )
                    ),
                    // Waterfall Activities Section
                    hasPendingActivities && React.createElement("div", { className: "form-section" },
                        React.createElement("h3", null, t('activitiesPendingApproval')),
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('projectNameColumn')),
                                        React.createElement("th", null, t('activityDescription')),
                                        React.createElement("th", null, t('submitter')),
                                        React.createElement("th", null, t('submissionDate')),
                                        React.createElement("th", null, t('plannedPercent')),
                                        React.createElement("th", null, t('submittedProgressPercent')),
                                        React.createElement("th", null, t('file')),
                                        React.createElement("th", null, t('actions'))
                                    )
                                ),
                                React.createElement("tbody", null,
                                    pendingActivityApprovals.map(up => (
                                        React.createElement("tr", { key: up.id },
                                            React.createElement("td", null, up.projectName),
                                            React.createElement("td", null, up.activityName),
                                            React.createElement("td", null, up.submitterName),
                                            React.createElement("td", null, formatDate(up.submissionDate)),
                                            React.createElement("td", null, up.plannedProgress !== undefined ? React.createElement(ProgressBar, { value: up.plannedProgress, type: 'planned' }) : '-'),
                                            React.createElement("td", null, up.submittedProgress !== undefined ? React.createElement(ProgressBar, { value: up.submittedProgress, type: 'actual' }) : '-'),
                                            React.createElement("td", null, up.documentName || t('noFileAttached')),
                                            React.createElement("td", { className: "action-cell" },
                                                React.createElement("button", { onClick: () => setHistoryModalInfo({ type: 'activity', id: up.activityId!, projectId: up.projectId }), className: "action-icon history", title: t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'progress', id: up.id, status: 'Approved' }), className: "approve-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('approve')),
                                                React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'progress', id: up.id, status: 'Rejected' }), className: "reject-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('reject')),
                                            )
                                        )
                                    ))
                                )
                            )
                        )
                    ),
                    
                    // Agile Activities Section
                    hasPendingKanbanApprovals && React.createElement("div", { className: "form-section" },
                        React.createElement("h3", null, t('agileActivitiesPendingApproval')),
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('projectNameColumn')),
                                        React.createElement("th", null, t('activityDescription')),
                                        React.createElement("th", null, t('submitter')),
                                        React.createElement("th", null, t('submissionDate')),
                                        React.createElement("th", null, t('statusChange')),
                                        React.createElement("th", null, t('submissionComment')),
                                        React.createElement("th", null, t('actions'))
                                    )
                                ),
                                React.createElement("tbody", null,
                                    pendingKanbanApprovals.map(up => (
                                        React.createElement("tr", { key: up.id },
                                            React.createElement("td", null, up.projectName),
                                            React.createElement("td", null, up.taskDescription),
                                            React.createElement("td", null, up.submitterName),
                                            React.createElement("td", null, formatDate(up.submissionDate)),
                                            React.createElement("td", null, `${t(kanbanStatusTranslations[up.currentStatus as KanbanStatus])} -> ${t(kanbanStatusTranslations[up.submittedStatus as KanbanStatus])}`),
                                            React.createElement("td", null, up.submissionComment || '-'),
                                            React.createElement("td", { className: "action-cell" },
                                                React.createElement("button", { onClick: () => setHistoryModalInfo({ type: 'kanban', id: up.id, taskId: up.taskId, projectId: up.projectId }), className: "action-icon history", title: t('history') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "history")),
                                                React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'progress', id: up.id, status: 'Approved' }), className: "approve-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('approve')),
                                                React.createElement("button", { onClick: () => setApprovalCommentModalState({ type: 'progress', id: up.id, status: 'Rejected' }), className: "reject-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('reject')),
                                            )
                                        )
                                    ))
                                )
                            )
                        )
                    )
                )
            )
        )
    );
};