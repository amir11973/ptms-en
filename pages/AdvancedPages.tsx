import React, { useContext, useState, useMemo, useEffect, useCallback, SetStateAction, Dispatch, FormEvent, ChangeEvent, MouseEvent, ReactElement, Fragment } from 'react';
import { LocalizationContext } from '../context';
import { 
    Project, Calendar, Strategy, AlignmentLevel, ProjectStrategyAlignment, TranslationKey, SpecificHoliday, KnowledgeDocument, KnowledgeDocumentType, WorkStatus
} from '../types';
import { getISODateString, formatDate, getJalaliInfo, toGregorian } from '../utils';
import { HolidayReasonModal, SpecificHolidaysListModal } from '../components/Modals';
import { ProgressBar } from '../components/Indicators';

// --- CalendarManagementPage & EditCalendarPage ---
export const CalendarManagementPage = ({ calendars, projects, onNavigate, onDelete }: {
    calendars: Calendar[],
    projects: Project[],
    onNavigate: (page: string, context?: any) => void,
    onDelete: (id: number) => void
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';

    const handleDelete = (calendar: Calendar) => {
        if (calendar.isDefault) {
            alert(t('cannotDeleteDefaultCalendar'));
            return;
        }
        if (projects.some(p => p.calendarId === calendar.id)) {
            alert(t('cannotDeleteAssignedCalendar'));
            return;
        }
        if (window.confirm(t('confirmCalendarDelete'))) {
            onDelete(calendar.id);
        }
    };
    
    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('calendarManagement')),
                React.createElement("div", { className: "page-header-actions" },
                    React.createElement("button", { onClick: () => onNavigate('edit_calendar'), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, "add"),
                        t('newCalendar')
                    ),
                     React.createElement("button", { onClick: () => onNavigate('settings'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                        React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                        t('backToMenu')
                    )
                )
            ),
            React.createElement("div", { className: "table-responsive" },
              React.createElement("table", { className: "users-table" },
                  React.createElement("thead", null,
                      React.createElement("tr", null,
                          React.createElement("th", null, t('name')),
                          React.createElement("th", null, t('actions'))
                      )
                  ),
                  React.createElement("tbody", null,
                      calendars.map(cal => (
                          React.createElement("tr", { key: cal.id },
                              React.createElement("td", null, `${cal.name} ${cal.isDefault ? `(${t('default')})` : ''}`),
                              React.createElement("td", { className: "action-cell" },
                                  React.createElement("button", { onClick: () => onNavigate('edit_calendar', { calendar: cal }), className: "action-icon edit", "aria-label": t('edit') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                  !cal.isDefault && (
                                      React.createElement("button", { onClick: () => handleDelete(cal), className: "action-icon delete", "aria-label": t('delete') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                  )
                              )
                          )
                      ))
                  )
              )
            )
        )
    );
};

export const EditCalendarPage = ({ onNavigate, onSave, existingCalendar }: { 
    onNavigate: (page: string, context?: any) => void,
    onSave: (calendar: Calendar) => void,
    existingCalendar?: Calendar | null 
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const [calendar, setCalendar] = useState<Calendar>(
        existingCalendar || { id: 0, name: '', workingDays: [6, 0, 1, 2, 3], specificHolidays: [] }
    );
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isReasonModalOpen, setIsReasonModalOpen] = useState(false);
    const [isHolidaysListModalOpen, setIsHolidaysListModalOpen] = useState(false);
    const [selectedDateForHoliday, setSelectedDateForHoliday] = useState<string | null>(null);

    const backIcon = 'arrow_back';
    const isShamsi = false; // Hardcoded as i18n is not fully implemented

    const dayNames = useMemo(() => (
        isShamsi 
            ? [t('Saturday'), t('Sunday'), t('Monday'), t('Tuesday'), t('Wednesday'), t('Thursday'), t('Friday')]
            : [t('Sunday'), t('Monday'), t('Tuesday'), t('Wednesday'), t('Thursday'), t('Friday'), t('Saturday')]
    ), [t, isShamsi]);
    
    const monthNames = useMemo(() => (
        isShamsi
            ? ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']
            : [t('January'), t('February'), t('March'), t('April'), t('May'), t('June'), t('July'), t('August'), t('September'), t('October'), t('November'), t('December')]
    ), [t, isShamsi]);
    
    const handleSave = () => {
        if(!calendar.name.trim()){
            alert(t('fillRequiredFields'));
            return;
        }
        onSave(calendar);
        onNavigate('calendar_management');
    }
    
    const toggleWorkingDay = (dayIndex: number) => {
        const jsDayIndex = isShamsi ? (dayIndex + 6) % 7 : dayIndex; // Sat=0 -> 6, Sun=1 -> 0
        setCalendar(prev => {
            const newWorkingDays = prev.workingDays.includes(jsDayIndex)
                ? prev.workingDays.filter(d => d !== jsDayIndex)
                : [...prev.workingDays, jsDayIndex];
            return { ...prev, workingDays: newWorkingDays.sort() };
        });
    };
    
    const handleDayClick = (date: Date) => {
        const dateString = getISODateString(date);
        const existingHoliday = calendar.specificHolidays.find(h => h.date === dateString);

        if (existingHoliday) { // If it's a holiday, remove it
            setCalendar(prev => ({
                ...prev,
                specificHolidays: prev.specificHolidays.filter(h => h.date !== dateString)
            }));
        } else { // If not a holiday, open modal to add it
            setSelectedDateForHoliday(dateString);
            setIsReasonModalOpen(true);
        }
    };
    
    const saveSpecificHoliday = (reason: string) => {
        if (selectedDateForHoliday) {
            setCalendar(prev => ({
                ...prev,
                specificHolidays: [...prev.specificHolidays, { date: selectedDateForHoliday, reason }]
            }));
        }
        setIsReasonModalOpen(false);
        setSelectedDateForHoliday(null);
    };

    const changeMonth = (amount: number) => {
        setCurrentDate(prev => {
            if (isShamsi) {
                const { jYear, jMonth } = getJalaliInfo(prev);
                let newJMonth = jMonth + amount;
                let newJYear = jYear;
                if (newJMonth > 12) {
                    newJMonth = 1;
                    newJYear++;
                } else if (newJMonth < 1) {
                    newJMonth = 12;
                    newJYear--;
                }
                const g = toGregorian(newJYear, newJMonth, 1);
                return new Date(g.gy, g.gm - 1, g.gd);
            } else {
                return new Date(prev.getFullYear(), prev.getMonth() + amount, 1);
            }
        });
    };

    const renderCalendar = () => {
        let year, month, firstDayOfWeek, daysInMonth;

        if (isShamsi) {
            const jalaliInfo = getJalaliInfo(currentDate);
            year = jalaliInfo.jYear;
            month = jalaliInfo.jMonth;
            daysInMonth = jalaliInfo.daysInMonth;
            firstDayOfWeek = (jalaliInfo.firstDayOfWeek + 1) % 7; // Convert to Sat=0
        } else {
            year = currentDate.getFullYear();
            month = currentDate.getMonth();
            daysInMonth = new Date(year, month + 1, 0).getDate();
            firstDayOfWeek = new Date(year, month, 1).getDay(); // Sun=0
        }

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
            cells.push(React.createElement("div", { key: `empty-${i}`, className: "calendar-cell other-month" }));
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let day = 1; day <= daysInMonth; day++) {
            let date;
            if (isShamsi) {
                const g = toGregorian(year, month, day);
                date = new Date(g.gy, g.gm - 1, g.gd);
            } else {
                date = new Date(year, month, day);
            }

            const dateString = getISODateString(date);
            const isWeeklyHoliday = !calendar.workingDays.includes(date.getDay());
            const specificHoliday = calendar.specificHolidays.find(h => h.date === dateString);
            const isHoliday = isWeeklyHoliday || !!specificHoliday;

            const classes = [
                'calendar-cell',
                isHoliday ? 'holiday-cell' : '',
                specificHoliday ? 'specific-holiday-cell' : '',
                date.getTime() === today.getTime() ? 'today-cell' : ''
            ].filter(Boolean).join(' ');

            cells.push(
                React.createElement("div", { key: day, className: classes, onClick: () => handleDayClick(date), title: specificHoliday?.reason || '' } as React.HTMLAttributes<HTMLDivElement>,
                    day,
                    specificHoliday && React.createElement("span", { className: "holiday-dot" })
                )
            );
        }
        return cells;
    };


    return (
        React.createElement("div", { className: "content-container" },
            isReasonModalOpen && selectedDateForHoliday && (
                React.createElement(HolidayReasonModal, {
                    date: formatDate(selectedDateForHoliday),
                    onSave: saveSpecificHoliday,
                    onClose: () => setIsReasonModalOpen(false)
                })
            ),
             isHolidaysListModalOpen && (
                React.createElement(SpecificHolidaysListModal, {
                    holidays: calendar.specificHolidays,
                    onClose: () => setIsHolidaysListModalOpen(false)
                })
            ),
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, existingCalendar ? t('editCalendar') : t('newCalendar')),
                React.createElement("button", { onClick: () => onNavigate('calendar_management'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToCalendars')
                )
            ),
            React.createElement("div", { className: "edit-calendar-container" },
                React.createElement("div", { className: "calendar-sidebar" },
                    React.createElement("div", null, 
                        React.createElement("div", { className: "form-group" },
                            React.createElement("label", { htmlFor: "calendarName" }, t('calendarName') + '*'),
                            React.createElement("input", { type: "text", id: "calendarName", value: calendar.name, onChange: (e: ChangeEvent<HTMLInputElement>) => setCalendar({...calendar, name: e.target.value}) })
                        ),
                        React.createElement("h4", null, t('workingDays')),
                        React.createElement("div", { className: "weekly-holiday-toggle" },
                            dayNames.map((day, index) => {
                                const jsDayIndex = isShamsi ? (index + 6) % 7 : index;
                                return React.createElement("label", { key: day },
                                    React.createElement("input", { type: "checkbox", checked: calendar.workingDays.includes(jsDayIndex), onChange: () => toggleWorkingDay(index) }),
                                    day
                                )
                            })
                        )
                    ),
                    React.createElement("div", { className: "calendar-sidebar-actions" },
                        React.createElement("button", { onClick: () => setIsHolidaysListModalOpen(true), className: "action-button" } as React.HTMLAttributes<HTMLButtonElement>, t('holidays')),
                        React.createElement("button", { onClick: handleSave, className: "save-btn" } as React.HTMLAttributes<HTMLButtonElement>, t('save'))
                    )
                ),
                React.createElement("div", { className: "calendar-main" },
                     React.createElement("div", { className: "calendar-header" },
                        React.createElement("button", { onClick: () => changeMonth(-1) } as React.HTMLAttributes<HTMLButtonElement>, "<"),
                        React.createElement("span", null, `${monthNames[isShamsi ? getJalaliInfo(currentDate).jMonth - 1 : currentDate.getMonth()]} ${isShamsi ? getJalaliInfo(currentDate).jYear : currentDate.getFullYear()}`),
                        React.createElement("button", { onClick: () => changeMonth(1) } as React.HTMLAttributes<HTMLButtonElement>, ">")
                    ),
                    React.createElement("div", { className: "calendar-grid days-header" },
                        dayNames.map(day => React.createElement("div", { key: day, className: "calendar-cell day-header" }, day))
                    ),
                    React.createElement("div", { className: "calendar-grid" },
                        renderCalendar()
                    )
                )
            )
        )
    );
};

export const ReferenceTablesPage = ({
    owningUnits,
    setOwningUnits,
    projectStatuses,
    setProjectStatuses,
    onNavigate
}: {
    owningUnits: string[];
    setOwningUnits: React.Dispatch<React.SetStateAction<string[]>>;
    projectStatuses: string[];
    setProjectStatuses: React.Dispatch<React.SetStateAction<string[]>>;
    onNavigate: (page: string) => void;
}) => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';
    
    // Owning Units State
    const [newUnit, setNewUnit] = useState('');
    const [editingUnit, setEditingUnit] = useState<{ original: string; current: string } | null>(null);

    // Project Statuses State
    const [newStatus, setNewStatus] = useState('');
    const [editingStatus, setEditingStatus] = useState<{ original: string; current: string } | null>(null);

    const workStatusTranslations: Record<string, TranslationKey> = { 
        'Planning': 'planning', 
        'In Progress': 'inProgress', 
        'On Hold': 'onHold', 
        'Completed': 'completed' 
    };

    // Owning Units Handlers
    const handleAddUnit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedUnit = newUnit.trim();
        if (trimmedUnit && !owningUnits.includes(trimmedUnit)) {
            setOwningUnits(prev => [...prev, trimmedUnit].sort());
            setNewUnit('');
        }
    };

    const handleDeleteUnit = (unit: string) => {
        if (window.confirm(`${t('confirmUserDelete')} "${unit}"?`)) { // Reusing translation for confirmation
            setOwningUnits(prev => prev.filter(u => u !== unit));
        }
    };
    
    const handleUpdateUnit = () => {
        if (editingUnit && editingUnit.current && !owningUnits.includes(editingUnit.current)) {
            setOwningUnits(prev => prev.map(u => u === editingUnit.original ? editingUnit.current : u).sort());
            setEditingUnit(null);
        } else if (editingUnit && editingUnit.current && owningUnits.includes(editingUnit.current) && editingUnit.current !== editingUnit.original) {
            alert(t('usernameExists')); // Reusing translation for uniqueness
        } else {
             setEditingUnit(null);
        }
    };

    // Project Statuses Handlers
    const handleAddStatus = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedStatus = newStatus.trim();
        if (trimmedStatus && !projectStatuses.includes(trimmedStatus)) {
            setProjectStatuses(prev => [...prev, trimmedStatus]);
            setNewStatus('');
        }
    };

    const handleDeleteStatus = (status: string) => {
        const translatedStatus = t(workStatusTranslations[status] || status as any);
        if (window.confirm(`${t('confirmUserDelete')} "${translatedStatus}"?`)) {
            setProjectStatuses(prev => prev.filter(s => s !== status));
        }
    };
    
    const handleUpdateStatus = () => {
        if (editingStatus && editingStatus.current && !projectStatuses.includes(editingStatus.current)) {
            setProjectStatuses(prev => prev.map(s => s === editingStatus.original ? editingStatus.current : s));
            setEditingStatus(null);
        } else if (editingStatus && editingStatus.current && projectStatuses.includes(editingStatus.current) && editingStatus.current !== editingStatus.original) {
            alert(t('usernameExists'));
        } else {
            setEditingStatus(null);
        }
    };
    
    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('defineTables')),
                React.createElement("button", { onClick: () => onNavigate('settings'), className: "back-button" },
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),

            React.createElement("div", { className: "team-management-grid" },
                // Owning Units Section
                React.createElement("div", { className: "form-section", style: { marginTop: 0 } },
                    React.createElement("h3", null, t('owningUnit')),
                    React.createElement("form", { onSubmit: handleAddUnit, className: "inline-form" },
                        React.createElement("input", {
                            type: "text",
                            value: newUnit,
                            onChange: (e) => setNewUnit(e.target.value),
                            placeholder: `${t('add')} ${t('owningUnit')}...`,
                            "aria-label": `${t('add')} ${t('owningUnit')}`
                        }),
                        React.createElement("button", { type: "submit", className: "action-button" }, t('add'))
                    ),
                    React.createElement("ul", { className: "team-list" },
                        owningUnits.map(unit => (
                            React.createElement("li", { key: unit },
                                editingUnit?.original === unit ? (
                                    React.createElement("div", { className: "inline-form", style: { width: '100%', marginBottom: 0 } },
                                        React.createElement("input", {
                                            type: "text",
                                            value: editingUnit.current,
                                            onChange: (e) => setEditingUnit({ ...editingUnit, current: e.target.value }),
                                            autoFocus: true,
                                            onKeyDown: (e) => e.key === 'Enter' && handleUpdateUnit(),
                                            onBlur: () => setEditingUnit(null)
                                        }),
                                        React.createElement("button", { onClick: handleUpdateUnit, className: "action-icon", "aria-label": t('save') }, React.createElement("span", { className: "material-symbols-outlined" }, "save")),
                                        React.createElement("button", { onClick: () => setEditingUnit(null), className: "action-icon", "aria-label": t('cancel') }, React.createElement("span", { className: "material-symbols-outlined" }, "cancel"))
                                    )
                                ) : (
                                    React.createElement(Fragment, null,
                                        React.createElement("span", null, unit),
                                        React.createElement("div", null,
                                            React.createElement("button", { onClick: () => setEditingUnit({ original: unit, current: unit }), className: "action-icon edit", "aria-label": t('edit') }, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                            React.createElement("button", { onClick: () => handleDeleteUnit(unit), className: "action-icon delete", "aria-label": t('delete') }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                        )
                                    )
                                )
                            )
                        ))
                    )
                ),

                // Project Statuses Section
                React.createElement("div", { className: "form-section", style: { marginTop: 0 } },
                    React.createElement("h3", null, t('projectStatus')),
                     React.createElement("form", { onSubmit: handleAddStatus, className: "inline-form" },
                        React.createElement("input", {
                            type: "text",
                            value: newStatus,
                            onChange: (e) => setNewStatus(e.target.value),
                            placeholder: `${t('add')} ${t('projectStatus')}...`,
                             "aria-label": `${t('add')} ${t('projectStatus')}`
                        }),
                        React.createElement("button", { type: "submit", className: "action-button" }, t('add'))
                    ),
                    React.createElement("ul", { className: "team-list" },
                        projectStatuses.map(status => (
                            React.createElement("li", { key: status },
                                editingStatus?.original === status ? (
                                    React.createElement("div", { className: "inline-form", style: { width: '100%', marginBottom: 0 } },
                                        React.createElement("input", {
                                            type: "text",
                                            value: editingStatus.current,
                                            onChange: (e) => setEditingStatus({ ...editingStatus, current: e.target.value }),
                                            autoFocus: true,
                                            onKeyDown: (e) => e.key === 'Enter' && handleUpdateStatus(),
                                            onBlur: () => setEditingStatus(null)
                                        }),
                                        React.createElement("button", { onClick: handleUpdateStatus, className: "action-icon", "aria-label": t('save') }, React.createElement("span", { className: "material-symbols-outlined" }, "save")),
                                        React.createElement("button", { onClick: () => setEditingStatus(null), className: "action-icon", "aria-label": t('cancel') }, React.createElement("span", { className: "material-symbols-outlined" }, "cancel"))
                                    )
                                ) : (
                                    React.createElement(Fragment, null,
                                        React.createElement("span", null, t(workStatusTranslations[status] || status as any)),
                                        React.createElement("div", null,
                                            React.createElement("button", { onClick: () => setEditingStatus({ original: status, current: status }), className: "action-icon edit", "aria-label": t('edit') }, React.createElement("span", { className: "material-symbols-outlined" }, "edit")),
                                            React.createElement("button", { onClick: () => handleDeleteStatus(status), className: "action-icon delete", "aria-label": t('delete') }, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
                                        )
                                    )
                                )
                            )
                        ))
                    )
                )
            )
        )
    );
};


// --- Strategy Pages ---
export const StrategyManagementHubPage = ({ onNavigate }: { onNavigate: (page: string) => void }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';

    const menuOptions = useMemo(() => [
        { name: t('defineStrategies'), icon: 'account_tree', page: 'define_strategies' },
        { name: t('projectStrategyAlignment'), icon: 'table_chart', page: 'alignment_matrix' },
    ], [t]);

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('projectStrategyManagement')),
                React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            React.createElement("div", { className: "strategy-hub-grid" },
                menuOptions.map((opt) => (
                    React.createElement("a", {
                        href: "#",
                        className: "settings-item",
                        key: opt.name,
                        role: "button",
                        "aria-label": opt.name,
                        onClick: (e) => { e.preventDefault(); onNavigate(opt.page); }
                    } as React.HTMLAttributes<HTMLAnchorElement>,
                        React.createElement("span", { className: "material-symbols-outlined", "aria-hidden": "true" }, opt.icon),
                        React.createElement("span", { className: "settings-text" }, opt.name)
                    )
                ))
            )
        )
    );
};

export const DefineStrategiesPage = ({ strategies, onSaveStrategies, onNavigate, setInfoModal }: { 
    strategies: Strategy[], 
    onSaveStrategies: (strategies: Strategy[]) => void, 
    onNavigate: (page: string) => void,
    setInfoModal: (modal: { title: string, message: string } | null) => void 
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';
    const [localStrategies, setLocalStrategies] = useState<Strategy[]>(JSON.parse(JSON.stringify(strategies)));

    const processedStrategies = useMemo(() => {
        const strategyMap = new Map(localStrategies.map(s => [s.id, { ...s, children: [] as Strategy[], level: 0, isLeaf: false }]));
        const tree: Strategy[] = [];
        localStrategies.forEach(s => {
            const strat = strategyMap.get(s.id)!;
            if (s.parentId && strategyMap.has(s.parentId)) {
                strategyMap.get(s.parentId)!.children.push(strat);
            } else {
                tree.push(strat);
            }
        });

        const setLevelsAndCalculateWeights = (nodes: Strategy[], level: number): void => {
            nodes.forEach(node => {
                node.level = level;
                if (node.children.length > 0) {
                    node.isLeaf = false;
                    setLevelsAndCalculateWeights(node.children, level + 1);
                    node.weight = node.children.reduce((sum, child) => sum + (child.weight || 0), 0);
                } else {
                    node.isLeaf = true;
                }
            });
        };
        
        setLevelsAndCalculateWeights(tree, 0);
        return tree;
    }, [localStrategies]);

    const totalWeight = useMemo(() => {
        return processedStrategies.reduce((sum, s) => sum + (s.weight || 0), 0);
    }, [processedStrategies]);
    
    const handleUpdate = (id: string, field: 'name' | 'weight' | 'description', value: string | number) => {
        setLocalStrategies(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
    };

    const handleAdd = (parentId: string | null) => {
        const newStrategy: Strategy = {
            id: `strat-${Date.now()}`,
            name: '',
            description: '',
            weight: 0,
            parentId: parentId,
        };
        setLocalStrategies(prev => [...prev, newStrategy]);
    };

    const handleDelete = (id: string) => {
        if (!window.confirm(t('confirmStrategyDelete'))) return;
        const idsToDelete = new Set<string>([id]);
        const queue = [id];
        while (queue.length > 0) {
            const currentId = queue.shift()!;
            localStrategies.forEach(s => {
                if (s.parentId === currentId) {
                    idsToDelete.add(s.id);
                    queue.push(s.id);
                }
            });
        }
        setLocalStrategies(prev => prev.filter(s => !idsToDelete.has(s.id)));
    };
    
    const handleSave = () => {
        if (Math.round(totalWeight) !== 100) {
            setInfoModal({ title: t('error'), message: t('weightError') });
            return;
        }
        onSaveStrategies(localStrategies);
        onNavigate('strategy_management');
    };

    const renderRow = (strategy: Strategy): ReactElement => (
        React.createElement("tr", { key: strategy.id },
            React.createElement("td", null,
                React.createElement("div", { className: "strategy-name-cell", style: { paddingInlineStart: `${strategy.level * 35}px` } },
                    React.createElement("input", { type: "text", value: strategy.name, onChange: (e: ChangeEvent<HTMLInputElement>) => handleUpdate(strategy.id, 'name', e.target.value) })
                )
            ),
            React.createElement("td", { className: "td-description" },
                React.createElement("input", { type: "text", value: strategy.description, onChange: (e: ChangeEvent<HTMLInputElement>) => handleUpdate(strategy.id, 'description', e.target.value) })
            ),
            React.createElement("td", { className: "td-weight" },
                strategy.isLeaf ?
                    React.createElement("input", { type: "number", value: strategy.weight, onChange: (e: ChangeEvent<HTMLInputElement>) => handleUpdate(strategy.id, 'weight', parseInt(e.target.value, 10) || 0), min: "0" })
                    : React.createElement("div", { className: "strategy-weight-cell" }, `${strategy.weight}%`)
            ),
            React.createElement("td", { className: "action-cell" },
                React.createElement("button", { onClick: () => handleAdd(strategy.id), className: "action-icon add-sub-item-icon", title: t('addSubStrategy') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "add_task")),
                React.createElement("button", { onClick: () => handleDelete(strategy.id), className: "action-icon delete", title: t('delete') } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, "delete"))
            )
        )
    );

    const renderTree = (nodes: Strategy[]): ReactElement[] => nodes.flatMap(node => [
        renderRow(node),
        ...(node.children ? renderTree(node.children) : [])
    ]);

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('defineStrategies')),
                 React.createElement("button", { onClick: () => onNavigate('strategy_management'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>, React.createElement("span", { className: "material-symbols-outlined" }, backIcon), " ", t('backToMenu'))
            ),
            React.createElement("div", { className: "strategy-toolbar" },
                React.createElement("button", { className: "action-button", onClick: () => handleAdd(null) } as React.HTMLAttributes<HTMLButtonElement>, t('createMainStrategy'))
            ),
            React.createElement("div", { className: "table-responsive" },
                React.createElement("table", { className: "users-table strategy-table" },
                    React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", { className: "th-name" }, t('strategyName')), React.createElement("th", { className: "th-description" }, t('strategyDescription')), React.createElement("th", { className: "th-weight" }, t('strategyWeight')), React.createElement("th", { className: "th-actions" }, t('actions')))),
                    React.createElement("tbody", null,
                        renderTree(processedStrategies)
                    )
                )
            ),
            React.createElement("div", { className: "strategy-footer" },
                React.createElement("div", { className: `total-weight-display ${Math.round(totalWeight) !== 100 ? 'error' : ''}` }, `${t('totalWeight')}: ${Math.round(totalWeight)}%`),
                React.createElement("button", { className: "save-btn", onClick: handleSave } as React.HTMLAttributes<HTMLButtonElement>, t('save'))
            )
        )
    );
};

export const AlignmentMatrixPage = ({ projects, strategies, alignments, onSaveAlignments, onNavigate }: {
    projects: Project[],
    strategies: Strategy[],
    alignments: ProjectStrategyAlignment[],
    onSaveAlignments: (alignments: ProjectStrategyAlignment[]) => void,
    onNavigate: (page: string) => void
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';
    const [localAlignments, setLocalAlignments] = useState(alignments);

    const { strategyTree, leafStrategies } = useMemo(() => {
        const strategyMap = new Map(strategies.map(s => [s.id, { ...s, children: [] as Strategy[], isLeaf: false, level: 0 }]));
        const tree: Strategy[] = [];
        strategies.forEach(s => {
            const strat = strategyMap.get(s.id)!;
            if (s.parentId && strategyMap.has(s.parentId)) {
                strategyMap.get(s.parentId)!.children.push(strat);
            } else {
                tree.push(strat);
            }
        });
        
        const setLevelsWeightsAndLeafStatus = (nodes: Strategy[], level: number) => {
            nodes.forEach(node => {
                node.level = level;
                if (node.children.length > 0) {
                    node.isLeaf = false;
                    setLevelsWeightsAndLeafStatus(node.children, level + 1);
                    node.weight = node.children.reduce((sum, child) => sum + (child.weight || 0), 0);
                } else {
                    node.isLeaf = true;
                }
            });
        };
        setLevelsWeightsAndLeafStatus(tree, 0);

        const leafStrategiesResult: Strategy[] = [];
        const traverseForLeaves = (nodes: Strategy[]) => {
            nodes.forEach(node => {
                if (node.isLeaf) {
                    leafStrategiesResult.push(node);
                } else if (node.children) {
                    traverseForLeaves(node.children);
                }
            });
        };
        traverseForLeaves(tree);

        return { strategyTree: tree, leafStrategies: leafStrategiesResult };
    }, [strategies]);
    
    const getLeafCount = useCallback((strategy: Strategy): number => {
        if (strategy.isLeaf) {
            return 1;
        }
        return strategy.children?.reduce((sum, child) => sum + getLeafCount(child), 0) || 0;
    }, []);

    const getMaxDepth = useCallback((nodes: Strategy[]): number => {
        if (!nodes || nodes.length === 0) return 0;
        let max = 0;
        for (const node of nodes) {
            max = Math.max(max, 1 + getMaxDepth(node.children || []));
        }
        return max;
    }, []);
    
    const maxDepth = useMemo(() => getMaxDepth(strategyTree) || 1, [strategyTree, getMaxDepth]);

    const headerRows = useMemo(() => {
        if (maxDepth === 0) return [];
        
        const rows: { label: string, colspan: number, rowspan: number, key: string }[][] = Array.from({ length: maxDepth }, () => []);

        const buildHeader = (nodes: Strategy[], level: number) => {
            if (!nodes) return;
            nodes.forEach(node => {
                const colspan = getLeafCount(node);
                const rowspan = node.isLeaf ? maxDepth - level : 1;
                
                if (colspan > 0) { // Only add to header if it has leaf nodes
                    rows[level].push({
                        label: `${node.name} (${node.weight}%)`,
                        colspan,
                        rowspan,
                        key: node.id
                    });
                }
                
                if (node.children) {
                    buildHeader(node.children, level + 1);
                }
            });
        };

        buildHeader(strategyTree, 0);
        return rows.filter(row => row.length > 0);
    }, [strategyTree, maxDepth, getLeafCount]);
    
    const calculateAlignmentPercentage = useCallback((projectId: number): number => {
        const levelWeights: Record<AlignmentLevel, number> = { None: 0, Low: 1, Medium: 2, High: 3 };
        let totalScore = 0;
        let maxScore = 0;

        for (const strategy of leafStrategies) {
            const alignment = localAlignments.find(a => a.projectId === projectId && a.strategyId === strategy.id);
            const level = alignment?.level || 'None';
            if (strategy.weight > 0) {
                totalScore += (levelWeights[level] || 0) * strategy.weight;
                maxScore += levelWeights['High'] * strategy.weight;
            }
        }
        
        return maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    }, [leafStrategies, localAlignments]);

    const projectAlignments = useMemo(() => {
        return projects
            .filter(p => p.approvalStatus === 'Approved')
            .map(project => {
                const alignmentMap = new Map<string, AlignmentLevel>();
                leafStrategies.forEach(strategy => {
                    const existing = localAlignments.find(a => a.projectId === project.id && a.strategyId === strategy.id);
                    alignmentMap.set(strategy.id, existing?.level || 'None');
                });
                return {
                    project,
                    alignmentMap,
                    alignmentPercentage: calculateAlignmentPercentage(project.id)
                };
            });
    }, [projects, leafStrategies, localAlignments, calculateAlignmentPercentage]);
    
    const alignmentLevels: AlignmentLevel[] = ['None', 'Low', 'Medium', 'High'];
    const levelTranslations: Record<AlignmentLevel, TranslationKey> = {
        'None': 'none', 'Low': 'low', 'Medium': 'medium', 'High': 'high'
    };

    const handleAlignmentChange = (projectId: number, strategyId: string, level: AlignmentLevel) => {
        setLocalAlignments(prev => {
            const otherAlignments = prev.filter(a => !(a.projectId === projectId && a.strategyId === strategyId));
            if (level !== 'None') {
                return [...otherAlignments, { projectId, strategyId, level }];
            }
            return otherAlignments;
        });
    };

    const handleSave = () => {
        onSaveAlignments(localAlignments);
        onNavigate('strategy_management');
    };

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('alignmentMatrix')),
                React.createElement("button", { onClick: () => onNavigate('strategy_management'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            strategies.length === 0 ? (
                 React.createElement("div", { className: "placeholder-content" }, t('noStrategiesDefined'))
            ) : (
            React.createElement(Fragment, null,
            React.createElement("div", { className: "table-responsive alignment-matrix-container" },
                React.createElement("table", { className: "users-table alignment-matrix" },
                    React.createElement("thead", null,
                        headerRows.map((row, rowIndex) => (
                             React.createElement("tr", { key: `header-row-${rowIndex}` },
                                rowIndex === 0 && React.createElement("th", { className: "sticky-col", rowSpan: headerRows.length, style: { zIndex: 11 } }, t('projectNameColumn')),
                                row.map(header => (
                                    React.createElement("th", { key: header.key, colSpan: header.colspan, rowSpan: header.rowspan }, header.label)
                                )),
                                rowIndex === 0 && React.createElement("th", { rowSpan: headerRows.length, style: { zIndex: 11 } }, t('alignmentPercentage'))
                            )
                        ))
                    ),
                    React.createElement("tbody", null,
                        projectAlignments.map(({ project, alignmentMap, alignmentPercentage }) => (
                            React.createElement("tr", { key: project.id },
                                React.createElement("td", { className: "sticky-col", style: { zIndex: 1 } }, project.name),
                                leafStrategies.map(strategy => {
                                    const currentLevel = alignmentMap.get(strategy.id) || 'None';
                                    return (
                                        React.createElement("td", { key: strategy.id },
                                            React.createElement("select",
                                                {
                                                    className: `alignment-select level-${currentLevel.toLowerCase()}`,
                                                    value: currentLevel,
                                                    onChange: (e: ChangeEvent<HTMLSelectElement>) => handleAlignmentChange(project.id, strategy.id, e.target.value as AlignmentLevel)
                                                },
                                                alignmentLevels.map(level => (
                                                    React.createElement("option", { key: level, value: level }, t(levelTranslations[level]))
                                                ))
                                            )
                                        )
                                    )
                                }),
                                React.createElement("td", null, React.createElement(ProgressBar, { value: alignmentPercentage, type: "actual" }))
                            )
                        ))
                    )
                )
            ),
            React.createElement("div", { className: "strategy-footer" },
                React.createElement("button", { className: "save-btn", onClick: handleSave } as React.HTMLAttributes<HTMLButtonElement>,
                    t('save')
                )
            ))
            )
        )
    );
};


export const KnowledgeManagementPage = ({ onNavigate, knowledgeDocuments, onSave, onDelete }: {
    onNavigate: (page: string) => void;
    knowledgeDocuments: KnowledgeDocument[];
    onSave: (doc: KnowledgeDocument) => void;
    onDelete: (id: number) => void;
}): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const backIcon = 'arrow_back';

    const [newDoc, setNewDoc] = useState<Omit<KnowledgeDocument, 'id' | 'name'>>({ description: '', type: 'Book' });
    const [fileName, setFileName] = useState('');
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFileName(e.target.files[0].name);
        }
    };

    const handleSave = (e: FormEvent) => {
        e.preventDefault();
        if (!fileName || !newDoc.description) {
            alert(t('selectFileAndDesc'));
            return;
        }
        const doc: KnowledgeDocument = { id: Date.now(), name: fileName, ...newDoc };
        onSave(doc);
        setNewDoc({ description: '', type: 'Book' });
        setFileName('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };
    
    const handleDelete = (id: number) => {
        if(window.confirm(t('confirmDocDelete'))) {
            onDelete(id);
        }
    };

    const groupedDocuments = useMemo(() => {
        return knowledgeDocuments.reduce((acc, doc) => {
            (acc[doc.type] = acc[doc.type] || []).push(doc);
            return acc;
        }, {} as Record<KnowledgeDocumentType, KnowledgeDocument[]>);
    }, [knowledgeDocuments]);

    const docTypeOrder: KnowledgeDocumentType[] = ['Book', 'Pamphlet', 'Software', 'Other'];
    const docTypeTranslations: Record<KnowledgeDocumentType, TranslationKey> = {
        'Book': 'book',
        'Pamphlet': 'pamphlet',
        'Software': 'software',
        'Other': 'other'
    };

    return (
        React.createElement("div", { className: "content-container" },
            React.createElement("div", { className: "page-header" },
                React.createElement("h2", null, t('knowledgeManagement')),
                React.createElement("button", { onClick: () => onNavigate('main'), className: "back-button" } as React.HTMLAttributes<HTMLButtonElement>,
                    React.createElement("span", { className: "material-symbols-outlined" }, backIcon),
                    t('backToMenu')
                )
            ),
            React.createElement("div", { className: "form-section" },
                React.createElement("h3", null, t('addKnowledgeDocument')),
                 React.createElement("form", { onSubmit: handleSave, className: "user-form" },
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "doc-desc" }, t('docDescription') + '*'),
                        React.createElement("input", { type: "text", id: "doc-desc", value: newDoc.description, onChange: (e: ChangeEvent<HTMLInputElement>) => setNewDoc({...newDoc, description: e.target.value}), required: true })
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "doc-type" }, t('knowledgeDocumentType')),
                        React.createElement("select", { id: "doc-type", value: newDoc.type, onChange: (e: ChangeEvent<HTMLSelectElement>) => setNewDoc({...newDoc, type: e.target.value as any}) },
                            Object.keys(docTypeTranslations).map(key => (
                               React.createElement("option", { key: key, value: key }, t(docTypeTranslations[key as KnowledgeDocumentType]))
                            ))
                        )
                    ),
                    React.createElement("div", { className: "form-group" },
                        React.createElement("label", { htmlFor: "docFile" }, t('docFile') + '*'),
                        React.createElement("input", { type: "file", id: "docFile", onChange: handleFileChange, required: true, ref: fileInputRef })
                    ),
                    React.createElement("div", { style: { alignSelf: 'end' } },
                        React.createElement("button", { type: "submit", className: "action-button" }, t('addDocument'))
                    )
                )
            ),
            React.createElement("div", { className: "list-section" },
                React.createElement("h3", null, t('knowledgeDocsList')),
                knowledgeDocuments.length === 0 
                ? React.createElement("p", null, t('noKnowledgeDocs'))
                : docTypeOrder.map(type => (
                    groupedDocuments[type] && groupedDocuments[type].length > 0 && (
                        React.createElement(Fragment, { key: type },
                            React.createElement("h4", null, t(docTypeTranslations[type])),
                            React.createElement("div", { className: "table-responsive", style: { marginBottom: '2rem' } },
                                React.createElement("table", { className: "users-table" },
                                    React.createElement("thead", null,
                                        React.createElement("tr", null,
                                            React.createElement("th", { style: { width: '40%' } }, t('fileName')),
                                            React.createElement("th", { style: { width: '50%' } }, t('description')),
                                            React.createElement("th", { style: { width: '10%' } }, t('actions'))
                                        )
                                    ),
                                    React.createElement("tbody", null,
                                        groupedDocuments[type].map(doc => (
                                            React.createElement("tr", { key: doc.id },
                                                React.createElement("td", null, doc.name),
                                                React.createElement("td", null, doc.description),
                                                React.createElement("td", { className: "action-cell" },
                                                    React.createElement("button", { onClick: () => handleDelete(doc.id), className: "action-icon delete", "aria-label": t('delete') } as React.HTMLAttributes<HTMLButtonElement>, 
                                                        React.createElement("span", { className: "material-symbols-outlined" }, "delete")
                                                    )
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
    );
};