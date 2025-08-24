


import React, { useState, useContext, useEffect, useMemo, MouseEvent, ReactElement, ChangeEvent } from 'react';
import { LocalizationContext } from '../context';
import { User, Calendar, ActionItem, Project, TranslationKey, WorkStatus } from '../types';
import { getISODateString } from '../utils';
import { ActionForm } from '../components/Forms';


export const ActionDefinitionPage = ({ onNavigate, onSaveAction, users, calendars, projects, existingAction, pageContext, setInfoModal, owningUnits }: {
    onNavigate: (page: string, context?: any) => void;
    onSaveAction: (action: ActionItem, context?: any) => void;
    users: User[];
    calendars: Calendar[];
    projects: Project[];
    existingAction?: ActionItem | null;
    pageContext?: any;
    setInfoModal: (modal: { title: string, message: string } | null) => void;
    owningUnits: string[];
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const isEditing = !!existingAction;
    const [activeTab, setActiveTab] = useState('info');
    const [actionData, setActionData] = useState<Partial<ActionItem>>(
        existingAction || {
            title: '',
            description: '',
            responsibleUserId: null,
            approver1Id: null,
            approver2Id: null,
            approver3Id: null,
            status: 'Planning',
            calendarId: calendars.find(c => c.isDefault)?.id || 1,
            startDate: getISODateString(),
            endDate: getISODateString(),
            owningUnit: '',
            projectId: pageContext?.relatedProject?.id || undefined,
        }
    );

    useEffect(() => {
        if (existingAction) {
            setActionData(existingAction);
        } else {
             setActionData({
                title: '',
                description: '',
                responsibleUserId: null,
                approver1Id: null,
                approver2Id: null,
                approver3Id: null,
                status: 'Planning',
                calendarId: calendars.find(c => c.isDefault)?.id || 1,
                startDate: getISODateString(),
                endDate: getISODateString(),
                owningUnit: '',
                projectId: pageContext?.relatedProject?.id || undefined,
            });
        }
    }, [existingAction, pageContext?.relatedProject, calendars]);
    
    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'responsibleUserId' || name === 'calendarId' || name.startsWith('approver') || name === 'projectId') {
            setActionData({ ...actionData, [name]: value ? parseInt(value, 10) : null });
        } else {
            setActionData({ ...actionData, [name]: value });
        }
    };

    const handleSave = (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        if (!actionData.title || !actionData.responsibleUserId || !actionData.approver1Id || !actionData.startDate || !actionData.endDate || !actionData.owningUnit) {
            setInfoModal({ title: t('error'), message: t('fillRequiredFields') });
            setActiveTab(actionData.approver1Id ? 'info' : 'approvers');
            return;
        }

        const finalActionData: ActionItem = {
            id: actionData.id || Date.now(),
            ...actionData,
        } as ActionItem;

        onSaveAction(finalActionData, pageContext);
    };

    const actionTabs = [
        { id: 'info', name: t('generalInformation') },
        { id: 'approvers', name: t('approvers') }
    ];

    const backIcon = 'arrow_back';
    const isProjectLocked = !!pageContext?.relatedProject;
    
    const handleBackClick = () => {
        if (pageContext?.fromProject) {
            const project = projects.find(p => p.id === pageContext.fromProject);
            if (project) {
                onNavigate(`create_${project.type}_details`, { project, type: project.type, initialTab: 'actions' });
                return;
            }
        }
        const backTarget = pageContext?.from || 'main';
        onNavigate(backTarget);
    };
    
    const renderTabContent = () => {
        switch(activeTab) {
            case 'info':
                return React.createElement(ActionForm, { actionData: actionData, setActionData: setActionData, users: users, calendars: calendars, projects: projects, owningUnits: owningUnits, isProjectLocked: isProjectLocked });
            case 'approvers':
                return React.createElement("form", { className: "charter-form", style: { gridTemplateColumns: '1fr 1fr 1fr'} },
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "approver1Id" }, t('approver1') + '*'),
                        React.createElement("select", { id: "approver1Id", name: "approver1Id", value: actionData.approver1Id || '', onChange: handleChange, required: true },
                            React.createElement("option", { value: "" }, t('selectUser')),
                            users.map(user => (
                                React.createElement("option", { key: user.id, value: user.id }, user.username)
                            ))
                        )
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "approver2Id" }, t('approver2')),
                        React.createElement("select", { id: "approver2Id", name: "approver2Id", value: actionData.approver2Id || '', onChange: handleChange },
                            React.createElement("option", { value: "" }, t('none')),
                            users.map(user => (
                                React.createElement("option", { key: user.id, value: user.id }, user.username)
                            ))
                        )
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "approver3Id" }, t('approver3')),
                        React.createElement("select", { id: "approver3Id", name: "approver3Id", value: actionData.approver3Id || '', onChange: handleChange },
                            React.createElement("option", { value: "" }, t('none')),
                            users.map(user => (
                                React.createElement("option", { key: user.id, value: user.id }, user.username)
                            ))
                        )
                    )
                );
            default:
                return null;
        }
    }

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, isEditing ? t('edit') : t('defineAction')),
                React.createElement("button", { onClick: handleBackClick, className: "back-button" },
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            React.createElement("nav", { className: "tabs-nav" },
                actionTabs.map(tab => (
                    React.createElement("button", {
                        key: tab.id,
                        className: `tab-item ${activeTab === tab.id ? 'active' : ''}`,
                        onClick: () => setActiveTab(tab.id),
                    } as React.HTMLAttributes<HTMLButtonElement>, tab.name)
                ))
            ),
            React.createElement("div", { className: "tab-content" },
                renderTabContent()
            ),
             React.createElement("div", { className: "project-details-footer" },
                 React.createElement("button", { onClick: (e) => handleSave(e), className: "save-btn" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, "save"),
                    isEditing ? t('update') : t('saveInformation')
                 )
            )
        )
    );
};