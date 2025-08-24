


import React, { useContext, useState, FormEvent, MouseEvent, ReactElement, useMemo } from 'react';
import { LocalizationContext } from '../context';
import { User, UserRole, TranslationKey } from '../types';


// --- LoginPage ---
export const LoginPage = ({ onLogin, error }: { onLogin: (u: string, p: string) => void, error: string | null }): ReactElement => {
  const { t } = useContext(LocalizationContext);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLogin(username, password);
  };
  
  const logoUrl = "https://parspmi.ir/uploads/c140d7143d9b4d7abbe80a36585770bc.png";

  return (
    React.createElement("div", { className: "login-container" },
      React.createElement("div", { className: "login-form-wrapper" },
        React.createElement("div", { className: "login-header" },
            React.createElement("img", { src: logoUrl, alt: "Company Logo", className: "login-logo" }),
            React.createElement("h3", null, t('mainTitle'))
        ),
        React.createElement("form", { onSubmit: handleSubmit, className: "login-form" },
          React.createElement("div", { className: "form-group" },
            React.createElement("label", { htmlFor: "login-username" }, t('username') + '*'),
            React.createElement("input", {
              id: "login-username",
              type: "text",
              value: username,
              onChange: (e) => setUsername(e.target.value),
              required: true,
              autoFocus: true
            })
          ),
          React.createElement("div", { className: "form-group" },
            React.createElement("label", { htmlFor: "login-password" }, t('password') + '*'),
            React.createElement("input", {
              id: "login-password",
              type: "password",
              value: password,
              onChange: (e) => setPassword(e.target.value),
              required: true
            })
          ),
          error && React.createElement("p", { className: "error-message" }, error),
          React.createElement("button", { type: "submit", className: "login-btn" }, t('login'))
        )
      )
    )
  );
};


// --- MainMenu ---
export const MainMenu = ({ onNavigate, currentUser, overdueProjectsCount, pendingApprovalsCount, taskCenterNotificationCount }: { 
    onNavigate: (page: string) => void, 
    currentUser: User | null,
    overdueProjectsCount: number,
    pendingApprovalsCount: number,
    taskCenterNotificationCount: number
}): ReactElement => {
  const { t } = useContext(LocalizationContext);

  const menuItems = useMemo(() => [
      { name: t('projectAndActionDashboard'), icon: 'dashboard_customize', page: 'dashboard_hub', count: 0 },
      { name: t('projectPortfolio'), icon: 'inventory', page: 'portfolio', count: overdueProjectsCount },
      { name: t('createProject'), icon: 'add_business', page: 'create_project', count: 0 },
      { name: t('defineAction'), icon: 'edit_note', page: 'define_action', count: 0 },
      { name: t('taskCenter'), icon: 'task_alt', page: 'task_center', count: taskCenterNotificationCount },
      { name: t('approvalCenter'), icon: 'approval', page: 'approval_center', count: pendingApprovalsCount },
      { name: t('knowledgeManagement'), icon: 'school', page: 'knowledge_management', count: 0 },
      { name: t('projectStrategyManagement'), icon: 'lan', page: 'strategy_management', count: 0 },
      { name: t('userManagement'), icon: 'manage_accounts', page: 'users', count: 0 },
      { name: t('deleteProjects'), icon: 'delete_forever', page: 'delete_projects', count: 0 },
      { name: t('settings'), icon: 'settings', page: 'settings', count: 0 },
  ], [t, overdueProjectsCount, pendingApprovalsCount, taskCenterNotificationCount]);
    
  return (
    React.createElement("div", { className: "main-menu-container" },
        React.createElement("h2", { className: "main-menu-title" }, t('mainMenuTitle')),
        React.createElement("nav", { className: "main-menu", "aria-label": "Main Menu" },
        menuItems.map((item) => {
            if ((item.page === 'users' || item.page === 'settings' || item.page === 'delete_projects') && currentUser?.role !== 'Admin') {
                return null;
            }
            if ((item.page === 'create_project' || item.page === 'strategy_management' || item.page === 'define_action') && !['Admin', 'Project Manager'].includes(currentUser?.role || '')) {
                return null;
            }
            return (
            React.createElement("a", {
                href: "#",
                className: "menu-item",
                key: item.name,
                role: "button",
                "aria-label": item.name,
                onClick: (e: MouseEvent) => {
                  e.preventDefault();
                  onNavigate(item.page);
                }
            } as React.HTMLAttributes<HTMLAnchorElement>,
                item.count > 0 && React.createElement("span", { className: "notification-badge" }, item.count),
                React.createElement("span", { className: "material-symbols-outlined", "aria-hidden": "true" }, item.icon),
                React.createElement("span", { className: "menu-text" }, item.name)
            )
            );
        }))
    )
  );
};

// --- SettingsPage ---
export const SettingsPage = ({ onNavigate }: { onNavigate: (page: string) => void }): ReactElement => {
  const { t } = useContext(LocalizationContext);
  const backIcon = 'arrow_back';

  const settingsOptions = useMemo(() => [
    { name: t('defineTables'), icon: 'schema', feature: 'define-tables' },
    { name: t('defineCalendar'), icon: 'calendar_month', feature: 'define-calendar' },
  ], [t]);

  const handleSettingClick = (feature: string) => {
    if (feature === 'define-calendar') {
        onNavigate('calendar_management');
    } else if (feature === 'define-tables') {
        onNavigate('reference_tables');
    } else {
        alert(t('featureNotImplemented', { feature: t(feature as TranslationKey) }));
    }
  };

  return (
    React.createElement("div", { className: "content-container" },
      React.createElement("div", { className: "page-header" },
        React.createElement("h2", null, t('softwareSettings')),
        React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
          React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
          t('backToMenu')
        )
      ),
      React.createElement("div", { className: "settings-grid" },
        settingsOptions.map((opt) => (
          React.createElement("a", {
            href: "#",
            className: "settings-item",
            key: opt.name,
            role: "button",
            "aria-label": opt.name,
            onClick: (e: MouseEvent) => {
              e.preventDefault();
              handleSettingClick(opt.feature);
            }
          } as React.HTMLAttributes<HTMLAnchorElement>,
            React.createElement("span", { className: "material-symbols-outlined", "aria-hidden": "true" }, opt.icon),
            React.createElement("span", { className: "settings-text" }, opt.name)
          )
        ))
      )
    )
  );
};