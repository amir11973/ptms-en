import React, { useState, useMemo, useEffect, useContext, useCallback, ChangeEvent, FormEvent, ReactElement, Fragment, useRef, MouseEvent } from 'react';
import { motion, MotionProps, AnimatePresence } from 'framer-motion';
import { LocalizationContext } from '../context';
import { 
    User, Project, ProjectRisk, ProjectStatusUpdate, ProjectDocument, ProjectActivity, KanbanTask, 
    EnrichedTask, ProgressUpdate, ProgressUpdateStatus, UserRole, ProjectType, TranslationKey, 
    KanbanStatus, TaskPriority, ActionItem, WorkStatus, SpecificHoliday, Calendar, EnrichedProject, EnrichedKanbanTask,
    ScheduleSnapshot, Delegation
} from '../types';
import { getISODateString, formatDate, toJalali, enrichProjectWithProgress, calculateScheduleTreeAndProgress } from '../utils';
import { ProgressBar, PerformanceIndicator, StackedProgressBar } from './Indicators';

export const InfoModal = ({ title, message, onClose }: { title: string, message: string, onClose: () => void }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '500px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, title),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    React.createElement("p", null, message)
                ),
                React.createElement("div", { className: "modal-footer" },
                    React.createElement("button", { onClick: onClose, className: "action-button" }, t('close'))
                )
            )
        )
    );
};

export const ApprovalCommentModal = ({ title, onSave, onClose }: { title: string, onSave: (comment: string) => void, onClose: () => void }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [comment, setComment] = useState('');

    const handleSave = () => {
        onSave(comment);
    };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '500px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, title),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "review-comment" }, t('reason')),
                        React.createElement("textarea", {
                            id: "review-comment",
                            value: comment,
                            onChange: (e: ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value),
                            rows: 4,
                            autoFocus: true
                        })
                    )
                ),
                React.createElement("div", { className: "modal-footer" },
                    React.createElement("button", { onClick: handleSave, className: "action-button" }, t('save')),
                    React.createElement("button", { onClick: onClose, className: "cancel-btn" }, t('cancel'))
                )
            )
        )
    );
};

export const ActivityDetailsModal = ({ activity, allActivities, onSave, onClose, users }: {
    activity: ProjectActivity;
    allActivities: ProjectActivity[];
    onSave: (activity: ProjectActivity) => void;
    onClose: () => void;
    users: User[];
}) => {
    const { t } = useContext(LocalizationContext);
    const [formData, setFormData] = useState<ProjectActivity>(activity);
    const [activeTab, setActiveTab] = useState('general');
    
    const approvers = useMemo(() => users.filter(u => u.role === 'Admin' || u.role === 'Project Manager'), [users]);

    useEffect(() => {
        setFormData(activity);
    }, [activity]);

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        let finalValue: any = value;

        if (name.startsWith('approver')) {
            finalValue = value ? parseInt(value, 10) : null;
        } else if (type === 'number') {
            finalValue = value ? parseFloat(value) : 0;
        }

        setFormData(prev => ({
            ...prev,
            [name]: finalValue
        }));
    };
    
    const handlePrereqChange = (e: ChangeEvent<HTMLSelectElement>) => {
        setFormData(prev => ({...prev, prerequisiteId: e.target.value || null }));
    }

    const handleSave = (e: FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };
    
    const getAncestorIds = useCallback((taskId: string, activities: ProjectActivity[]): Set<string> => {
        const ancestorIds = new Set<string>();
        const activityMap = new Map(activities.map(a => [a.id, a]));
        let currentId: string | null | undefined = taskId;

        while (currentId) {
            const currentActivity = activityMap.get(currentId);
            currentId = currentActivity?.parentId;
            if (currentId) {
                ancestorIds.add(currentId);
            }
        }
        return ancestorIds;
    }, []);

    const availablePrerequisites = useMemo(() => {
         const ancestorIds = getAncestorIds(activity.id, allActivities);
         return allActivities.filter(p => p.id !== activity.id && !ancestorIds.has(p.id));
    }, [activity, allActivities, getAncestorIds]);

    const calculatedDelay = useMemo(() => {
        if (!activity.endDate || (activity.actualProgress || 0) >= 100) return `0 ${t('days')}`;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const endDate = new Date(activity.endDate);
        endDate.setHours(0, 0, 0, 0);

        if (today <= endDate) return `0 ${t('days')}`;

        const diffTime = today.getTime() - endDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        return `${diffDays} ${t('days')}`;
    }, [activity.endDate, activity.actualProgress, t]);

    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation() },
                React.createElement("form", { onSubmit: handleSave },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, t('activityDetails') + `: ${activity.name}`),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("nav", { className: "tabs-nav" },
                            React.createElement("button", { type: "button", className: `tab-item ${activeTab === 'general' ? 'active' : ''}`, onClick: () => setActiveTab('general') }, t('generalActivityInfo')),
                            React.createElement("button", { type: "button", className: `tab-item ${activeTab === 'approvers' ? 'active' : ''}`, onClick: () => setActiveTab('approvers') }, t('approvers'))
                        ),
                        React.createElement("div", { className: "tab-content" },
                            activeTab === 'general' && (
                                React.createElement(Fragment, null,
                                    React.createElement("div", { className: "user-form", style: { gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))'} },
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "cost" }, t('cost')),
                                            React.createElement("input", { type: "number", id: "cost", name: "cost", value: formData.cost || '', onChange: handleChange, disabled: activity.isParent })
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "manHour" }, t('manHour')),
                                            React.createElement("input", { type: "number", id: "manHour", name: "manHour", value: formData.manHour || '', onChange: handleChange, disabled: activity.isParent })
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "importance" }, t('importance')),
                                            React.createElement("select", { id: "importance", name: "importance", value: formData.importance || 'Medium', onChange: handleChange, disabled: activity.isParent },
                                                React.createElement("option", { value: "Low" }, t('low')),
                                                React.createElement("option", { value: "Medium" }, t('medium')),
                                                React.createElement("option", { value: "High" }, t('high'))
                                            )
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "complexity" }, t('complexity')),
                                            React.createElement("select", { id: "complexity", name: "complexity", value: formData.complexity || 'Medium', onChange: handleChange, disabled: activity.isParent },
                                                React.createElement("option", { value: "Low" }, t('low')),
                                                React.createElement("option", { value: "Medium" }, t('medium')),
                                                React.createElement("option", { value: "High" }, t('high'))
                                            )
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "prerequisiteId" }, t('prerequisites')),
                                            React.createElement("select", { id: "prerequisiteId", value: formData.prerequisiteId || '', onChange: handlePrereqChange, disabled: activity.isParent },
                                                React.createElement("option", { value: "" }, t('none')),
                                                availablePrerequisites.map(p => React.createElement("option", { key: p.id, value: p.id }, `${p.wbsCode} - ${p.name}`))
                                            )
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "prerequisiteType" }, t('prerequisiteType')),
                                            React.createElement("select", { id: "prerequisiteType", name: "prerequisiteType", value: formData.prerequisiteType || 'FS', onChange: handleChange, disabled: !formData.prerequisiteId || activity.isParent },
                                                React.createElement("option", { value: "FS" }, t('finishToStart')),
                                                React.createElement("option", { value: "SS" }, t('startToStart')),
                                                React.createElement("option", { value: "FF" }, t('finishToFinish')),
                                                React.createElement("option", { value: "SF" }, t('startToFinish'))
                                            )
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "lag" }, t('lag')),
                                            React.createElement("input", { type: "number", id: "lag", name: "lag", value: formData.lag || 0, onChange: handleChange, disabled: !formData.prerequisiteId || activity.isParent })
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "wbsCode" }, t('wbsCode')),
                                            React.createElement("input", { type: "text", id: "wbsCode", value: activity.wbsCode || '', readOnly: true, disabled: true })
                                        ),
                                        React.createElement("div", { className: "form-group" },
                                            React.createElement("label", { htmlFor: "calculatedDelay" }, t('scheduleDelay')),
                                            React.createElement("input", { type: "text", id: "calculatedDelay", value: calculatedDelay, readOnly: true, disabled: true })
                                        )
                                    ),
                                    React.createElement("div", { className: "form-group full-width form-group-horizontal", style: { borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-around' } },
                                        React.createElement("p", null, React.createElement("strong", null, t('totalFloat') + ": "), `${activity.totalFloat || 0} ${t('days')}`),
                                        React.createElement("p", null, React.createElement("strong", null, t('freeFloat') + ": "), `${activity.freeFloat || 0} ${t('days')}`),
                                        React.createElement("p", null, React.createElement("strong", null, t('critical') + ": "), 
                                            React.createElement("span", { style: { color: activity.isCritical ? 'var(--danger-color)' : 'var(--success-color)' } },
                                                activity.isCritical ? t('isCriticalText') : t('isNotCriticalText')
                                            )
                                        )
                                    )
                                )
                            ),
                            activeTab === 'approvers' && (
                                 React.createElement("div", { className: "user-form", style: { gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))'} },
                                     React.createElement("div", { className: "form-group" },
                                        React.createElement("label", { htmlFor: "approver1Id" }, t('approver1')),
                                        React.createElement("select", { id: "approver1Id", name: "approver1Id", value: formData.approver1Id || '', onChange: handleChange, disabled: activity.isParent },
                                            approvers.map(user => (
                                                React.createElement("option", { key: user.id, value: user.id }, user.username)
                                            ))
                                        )
                                    ),
                                    React.createElement("div", { className: "form-group" },
                                        React.createElement("label", { htmlFor: "approver2Id" }, t('approver2')),
                                        React.createElement("select", { id: "approver2Id", name: "approver2Id", value: formData.approver2Id || '', onChange: handleChange, disabled: activity.isParent },
                                            React.createElement("option", { value: "" }, t('none')),
                                            approvers.map(user => (
                                                React.createElement("option", { key: user.id, value: user.id }, user.username)
                                            ))
                                        )
                                    ),
                                    React.createElement("div", { className: "form-group" },
                                        React.createElement("label", { htmlFor: "approver3Id" }, t('approver3')),
                                        React.createElement("select", { id: "approver3Id", name: "approver3Id", value: formData.approver3Id || '', onChange: handleChange, disabled: activity.isParent },
                                            React.createElement("option", { value: "" }, t('none')),
                                            approvers.map(user => (
                                                React.createElement("option", { key: user.id, value: user.id }, user.username)
                                            ))
                                        )
                                    )
                                 )
                            )
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        !activity.isParent && React.createElement("button", { type: "submit", className: "save-btn" }, t('save')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};


export const TaskSubmissionModal = ({ task, progress, onSave, onClose }: {
    task: EnrichedTask | null;
    progress: number;
    onSave: (submissionComment: string, documentName?: string) => void;
    onClose: () => void;
}): ReactElement | null => {
    const { t } = useContext(LocalizationContext);
    const [comment, setComment] = useState('');
    const [fileName, setFileName] = useState('');

    if (!task) return null;
    
    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFileName(e.target.files[0].name);
        } else {
            setFileName('');
        }
    };

    const handleSave = () => {
        onSave(comment, fileName || undefined);
    };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '600px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, t('submitTaskProgress')),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    React.createElement("p", null, React.createElement("strong", null, `${t('activityDescription')}:`), ` ${task.name}`),
                    React.createElement("p", null, React.createElement("strong", null, `${t('submittedProgress')}:`), ` ${progress}%`),
                    React.createElement("div", { className: "form-group", style: { marginTop: '1rem' } },
                        React.createElement("label", { htmlFor: "submission-comment" }, t('submissionComment')),
                        React.createElement("textarea", { id: "submission-comment", value: comment, onChange: (e: ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value), rows: 4 })
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "submission-file" }, t('attachFile')),
                        React.createElement("input", { type: "file", id: "submission-file", onChange: handleFileChange })
                    )
                ),
                React.createElement("div", { className: "modal-footer" },
                    React.createElement("button", { onClick: handleSave, className: "save-btn" }, t('submitForApproval')),
                    React.createElement("button", { onClick: onClose, className: "cancel-btn" }, t('cancel'))
                )
            )
        )
    );
};

export const ActivityHistoryModal = ({ activityId, projectId, users, progressUpdates, onClose }: {
    activityId: string;
    projectId: number;
    users: User[];
    progressUpdates: ProgressUpdate[];
    onClose: () => void;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const history = useMemo(() =>
        progressUpdates.filter(up => up.activityId === activityId && up.projectId === projectId).sort((a,b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime())
    , [progressUpdates, activityId, projectId]);

    const statusTranslations: Record<ProgressUpdateStatus, TranslationKey> = {
        'Pending Approval': 'pendingApproval',
        'Approved': 'approved',
        'Rejected': 'rejected'
    };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '900px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, t('activityHistory')),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    history.length === 0 ? (
                        React.createElement("p", null, t('noHistoryFound'))
                    ) : (
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('submissionDate')),
                                        React.createElement("th", null, t('submitter')),
                                        React.createElement("th", null, t('submittedProgress')),
                                        React.createElement("th", null, t('submitterComment')),
                                        React.createElement("th", null, t('file')),
                                        React.createElement("th", null, t('status')),
                                        React.createElement("th", null, t('reviewerComment'))
                                    )
                                ),
                                React.createElement("tbody", null,
                                    history.map(item => {
                                        const submitter = users.find(u => u.id === item.submittedBy);
                                        return (
                                            React.createElement("tr", { key: item.id },
                                                React.createElement("td", null, formatDate(item.submissionDate)),
                                                React.createElement("td", null, submitter?.username || 'N/A'),
                                                React.createElement("td", null, `${item.submittedProgress}%`),
                                                React.createElement("td", null, item.submissionComment || '-'),
                                                React.createElement("td", null,
                                                    item.documentName ? (
                                                        React.createElement("button", { className: "link-button", onClick: () => alert(`${t('viewFile')}: ${item.documentName}`) }, item.documentName)
                                                    ) : (
                                                        t('noFileAttached')
                                                    )
                                                ),
                                                React.createElement("td", null,
                                                    `${t(statusTranslations[item.status])}${item.reviewDate ? ` on ${formatDate(item.reviewDate)}` : ''}`
                                                ),
                                                React.createElement("td", null, item.reviewComment || '-')
                                            )
                                        )
                                    })
                                )
                            )
                        )
                    )
                )
            )
        )
    );
};

export const KanbanHistoryModal = ({ taskId, projectId, users, progressUpdates, onClose, projects }: {
    taskId: number;
    projectId: number;
    users: User[];
    projects: Project[];
    progressUpdates: ProgressUpdate[];
    onClose: () => void;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    
    const task = useMemo(() => 
        projects.find(p => p.id === projectId)?.kanbanTasks?.find(t => t.id === taskId)
    , [projects, projectId, taskId]);

    const history = useMemo(() =>
        progressUpdates.filter(up => up.taskId === taskId && up.projectId === projectId).sort((a,b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime())
    , [progressUpdates, taskId, projectId]);

    const statusTranslations: Record<ProgressUpdateStatus, TranslationKey> = {
        'Pending Approval': 'pendingApproval',
        'Approved': 'approved',
        'Rejected': 'rejected'
    };
    
    const kanbanStatusTranslations: Record<KanbanStatus, TranslationKey> = { 
        'To-Do': 'toDo', 'Doing': 'doing', 'Done': 'done' 
    };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '900px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, `${t('activityHistory')}: ${task?.description || history.find(h => h.submittedTask)?.submittedTask?.description || ''}`),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    history.length === 0 ? (
                        React.createElement("p", null, t('noHistoryFound'))
                    ) : (
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('submissionDate')),
                                        React.createElement("th", null, t('submitter')),
                                        React.createElement("th", null, t('description')),
                                        React.createElement("th", null, t('submitterComment')),
                                        React.createElement("th", null, t('status')),
                                        React.createElement("th", null, t('reviewerComment'))
                                    )
                                ),
                                React.createElement("tbody", null,
                                    history.map(item => {
                                        const submitter = users.find(u => u.id === item.submittedBy);
                                        const updateDescription = item.submittedTask 
                                            ? `${t('createKanbanActivity')}: "${item.submittedTask.description}"`
                                            : item.submittedStatus ? `${t('statusChange')}: ${t(kanbanStatusTranslations[item.currentStatus as KanbanStatus])} -> ${t(kanbanStatusTranslations[item.submittedStatus as KanbanStatus])}` : t('update');

                                        return (
                                            React.createElement("tr", { key: item.id },
                                                React.createElement("td", null, formatDate(item.submissionDate)),
                                                React.createElement("td", null, submitter?.username || 'N/A'),
                                                React.createElement("td", null, updateDescription),
                                                React.createElement("td", null, item.submissionComment || '-'),
                                                React.createElement("td", null,
                                                    `${t(statusTranslations[item.status])}${item.reviewDate ? ` ${t('onDate')} ${formatDate(item.reviewDate)}` : ''}`
                                                ),
                                                React.createElement("td", null, item.reviewComment || '-')
                                            )
                                        )
                                    })
                                )
                            )
                        )
                    )
                )
            )
        )
    );
};

export const ProjectHistoryModal = ({ project, onClose }: {
    project: Project;
    onClose: () => void;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const history = useMemo(() =>
        (project.approvalHistory || []).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    , [project.approvalHistory]);
    
    const actionTranslations = {
        Submitted: t('submittedProgress'),
        Approved: t('approved'),
        Rejected: t('rejected'),
    };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '800px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, `${t('projectHistory')}: ${project.name}`),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                     history.length === 0 ? (
                        React.createElement("p", null, t('noHistoryFound'))
                    ) : (
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('decisionDate')),
                                        React.createElement("th", null, t('decision')),
                                        React.createElement("th", null, t('madeBy')),
                                        React.createElement("th", null, t('description'))
                                    )
                                ),
                                React.createElement("tbody", null,
                                    history.map((item, index) => (
                                        React.createElement("tr", { key: index },
                                            React.createElement("td", null, formatDate(item.date)),
                                            React.createElement("td", null, actionTranslations[item.action as keyof typeof actionTranslations]),
                                            React.createElement("td", null, item.actor),
                                            React.createElement("td", null, item.comment || '-')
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

export const UserEditModal = ({ user, isOpen, onClose, onSave }: {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (user: User) => void;
}): ReactElement | null => {
  const { t } = useContext(LocalizationContext);
  const [formData, setFormData] = useState<Partial<User>>({});

  useEffect(() => {
    if (user) {
      // Don't pre-fill password field for security
      const { password, ...userData } = user;
      setFormData(userData);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const dataToSave: User = { ...user, ...formData };
    // If password field is empty string, it means user doesn't want to change it.
    // The original password is not in formData, so we delete the empty `password` key
    // to avoid overwriting the existing one with an empty string.
    if (!formData.password) {
      delete dataToSave.password;
    }
    onSave(dataToSave);
  };
  
  const roleTranslations: Record<UserRole, TranslationKey> = {
      Admin: 'admin',
      'Project Manager': 'projectManagerRole',
      'Project Team': 'projectTeamRole'
  };

  return (
    React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
      React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation() },
        React.createElement("div", { className: "modal-header" },
          React.createElement("h3", null, t('editUser')),
          React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
        ),
        React.createElement("div", { className: "modal-body" },
          React.createElement("form", { onSubmit: handleSubmit, className: "user-edit-form" },
            React.createElement("div", { className: "form-group" },
              React.createElement("label", { htmlFor: "edit-username" }, t('username') + '*'),
              React.createElement("input", { type: "text", id: "edit-username", name: "username", value: formData.username || '', onChange: handleChange, required: true })
            ),
            React.createElement("div", { className: "form-group" },
              React.createElement("label", { htmlFor: "edit-password" }, t('password')),
              React.createElement("input", { type: "password", id: "edit-password", name: "password", value: formData.password || '', onChange: handleChange, placeholder: t('passwordHint') })
            ),
            React.createElement("div", { className: "form-group" },
              React.createElement("label", { htmlFor: "edit-role" }, t('role')),
              React.createElement("select", { id: "edit-role", name: "role", value: formData.role || '', onChange: handleChange },
                React.createElement("option", { value: "Admin" }, t('admin')),
                React.createElement("option", { value: "Project Manager" }, t('projectManagerRole')),
                React.createElement("option", { value: "Project Team" }, t('projectTeamRole'))
              )
            ),
            React.createElement("div", { className: "form-actions" },
              React.createElement("button", { type: "submit", className: "save-btn" }, t('update')),
              React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
            )
          )
        )
      )
    )
  );
};

export const KanbanTaskModal = ({ isOpen, onClose, onSave, task, teamMembers, sprintCount }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (task: KanbanTask) => void;
    task: Partial<KanbanTask> | null;
    teamMembers: User[];
    sprintCount: number;
}) => {
    const { t } = useContext(LocalizationContext);
    const [formData, setFormData] = useState<Partial<KanbanTask>>({});
    const [activeTab, setActiveTab] = useState('general');

    useEffect(() => {
        if (task) {
            setFormData({
                ...task,
                dueDate: task.dueDate || getISODateString()
            });
        }
    }, [task]);

    if (!isOpen || !task) return null;

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name.startsWith('approver')) {
            setFormData(prev => ({ ...prev, [name]: value ? parseInt(value) : null }));
        } else if (name === 'assignedToId' || name === 'sprintNumber') {
            setFormData(prev => ({ ...prev, [name]: value ? parseInt(value) : undefined }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        onSave(formData as KanbanTask);
    };

    const isEditing = !!task.id;
    const taskPriorityTranslations: Record<TaskPriority, TranslationKey> = { Low: 'low', Medium: 'medium', High: 'high' };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '900px'} },
                React.createElement("form", { onSubmit: handleSubmit },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, isEditing ? t('editKanbanActivity') : t('createKanbanActivity')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("nav", { className: "tabs-nav" },
                            React.createElement("button", { type: "button", className: `tab-item ${activeTab === 'general' ? 'active' : ''}`, onClick: () => setActiveTab('general') }, t('generalActivityInfo')),
                            React.createElement("button", { type: "button", className: `tab-item ${activeTab === 'approvers' ? 'active' : ''}`, onClick: () => setActiveTab('approvers') }, t('approvers'))
                        ),
                        React.createElement("div", { className: "tab-content" },
                            activeTab === 'general' && React.createElement("div", { className: "kanban-task-form" },
                                React.createElement("div", { className: "form-group full-width" },
                                    React.createElement("label", { htmlFor: "kanban-desc" }, t('kanbanDesc') + '*'),
                                    React.createElement("textarea", { id: "kanban-desc", name: "description", value: formData.description || '', onChange: handleChange, required: true, rows: 3 })
                                ),
                                React.createElement("div", { className: "form-group" },
                                    React.createElement("label", { htmlFor: "kanban-due" }, t('dueDate')),
                                    React.createElement("input", { type: "date", id: "kanban-due", name: "dueDate", value: formData.dueDate || '', onChange: handleChange })
                                ),
                                React.createElement("div", { className: "form-group" },
                                    React.createElement("label", { htmlFor: "kanban-priority" }, t('importance')),
                                    React.createElement("select", { id: "kanban-priority", name: "priority", value: formData.priority || 'Medium', onChange: handleChange },
                                        Object.keys(taskPriorityTranslations).map(p => React.createElement("option", { key: p, value: p }, t(taskPriorityTranslations[p as TaskPriority])))
                                    )
                                ),
                                React.createElement("div", { className: "form-group" },
                                    React.createElement("label", { htmlFor: "kanban-sprint" }, t('sprintNumber')),
                                    React.createElement("input", { type: "number", id: "kanban-sprint", name: "sprintNumber", value: formData.sprintNumber || '', onChange: handleChange, min: "1", max: sprintCount })
                                ),
                                React.createElement("div", { className: "form-group" },
                                    React.createElement("label", { htmlFor: "kanban-assigned" }, t('assignedTo')),
                                    React.createElement("select", { id: "kanban-assigned", name: "assignedToId", value: formData.assignedToId || '', onChange: handleChange },
                                        React.createElement("option", { value: "" }, t('unassigned')),
                                        teamMembers.map(m => React.createElement("option", { key: m.id, value: m.id }, m.username))
                                    )
                                )
                            ),
                            activeTab === 'approvers' && React.createElement("div", { className: "kanban-task-form" },
                                React.createElement("div", { className: "form-group" },
                                    React.createElement("label", { htmlFor: "kanban-approver1" }, t('approver1')),
                                    React.createElement("select", { id: "kanban-approver1", name: "approver1Id", value: formData.approver1Id || '', onChange: handleChange },
                                        React.createElement("option", { value: "", disabled: true }, t('selectUser')),
                                        teamMembers.map(m => React.createElement("option", { key: m.id, value: m.id }, m.username))
                                    )
                                ),
                                React.createElement("div", { className: "form-group" },
                                    React.createElement("label", { htmlFor: "kanban-approver2" }, t('approver2')),
                                    React.createElement("select", { id: "kanban-approver2", name: "approver2Id", value: formData.approver2Id || '', onChange: handleChange },
                                        React.createElement("option", { value: "" }, t('none')),
                                        teamMembers.map(m => React.createElement("option", { key: m.id, value: m.id }, m.username))
                                    )
                                ),
                                React.createElement("div", { className: "form-group" },
                                    React.createElement("label", { htmlFor: "kanban-approver3" }, t('approver3')),
                                    React.createElement("select", { id: "kanban-approver3", name: "approver3Id", value: formData.approver3Id || '', onChange: handleChange },
                                        React.createElement("option", { value: "" }, t('none')),
                                        teamMembers.map(m => React.createElement("option", { key: m.id, value: m.id }, m.username))
                                    )
                                )
                            )
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        React.createElement("button", { type: "submit", className: "save-btn" }, t('saveTask')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};

export const RiskModal = ({ isOpen, onClose, onSave, risk, users, isEditing }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (risk: ProjectRisk | Omit<ProjectRisk, 'id'>) => void;
    risk: ProjectRisk | Omit<ProjectRisk, 'id'> | null;
    users: User[];
    isEditing: boolean;
}): ReactElement | null => {
    const { t } = useContext(LocalizationContext);
    const [formData, setFormData] = useState<Partial<ProjectRisk>>({});

    useEffect(() => {
        if (isOpen) {
            setFormData(risk || {
                description: '',
                probability: 'Low',
                impact: 'Low',
                responsePlan: '',
                assignedTo: ''
            });
        }
    }, [risk, isOpen]);

    if (!isOpen) return null;

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => prev ? { ...prev, [name]: value } : null);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (formData.description && formData.responsePlan && formData.assignedTo) {
            onSave(formData as (ProjectRisk | Omit<ProjectRisk, 'id'>));
        } else {
            alert(t('fillRiskFields'));
        }
    };

    const probabilityOptions: ProjectRisk['probability'][] = ['Low', 'Medium', 'High'];
    const impactOptions: ProjectRisk['impact'][] = ['Low', 'Medium', 'High'];
    const levelTranslations: Record<ProjectRisk['probability'], string> = { Low: t('low'), Medium: t('medium'), High: t('high') };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation() },
                React.createElement("form", { onSubmit: handleSubmit },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, isEditing ? t('editRisk') : t('addNewRisk')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "risk-desc" }, t('riskDescription')),
                            React.createElement("textarea", { id: "risk-desc", name: "description", value: formData.description || '', onChange: handleChange, required: true, rows: 3 })
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "risk-prob" }, t('probability')),
                            React.createElement("select", { id: "risk-prob", name: "probability", value: formData.probability, onChange: handleChange },
                                probabilityOptions.map(p => React.createElement("option", { key: p, value: p }, levelTranslations[p]))
                            )
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "risk-impact" }, t('impact')),
                            React.createElement("select", { id: "risk-impact", name: "impact", value: formData.impact, onChange: handleChange },
                                impactOptions.map(i => React.createElement("option", { key: i, value: i }, levelTranslations[i]))
                            )
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "risk-response" }, t('responsePlan')),
                            React.createElement("textarea", { id: "risk-response", name: "responsePlan", value: formData.responsePlan || '', onChange: handleChange, required: true, rows: 3 })
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "risk-assigned" }, t('assignedTo')),
                            React.createElement("select", { id: "risk-assigned", name: "assignedTo", value: formData.assignedTo || '', onChange: handleChange, required: true },
                                React.createElement("option", { value: "" }, t('selectUser')),
                                users.map(user => 
                                    React.createElement("option", { key: user.id, value: user.username }, user.username)
                                )
                            )
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        React.createElement("button", { type: "submit", className: "save-btn" }, isEditing ? t('updateRisk') : t('addRisk')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};

// --- NEWLY ADDED MODALS ---

export const HolidayReasonModal = ({ date, onSave, onClose }: { date: string, onSave: (reason: string) => void, onClose: () => void }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [reason, setReason] = useState('');

    const handleSave = () => {
        if (reason.trim()) {
            onSave(reason);
        }
    };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '400px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, `${t('add')} ${t('holidays')} - ${date}`),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "holiday-reason" }, t('holidayReason')),
                        React.createElement("input", {
                            type: "text",
                            id: "holiday-reason",
                            value: reason,
                            onChange: (e: ChangeEvent<HTMLInputElement>) => setReason(e.target.value),
                            autoFocus: true,
                            required: true,
                            onKeyDown: (e) => e.key === 'Enter' && handleSave()
                        })
                    )
                ),
                React.createElement("div", { className: "modal-footer" },
                    React.createElement("button", { onClick: handleSave, className: "action-button" }, t('save')),
                    React.createElement("button", { onClick: onClose, className: "cancel-btn" }, t('cancel'))
                )
            )
        )
    );
};

export const SpecificHolidaysListModal = ({ holidays, onClose }: { holidays: SpecificHoliday[], onClose: () => void }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const sortedHolidays = useMemo(() => [...holidays].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()), [holidays]);

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '600px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, t('specificHolidaysList')),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body", style: { maxHeight: '60vh', overflowY: 'auto' } },
                    sortedHolidays.length > 0 ? (
                        React.createElement("table", { className: "users-table" },
                            React.createElement("thead", null, React.createElement("tr", null,
                                React.createElement("th", null, t('startDate')),
                                React.createElement("th", null, t('reason'))
                            )),
                            React.createElement("tbody", null,
                                sortedHolidays.map(holiday => (
                                    React.createElement("tr", { key: holiday.date },
                                        React.createElement("td", null, formatDate(holiday.date)),
                                        React.createElement("td", null, holiday.reason)
                                    )
                                ))
                            )
                        )
                    ) : (
                        React.createElement("p", null, t('noHolidaysDefined'))
                    )
                )
            )
        )
    );
};

export const StatusUpdateModal = ({ isOpen, onClose, onSave, statusUpdate }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (description: string) => void;
    statusUpdate: Partial<ProjectStatusUpdate> | null;
}): ReactElement | null => {
    const { t } = useContext(LocalizationContext);
    const [description, setDescription] = useState('');

    useEffect(() => {
        if (statusUpdate) {
            setDescription(statusUpdate.description || '');
        } else {
            setDescription('');
        }
    }, [statusUpdate]);

    if (!isOpen) return null;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        onSave(description);
    };

    const isEditing = !!(statusUpdate && statusUpdate.id);

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation() },
                React.createElement("form", { onSubmit: handleSubmit },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, isEditing ? t('updateStatus') : t('addStatus')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "status-desc" }, t('description')),
                            React.createElement("textarea", {
                                id: "status-desc",
                                value: description,
                                onChange: (e: ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value),
                                required: true,
                                rows: 4,
                                autoFocus: true
                            })
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        React.createElement("button", { type: "submit", className: "save-btn" }, isEditing ? t('update') : t('add')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};

export const DocumentModal = ({ isOpen, onClose, onSave }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (doc: Omit<ProjectDocument, 'id'>) => void;
}): ReactElement | null => {
    const { t } = useContext(LocalizationContext);
    const [description, setDescription] = useState('');
    const [type, setType] = useState<ProjectDocument['type']>('Report');
    const [file, setFile] = useState<File | null>(null);

    if (!isOpen) return null;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (file && description) {
            onSave({
                name: file.name,
                description,
                type
            });
        } else {
            alert(t('selectFileAndDesc'));
        }
    };
    
    const docTypeTranslations: Record<ProjectDocument['type'], TranslationKey> = {
        'Report': 'report',
        'Letter': 'letter',
        'Meeting Minutes': 'meetingMinutes',
        'Other': 'other'
    };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation() },
                React.createElement("form", { onSubmit: handleSubmit },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, t('addDocument')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "doc-desc" }, t('docDescription') + '*'),
                            React.createElement("input", { type: "text", id: "doc-desc", value: description, onChange: (e: ChangeEvent<HTMLInputElement>) => setDescription(e.target.value), required: true })
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "doc-type" }, t('docType')),
                            React.createElement("select", { id: "doc-type", value: type, onChange: (e: ChangeEvent<HTMLSelectElement>) => setType(e.target.value as any) },
                                Object.keys(docTypeTranslations).map(key => (
                                   React.createElement("option", { key: key, value: key }, t(docTypeTranslations[key as ProjectDocument['type']]))
                                ))
                            )
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "doc-file" }, t('docFile') + '*'),
                            React.createElement("input", { type: "file", id: "doc-file", onChange: (e: ChangeEvent<HTMLInputElement>) => setFile(e.target.files ? e.target.files[0] : null), required: true })
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        React.createElement("button", { type: "submit", className: "save-btn" }, t('add')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};

const OrgTreeNode = ({ node, onNodeClick }: { node: EnrichedProject | { name: string, children: any[], isUnit?: boolean }, onNodeClick: (project: Project) => void }) => {
    const { t } = useContext(LocalizationContext);
    
    if ('isUnit' in node) { // It's a unit node
        return React.createElement("li", null,
            React.createElement("div", { className: "tree-node unit" },
                React.createElement("div", null, node.name)
            ),
            node.children.length > 0 && React.createElement("ul", null,
                node.children.map((child, index) => React.createElement(OrgTreeNode, { key: 'id' in child ? child.id : index, node: child, onNodeClick: onNodeClick }))
            )
        );
    }
    
    const project = node as EnrichedProject;

    return React.createElement("li", null,
        React.createElement("div", {
            className: "tree-node project"
        },
            React.createElement("div", { className: "org-project-header" },
                React.createElement("span", { 
                    className: "org-project-name",
                    onClick: () => onNodeClick(project),
                    style: { cursor: 'pointer' }
                }, project.name),
                React.createElement("button", {
                    type: "button",
                    onClick: () => onNodeClick(project),
                    className: "action-icon",
                    "aria-label": t('viewDashboard'),
                    title: t('viewDashboard')
                }, React.createElement("span", { className: "material-symbols-outlined" }, "dashboard"))
            ),
            React.createElement(StackedProgressBar, { actual: project.actualProgress, planned: project.plannedProgress, showLabel: true })
        )
    );
};

export const OrgChartModal = ({ isOpen, onClose, projects, calendars, onNavigate }: {
    isOpen: boolean;
    onClose: () => void;
    projects: Project[];
    calendars: Calendar[];
    onNavigate: (page: string, context?: any) => void;
}): ReactElement | null => {
    const { t } = useContext(LocalizationContext);

    const enrichedProjects = useMemo(() => {
        return projects
            .filter(p => p.approvalStatus === 'Approved')
            .map(p => enrichProjectWithProgress(p, calendars));
    }, [projects, calendars]);
    
    const projectTree = useMemo(() => {
        const root = { name: t('organization'), children: [], isUnit: true };
        const units: Record<string, { name: string, children: EnrichedProject[], isUnit: boolean }> = {};
        
        enrichedProjects.forEach(p => {
            const unitName = p.owningUnit || 'Unassigned';
            if (!units[unitName]) {
                units[unitName] = { name: unitName, children: [], isUnit: true };
                root.children.push(units[unitName]);
            }
            units[unitName].children.push(p);
        });
        
        return root;
    }, [enrichedProjects, t]);

    const handleNodeClick = (project: Project) => {
        onClose();
        onNavigate('project_dashboard_details', { project, from: 'dashboard_hub' });
    };

    if (!isOpen) return null;

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content org-chart-modal", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation() },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, t('organizationalDistributionProjects')),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    React.createElement("div", { className: "org-chart-tree" },
                        React.createElement("ul", null,
                            React.createElement(OrgTreeNode, { node: projectTree, onNodeClick: handleNodeClick })
                        )
                    )
                )
            )
        )
    );
};

export const ActionHistoryModal = ({ actionId, users, progressUpdates, actions, onClose }: {
    actionId: number;
    users: User[];
    progressUpdates: ProgressUpdate[];
    actions: ActionItem[];
    onClose: () => void;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const action = useMemo(() => actions.find(a => a.id === actionId), [actions, actionId]);
    const history = useMemo(() =>
        progressUpdates
            .filter(up => up.actionId === actionId)
            .sort((a,b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime())
    , [progressUpdates, actionId]);

    const statusTranslations: Record<ProgressUpdateStatus, TranslationKey> = {
        'Pending Approval': 'pendingApproval',
        'Approved': 'approved',
        'Rejected': 'rejected'
    };
    
    const workStatusTranslations: Record<WorkStatus, TranslationKey> = { 'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed' };


    return (
        React.createElement("div", { className: "modal-overlay", onClick: () => onClose() },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '900px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, `${t('activityHistory')}: ${action?.title || ''}`),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    history.length === 0 ? (
                        React.createElement("p", null, t('noHistoryFound'))
                    ) : (
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('submissionDate')),
                                        React.createElement("th", null, t('submitter')),
                                        React.createElement("th", null, t('statusChange')),
                                        React.createElement("th", null, t('submitterComment')),
                                        React.createElement("th", null, t('status')),
                                        React.createElement("th", null, t('reviewerComment'))
                                    )
                                ),
                                React.createElement("tbody", null,
                                    history.map(item => {
                                        const submitter = users.find(u => u.id === item.submittedBy);
                                        const changeDescription = `${t(workStatusTranslations[item.currentStatus as WorkStatus])} -> ${t(workStatusTranslations[item.submittedStatus as WorkStatus])}`;
                                        
                                        return (
                                            React.createElement("tr", { key: item.id },
                                                React.createElement("td", null, formatDate(item.submissionDate)),
                                                React.createElement("td", null, submitter?.username || 'N/A'),
                                                React.createElement("td", null, changeDescription),
                                                React.createElement("td", null, item.submissionComment || '-'),
                                                React.createElement("td", null,
                                                    `${t(statusTranslations[item.status])}${item.reviewDate ? ` ${t('onDate')} ${formatDate(item.reviewDate)}` : ''}`
                                                ),
                                                React.createElement("td", null, item.reviewComment || '-')
                                            )
                                        )
                                    })
                                )
                            )
                        )
                    )
                )
            )
        )
    );
};

export const KanbanStatusUpdateModal = ({ isOpen, onClose, task, onSubmit }: {
    isOpen: boolean;
    onClose: () => void;
    task: EnrichedKanbanTask;
    onSubmit: (taskId: number, newStatus: KanbanStatus, comment: string) => void;
}) => {
    const { t } = useContext(LocalizationContext);
    const [newStatus, setNewStatus] = useState<KanbanStatus>(task.status);
    const [comment, setComment] = useState('');

    useEffect(() => {
        if (isOpen) {
            setNewStatus(task.status);
            setComment('');
        }
    }, [isOpen, task.status]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        onSubmit(task.id, newStatus, comment);
    };

    const statusOptions: KanbanStatus[] = ['To-Do', 'Doing', 'Done'];
    const kanbanStatusTranslations: Record<KanbanStatus, TranslationKey> = { 'To-Do': 'toDo', 'Doing': 'doing', 'Done': 'done' };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '500px' } },
                React.createElement("form", { onSubmit: handleSubmit },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, t('statusChange')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("p", null, React.createElement("strong", null, `${t('activityDescription')}: `), task.description),
                        React.createElement("p", null, React.createElement("strong", null, `${t('currentStatus')}: `), t(kanbanStatusTranslations[task.status])),
                        React.createElement("div", { className: "form-group", style: { marginTop: '1rem' } },
                            React.createElement("label", { htmlFor: "new-status" }, t('statusChange')),
                            React.createElement("select", {
                                id: "new-status",
                                value: newStatus,
                                onChange: (e: ChangeEvent<HTMLSelectElement>) => setNewStatus(e.target.value as KanbanStatus)
                            },
                                statusOptions.map(s => React.createElement("option", { key: s, value: s, disabled: s === task.status }, t(kanbanStatusTranslations[s])))
                            )
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "status-comment" }, t('submissionComment')),
                            React.createElement("textarea", { id: "status-comment", value: comment, onChange: (e: ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value), rows: 3 })
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        React.createElement("button", { type: "submit", className: "save-btn" }, t('send')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};

export const ActionStatusUpdateModal = ({ isOpen, onClose, action, onSubmit }: {
    isOpen: boolean;
    onClose: () => void;
    action: ActionItem;
    onSubmit: (actionId: number, newStatus: WorkStatus, currentStatus: WorkStatus, comment: string) => void;
}) => {
    const { t } = useContext(LocalizationContext);
    const [newStatus, setNewStatus] = useState<WorkStatus>(action.status);
    const [comment, setComment] = useState('');

    useEffect(() => {
        if (isOpen) {
            setNewStatus(action.status);
            setComment('');
        }
    }, [isOpen, action.status]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        onSubmit(action.id, newStatus, action.status, comment);
    };

    const statusOptions: WorkStatus[] = ['Planning', 'In Progress', 'On Hold', 'Completed'];
    const workStatusTranslations: Record<WorkStatus, TranslationKey> = { 'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed' };

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '500px' } },
                React.createElement("form", { onSubmit: handleSubmit },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, t('actionStatusChange')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("p", null, React.createElement("strong", null, `${t('actionTitle')}: `), action.title),
                        React.createElement("p", null, React.createElement("strong", null, `${t('currentStatus')}: `), t(workStatusTranslations[action.status])),
                        React.createElement("div", { className: "form-group", style: { marginTop: '1rem' } },
                            React.createElement("label", { htmlFor: "new-action-status" }, t('statusChange')),
                            React.createElement("select", {
                                id: "new-action-status",
                                value: newStatus,
                                onChange: (e: ChangeEvent<HTMLSelectElement>) => setNewStatus(e.target.value as WorkStatus)
                            },
                                statusOptions.map(s => React.createElement("option", { key: s, value: s, disabled: s === action.status }, t(workStatusTranslations[s])))
                            )
                        ),
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "action-status-comment" }, t('submissionComment')),
                            React.createElement("textarea", { id: "action-status-comment", value: comment, onChange: (e: ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value), rows: 3 })
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        React.createElement("button", { type: "submit", className: "save-btn" }, t('send')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};

export const ApprovalHistoryModal = ({ progressUpdates, projects, actions, users, allProcessedActivities, onClose }: {
    progressUpdates: ProgressUpdate[];
    projects: Project[];
    actions: ActionItem[];
    users: User[];
    allProcessedActivities: Map<string, ProjectActivity>;
    onClose: () => void;
}) => {
    const { t } = useContext(LocalizationContext);

    const history = useMemo(() => {
        return progressUpdates
            .filter(up => up.status === 'Approved' || up.status === 'Rejected')
            .sort((a,b) => new Date(b.reviewDate!).getTime() - new Date(a.reviewDate!).getTime())
            .map(up => {
                let itemName = 'N/A';
                let itemType = 'N/A';
                if (up.activityId) {
                    const activity = allProcessedActivities.get(up.activityId);
                    itemName = activity?.name || 'Unknown Activity';
                    itemType = t('waterfallTasks');
                } else if (up.taskId) {
                    const project = projects.find(p => p.id === up.projectId);
                    const task = project?.kanbanTasks?.find(t => t.id === up.taskId);
                    itemName = task?.description || 'Unknown Task';
                    itemType = t('agileTasks');
                } else if (up.actionId) {
                    const action = actions.find(a => a.id === up.actionId);
                    itemName = action?.title || 'Unknown Action';
                    itemType = t('actionsGroup');
                }
                const submitter = users.find(u => u.id === up.submittedBy);
                return { ...up, itemName, itemType, submitterName: submitter?.username };
            });
    }, [progressUpdates, allProcessedActivities, projects, actions, users, t]);
    
    return (
         React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '1200px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, t('transactionHistory')),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    history.length === 0 ? (
                        React.createElement("p", null, t('noHistoryFound'))
                    ) : (
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null,
                                    React.createElement("tr", null,
                                        React.createElement("th", null, t('decisionDate')),
                                        React.createElement("th", null, t('decision')),
                                        React.createElement("th", null, t('description')),
                                        React.createElement("th", null, t('docType')),
                                        React.createElement("th", null, t('submitter')),
                                        React.createElement("th", null, t('reviewerComment')),
                                    )
                                ),
                                React.createElement("tbody", null,
                                    history.map(item => (
                                        React.createElement("tr", { key: item.id },
                                            React.createElement("td", null, item.reviewDate ? formatDate(item.reviewDate) : '-'),
                                            React.createElement("td", null, t(item.status === 'Approved' ? 'approved' : 'rejected')),
                                            React.createElement("td", null, item.itemName),
                                            React.createElement("td", null, item.itemType),
                                            React.createElement("td", null, item.submitterName || 'N/A'),
                                            React.createElement("td", null, item.reviewComment || '-')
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

export const DelegationModal = ({ isOpen, onClose, taskName, users, currentUserId, onSave }: {
    isOpen: boolean;
    onClose: () => void;
    taskName: string;
    users: User[];
    currentUserId: number;
    onSave: (delegateeId: number) => void;
}) => {
    const { t } = useContext(LocalizationContext);
    const [delegateeId, setDelegateeId] = useState<number | ''>('');

    const availableUsers = useMemo(() => users.filter(u => u.isActive && u.id !== currentUserId), [users, currentUserId]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (delegateeId) {
            onSave(Number(delegateeId));
        }
    };

    if (!isOpen) return null;

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '500px' } },
                React.createElement("form", { onSubmit: handleSubmit },
                    React.createElement("div", { className: "modal-header" },
                        React.createElement("h3", null, `${t('delegate')}: ${taskName}`),
                        React.createElement("button", { type: "button", onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                    ),
                    React.createElement("div", { className: "modal-body" },
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "delegatee" }, t('selectDelegatee')),
                            React.createElement("select", {
                                id: "delegatee",
                                value: delegateeId,
                                onChange: (e: ChangeEvent<HTMLSelectElement>) => setDelegateeId(Number(e.target.value)),
                                required: true,
                                autoFocus: true
                            },
                                React.createElement("option", { value: "", disabled: true }, t('selectUser')),
                                availableUsers.map(user => React.createElement("option", { key: user.id, value: user.id }, user.username))
                            )
                        )
                    ),
                    React.createElement("div", { className: "modal-footer" },
                        React.createElement("button", { type: "submit", className: "save-btn", disabled: !delegateeId }, t('delegate')),
                        React.createElement("button", { type: "button", onClick: onClose, className: "cancel-btn" }, t('cancel'))
                    )
                )
            )
        )
    );
};

export const MyDelegationsModal = ({ isOpen, onClose, delegations, projects, actions, users, onDeactivate }: {
    isOpen: boolean;
    onClose: () => void;
    delegations: Delegation[];
    projects: Project[];
    actions: ActionItem[];
    users: User[];
    onDeactivate: (delegationId: number) => void;
}) => {
    const { t } = useContext(LocalizationContext);

    const enrichedDelegations = useMemo(() => {
        return delegations.map(d => {
            let itemName = 'N/A';
            if (d.type === 'action') {
                itemName = actions.find(a => a.id === d.itemId)?.title || 'N/A';
            } else if (d.projectId) {
                const project = projects.find(p => p.id === d.projectId);
                if (project) {
                    if (d.type === 'waterfall' && project.schedule) {
                        itemName = project.schedule.find(a => a.id === d.itemId)?.name || 'N/A';
                    } else if (d.type === 'agile' && project.kanbanTasks) {
                        itemName = project.kanbanTasks.find(t => t.id === d.itemId)?.description || 'N/A';
                    }
                }
            }
            const delegatee = users.find(u => u.id === d.delegateeId);
            return { ...d, itemName, delegateeName: delegatee?.username || 'N/A' };
        });
    }, [delegations, projects, actions, users]);
    
    if (!isOpen) return null;

    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation(), style: { maxWidth: '800px' } },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, t('delegationList')),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body" },
                    enrichedDelegations.length === 0 ? (
                        React.createElement("p", null, t('noDelegations'))
                    ) : (
                        React.createElement("div", { className: "table-responsive" },
                            React.createElement("table", { className: "users-table" },
                                React.createElement("thead", null, React.createElement("tr", null,
                                    React.createElement("th", null, t('activityDescription')),
                                    React.createElement("th", null, t('delegatedTo')),
                                    React.createElement("th", null, t('delegationDate')),
                                    React.createElement("th", null, t('actions'))
                                )),
                                React.createElement("tbody", null,
                                    enrichedDelegations.map(d => (
                                        React.createElement("tr", { key: d.id },
                                            React.createElement("td", null, d.itemName),
                                            React.createElement("td", null, d.delegateeName),
                                            React.createElement("td", null, formatDate(d.delegationDate)),
                                            React.createElement("td", { className: "action-cell" },
                                                React.createElement("button", { onClick: () => onDeactivate(d.id), className: "reject-btn" }, t('deactivate'))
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

const WBSNode = ({ node, onNodeClick }: { node: ProjectActivity, onNodeClick: (node: ProjectActivity) => void }) => {
    const { t } = useContext(LocalizationContext);
    return React.createElement("li", null,
        React.createElement("div", {
            className: "tree-node project", // Re-use project style from org chart
        },
            React.createElement("div", { className: "org-project-header" },
                React.createElement("span", {
                    className: "org-project-name",
                    style: { cursor: 'pointer' },
                    onClick: () => onNodeClick(node)
                }, `${node.wbsCode ? `${node.wbsCode} - ` : ''}${node.name}`),
                React.createElement("button", {
                    type: "button",
                    onClick: () => onNodeClick(node),
                    className: "action-icon",
                    "aria-label": t('details'),
                    title: t('details')
                }, React.createElement("span", { className: "material-symbols-outlined" }, "info"))
            ),
            React.createElement(StackedProgressBar, { actual: node.actualProgress, planned: node.plannedProgress || 0, showLabel: true })
        ),
        node.children && node.children.length > 0 && React.createElement("ul", null,
            node.children.map(child => React.createElement(WBSNode, { key: child.id, node: child, onNodeClick: onNodeClick }))
        )
    );
};

export const WBSModal = ({ root, onClose, onNodeClick }: {
    root: ProjectActivity;
    onClose: () => void;
    onNodeClick: (activity: ProjectActivity) => void;
}) => {
    const { t } = useContext(LocalizationContext);
    
    return (
        React.createElement("div", { className: "modal-overlay", onClick: onClose },
            React.createElement("div", { className: "modal-content wbs-modal", onClick: (e: MouseEvent<HTMLDivElement>) => e.stopPropagation() },
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h3", null, t('wbsTitle')),
                    React.createElement("button", { onClick: onClose, className: "modal-close-button" }, React.createElement("span", { className: "material-symbols-outlined" }, "close"))
                ),
                React.createElement("div", { className: "modal-body org-chart-modal" }, // Re-use org chart modal styles
                    React.createElement("div", { className: "org-chart-tree" },
                        React.createElement("ul", null,
                            React.createElement(WBSNode, { node: root, onNodeClick: onNodeClick })
                        )
                    )
                )
            )
        )
    );
};