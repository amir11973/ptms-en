

import React, { useMemo, useContext, ChangeEvent, ReactElement } from 'react';
import { LocalizationContext } from '../context';
import { User, Project, Calendar, TranslationKey, WorkStatus, ActionItem } from '../types';

export const ProjectCharterForm = ({ projectData, setProjectData, users, calendars, owningUnits, projectStatuses }: { 
    projectData: Partial<Project>, 
    setProjectData: (data: Partial<Project>) => void, 
    users: User[], 
    calendars: any[], 
    owningUnits: string[],
    projectStatuses: string[]
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const projectManagers = useMemo(() => 
        users.filter(u => u.role === 'Project Manager' || u.role === 'Admin'), 
        [users]
    );

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'projectManagerId' || name === 'calendarId') {
            setProjectData({ ...projectData, [name]: value ? parseInt(value, 10) : null });
        } else if (name === 'sprintCount') {
            setProjectData({ ...projectData, [name]: parseInt(value, 10) || 1 });
        } else if (name === 'cost') {
            const numericValue = parseInt(value.replace(/[^0-9]/g, ''), 10);
            setProjectData({ ...projectData, cost: isNaN(numericValue) ? undefined : numericValue });
        }
        else {
            setProjectData({ ...projectData, [name]: value });
        }
    };
    
    const formattedCost = useMemo(() => {
        if (projectData.cost === undefined || projectData.cost === null) return '';
        if (projectData.cost === 0) return '0';
        return new Intl.NumberFormat('en-US').format(projectData.cost);
    }, [projectData.cost]);

    const statusTranslations: Record<string, TranslationKey> = {
        'Planning': 'planning',
        'In Progress': 'inProgress',
        'On Hold': 'onHold',
        'Completed': 'completed'
    };

    return (
        React.createElement("form", { className: "charter-form" },
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "name" }, t('projectName') + '*'),
                React.createElement("input", { type: "text", id: "name", name: "name", value: projectData.name || '', onChange: handleChange, required: true })
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "projectManagerId" }, t('projectManager') + '*'),
                React.createElement("select", { id: "projectManagerId", name: "projectManagerId", value: projectData.projectManagerId || '', onChange: handleChange, required: true },
                    React.createElement("option", { value: "" }, t('selectAManager')),
                    projectManagers.map(pm => (
                        React.createElement("option", { key: pm.id, value: pm.id }, pm.username)
                    ))
                )
            ),
             React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "calendarId" }, t('projectCalendar') + '*'),
                React.createElement("select", { id: "calendarId", name: "calendarId", value: projectData.calendarId || '', onChange: handleChange, required: true },
                    calendars.map(c => (
                        React.createElement("option", { key: c.id, value: c.id }, c.name)
                    ))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "status" }, t('status') + '*'),
                React.createElement("select", { id: "status", name: "status", value: projectData.status || 'Planning', onChange: handleChange, required: true },
                    projectStatuses.map(statusKey => (
                         React.createElement("option", { key: statusKey, value: statusKey }, t(statusTranslations[statusKey] || statusKey as any))
                    ))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "startDate" }, t('startDate') + '*'),
                React.createElement("input", { type: "date", id: "startDate", name: "startDate", value: projectData.startDate || '', onChange: handleChange, required: true })
            ),
             React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "endDate" }, t('endDate') + '*'),
                React.createElement("input", { type: "date", id: "endDate", name: "endDate", value: projectData.endDate || '', onChange: handleChange, required: true })
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "owningUnit" }, t('owningUnit') + '*'),
                React.createElement("select", { id: "owningUnit", name: "owningUnit", value: projectData.owningUnit || '', onChange: handleChange, required: true },
                    React.createElement("option", { value: "" }, t('selectAUnit')),
                    owningUnits.map(unit => (
                        React.createElement("option", { key: unit, value: unit }, unit)
                    ))
                )
            ),
            projectData.type === 'agile' && React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "sprintCount" }, t('sprintCount') + '*'),
                React.createElement("input", { type: "number", id: "sprintCount", name: "sprintCount", value: projectData.sprintCount || 1, onChange: handleChange, required: true, min: "1" })
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "cost" }, t('cost')),
                React.createElement("input", { type: "text", id: "cost", name: "cost", value: formattedCost || '', onChange: handleChange, placeholder: "1,000,000", inputMode: "numeric" })
            ),
            React.createElement("div", { className: "form-group full-width" },
                React.createElement("label", { htmlFor: "goal" }, t('projectGoal')),
                React.createElement("textarea", { id: "goal", name: "goal", value: projectData.goal || '', onChange: handleChange })
            ),
             React.createElement("div", { className: "form-group full-width" },
                React.createElement("label", { htmlFor: "requirements" }, t('projectRequirements')),
                React.createElement("textarea", { id: "requirements", name: "requirements", value: projectData.requirements || '', onChange: handleChange })
            ),
            React.createElement("div", { className: "form-group full-width" },
                React.createElement("label", { htmlFor: "description" }, t('description')),
                React.createElement("textarea", { id: "description", name: "description", value: projectData.description || '', onChange: handleChange })
            )
        )
    );
};

export const ActionForm = ({ actionData, setActionData, users, calendars, projects, owningUnits, isProjectLocked = false }: {
    actionData: Partial<ActionItem>;
    setActionData: (data: Partial<ActionItem>) => void;
    users: User[];
    calendars: Calendar[];
    projects: Project[];
    owningUnits: string[];
    isProjectLocked?: boolean;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'responsibleUserId' || name === 'calendarId' || name.startsWith('approver') || name === 'projectId') {
            setActionData({ ...actionData, [name]: value ? parseInt(value, 10) : null });
        } else {
            setActionData({ ...actionData, [name]: value });
        }
    };
    
    const workStatusTranslations: Record<WorkStatus, TranslationKey> = { 'Planning': 'planning', 'In Progress': 'inProgress', 'On Hold': 'onHold', 'Completed': 'completed' };

    return (
        React.createElement("form", { className: "charter-form", style: { gridTemplateColumns: '1fr 1fr 1fr'} },
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "title" }, t('actionTitle') + '*'),
                React.createElement("input", { type: "text", id: "title", name: "title", value: actionData.title || '', onChange: handleChange, required: true })
            ),
             React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "projectId" }, t('relatedProject')),
                React.createElement("select", { id: "projectId", name: "projectId", value: actionData.projectId || '', onChange: handleChange, disabled: isProjectLocked },
                    React.createElement("option", { value: "" }, t('none')),
                    projects.filter(p => p.approvalStatus === 'Approved').map(project => (
                        React.createElement("option", { key: project.id, value: project.id }, project.name)
                    ))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "responsibleUserId" }, t('responsiblePerson') + '*'),
                React.createElement("select", { id: "responsibleUserId", name: "responsibleUserId", value: actionData.responsibleUserId || '', onChange: handleChange, required: true },
                    React.createElement("option", { value: "" }, t('selectUser')),
                    users.map(user => (
                        React.createElement("option", { key: user.id, value: user.id }, user.username)
                    ))
                )
            ),
             React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "status" }, t('status')),
                React.createElement("select", { id: "status", name: "status", value: actionData.status || 'Planning', disabled: true },
                    Object.keys(workStatusTranslations).map(s => React.createElement("option", { key: s, value: s }, t(workStatusTranslations[s as WorkStatus])))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "calendarId" }, t('actionCalendar') + '*'),
                React.createElement("select", { id: "calendarId", name: "calendarId", value: actionData.calendarId || '', onChange: handleChange, required: true },
                    calendars.map(c => (
                        React.createElement("option", { key: c.id, value: c.id }, c.name)
                    ))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "owningUnit" }, t('owningUnit') + '*'),
                React.createElement("select", { id: "owningUnit", name: "owningUnit", value: actionData.owningUnit || '', onChange: handleChange, required: true },
                    React.createElement("option", { value: "" }, t('selectAUnit')),
                    owningUnits.map(unit => (
                        React.createElement("option", { key: unit, value: unit }, unit)
                    ))
                )
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "startDate" }, t('startDate') + '*'),
                React.createElement("input", { type: "date", id: "startDate", name: "startDate", value: actionData.startDate || '', onChange: handleChange, required: true })
            ),
            React.createElement("div", { className: "form-group" },
                React.createElement("label", { htmlFor: "endDate" }, t('endDate') + '*'),
                React.createElement("input", { type: "date", id: "endDate", name: "endDate", value: actionData.endDate || '', onChange: handleChange, required: true })
            ),
            React.createElement("div", { className: "form-group full-width" },
                React.createElement("label", { htmlFor: "description" }, t('actionDescription')),
                React.createElement("textarea", { id: "description", name: "description", value: actionData.description || '', onChange: handleChange, rows: 4 })
            )
        )
    );
};