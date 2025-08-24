

import { Project, Calendar, ProjectActivity, EnrichedProject, PlannedProgressType } from './types';

// --- Jalali (Shamsi) Calendar Conversion Utilities ---
// Adapted from jalaali-js (MIT License) to be a standalone utility.

export function toJalali(gy: number, gm: number, gd: number) {
  let g_d_m, jy, jm, jd;
  g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  if (gy > 1600 || (gy === 1600 && gm > 9) || (gy === 1600 && gm === 9 && gd > 20)) {
    jy = 979;
    gy -= 1600;
  } else {
    jy = 0;
    gy -= 621;
  }
  let gy2 = (gm > 2) ? (gy + 1) : gy;
  let days = (365 * gy) + (Math.floor((gy2 + 3) / 4)) - (Math.floor((gy2 + 99) / 100)) + (Math.floor((gy2 + 399) / 400)) - 80 + gd + g_d_m[gm - 1];
  jy += 33 * (Math.floor(days / 12053));
  days %= 12053;
  jy += 4 * (Math.floor(days / 1461));
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
  return { jy, jm, jd };
}

export function toGregorian(jy: number, jm: number, jd: number) {
  let gy, gm, gd, days;
  if (jy > 979) {
    gy = 1600;
    jy -= 979;
  } else {
    gy = 621;
  }
  days = (365 * jy) + (Math.floor(jy / 33) * 8) + (Math.floor(((jy % 33) + 3) / 4)) + 78 + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
  gy += 400 * (Math.floor(days / 146097));
  days %= 146097;
  if (days > 36524) {
    gy += 100 * (Math.floor(--days / 36524));
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * (Math.floor(days / 1461));
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  gd = days + 1;
  let g_d_m = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (gm = 0; gm < 13; gm++) {
    let v = g_d_m[gm];
    if (gd <= v) break;
    gd -= v;
  }
  return { gy, gm, gd };
}

function jalaaliMonthLength(jy: number, jm: number): number {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    const isLeap = (((jy - 474) % 2820) + 512) * 682 % 2816 < 682;
    return isLeap ? 30 : 29;
}

export function getJalaliInfo(gregorianDate: Date) {
    const { jy, jm } = toJalali(gregorianDate.getFullYear(), gregorianDate.getMonth() + 1, gregorianDate.getDate());
    const firstDayGregorian = toGregorian(jy, jm, 1);
    const firstDayDateObject = new Date(firstDayGregorian.gy, firstDayGregorian.gm - 1, firstDayGregorian.gd);

    return {
        jYear: jy,
        jMonth: jm,
        daysInMonth: jalaaliMonthLength(jy, jm),
        firstDayOfWeek: firstDayDateObject.getDay()
    };
}

export const formatDate = (date: Date | string | undefined): string => {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    
    // Using en-CA gives YYYY-MM-DD format which is good for consistency.
    return new Intl.DateTimeFormat('en-CA').format(d);
};

export const getISODateString = (date: Date = new Date()): string => {
  // Adjust for timezone offset to get the correct YYYY-MM-DD
  const adjustedDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
  return adjustedDate.toISOString().split('T')[0];
};

const normalizeDate = (d: Date | string | undefined): Date | null => {
    if (!d) return null;
    const newDate = new Date(d);
    newDate.setHours(0, 0, 0, 0);
    return newDate;
};

const isHoliday = (date: Date, calendar: Calendar): boolean => {
    const dayOfWeek = date.getDay();
    if (!calendar.workingDays.includes(dayOfWeek)) {
        return true;
    }
    const dateString = getISODateString(date);
    if (calendar.specificHolidays.some(h => h.date === dateString)) {
        return true;
    }
    return false;
};

const addWorkingDays = (startDate: Date, duration: number, calendar: Calendar): Date => {
    if (duration === 0) return new Date(startDate);
    let currentDate = new Date(startDate);
    
    if (duration > 0) {
        let daysAdded = 0;
        while (daysAdded < duration) {
            currentDate.setDate(currentDate.getDate() + 1);
            if (!isHoliday(currentDate, calendar)) {
                daysAdded++;
            }
        }
    } else { // duration < 0
        let daysSubtracted = 0;
        while (daysSubtracted < -duration) {
            currentDate.setDate(currentDate.getDate() - 1);
            if (!isHoliday(currentDate, calendar)) {
                daysSubtracted++;
            }
        }
    }
    return currentDate;
};

const getNextWorkingDay = (date: Date, calendar: Calendar): Date => {
    let nextDay = new Date(date);
    while (isHoliday(nextDay, calendar)) {
        nextDay.setDate(nextDay.getDate() + 1);
    }
    return nextDay;
};
const getPreviousWorkingDay = (date: Date, calendar: Calendar): Date => {
    let prevDay = new Date(date);
    while (isHoliday(prevDay, calendar)) {
        prevDay.setDate(prevDay.getDate() - 1);
    }
    return prevDay;
};

const countWorkingDays = (startDate: Date, endDate: Date, calendar: Calendar): number => {
    if (startDate > endDate) return 0;
    let count = 0;
    let currentDate = new Date(startDate);
    while (currentDate < endDate) {
        if (!isHoliday(currentDate, calendar)) {
            count++;
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }
    return count;
};

export const calculateScheduleTreeAndProgress = (
    project: Project,
    calendar: Calendar,
    weightingType: 'manual' | 'time-based' | 'cost-based' | 'complexity-based' | 'combined' = 'manual',
    plannedProgressType: PlannedProgressType = 'continuous'
): { rootNode: ProjectActivity | null } => {
    if (!project.schedule || project.schedule.length === 0) {
        return { rootNode: null };
    }

    const activities = [...project.schedule];
    const activityMap = new Map(activities.map(a => [a.id, { ...a } as ProjectActivity]));

    // Build successor relationships
    activityMap.forEach(activity => activity.successors = []);
    activityMap.forEach(activity => {
        if (activity.prerequisiteId && activityMap.has(activity.prerequisiteId)) {
            const prereq = activityMap.get(activity.prerequisiteId);
            prereq.successors.push(activity.id);
        }
    });

    // --- FORWARD PASS ---
    const projectStartDate = getNextWorkingDay(new Date(new Date(project.startDate).getTime() - 24 * 60 * 60 * 1000), calendar);
    let changed = true;
    for (let i = 0; i < activities.length + 1 && changed; i++) {
        changed = false;
        activities.forEach(a => {
            const activity = activityMap.get(a.id);
            const prereq = activity.prerequisiteId ? activityMap.get(activity.prerequisiteId) : null;
            let newStartDate: Date;

            if (!prereq) {
                newStartDate = projectStartDate;
            } else {
                const prereqType = activity.prerequisiteType || 'FS';
                const lag = activity.lag || 0;
                
                if ((prereqType === 'FS' || prereqType === 'FF') && !prereq.endDate) return; // Prereq not ready
                if ((prereqType === 'SS' || prereqType === 'SF') && !prereq.startDate) return; // Prereq not ready

                switch (prereqType) {
                    case 'SS':
                        newStartDate = addWorkingDays(prereq.startDate, lag, calendar);
                        break;
                    case 'FF': {
                        const newEndDate = addWorkingDays(prereq.endDate, lag, calendar);
                        newStartDate = addWorkingDays(newEndDate, -Math.max(0, activity.duration - 1), calendar);
                        break;
                    }
                    case 'SF': {
                        const newEndDate = addWorkingDays(prereq.startDate, lag, calendar);
                        newStartDate = addWorkingDays(newEndDate, -Math.max(0, activity.duration - 1), calendar);
                        break;
                    }
                    case 'FS':
                    default:
                        // Standard FS: Successor starts the working day after the predecessor finishes.
                        // S_start = P_end + 1 day. Lag is added to this.
                        newStartDate = addWorkingDays(prereq.endDate, 1 + lag, calendar);
                        break;
                }
            }
            
            const newEndDate = addWorkingDays(newStartDate, Math.max(0, activity.duration - 1), calendar);
            if (activity.startDate?.getTime() !== newStartDate.getTime() || activity.endDate?.getTime() !== newEndDate.getTime()) {
                activity.startDate = newStartDate;
                activity.endDate = newEndDate;
                changed = true;
            }
        });
    }

    // --- BACKWARD PASS ---
    let projectEndDate = new Date(0);
    activityMap.forEach(a => {
        if (a.endDate && a.endDate > projectEndDate) {
            projectEndDate = a.endDate;
        }
    });

    activityMap.forEach(a => {
        if (a.successors.length === 0) {
            a.lateEndDate = projectEndDate;
        }
    });

    changed = true;
    for (let i = 0; i < activities.length + 1 && changed; i++) {
        changed = false;
        activities.slice().reverse().forEach(a => {
            const activity = activityMap.get(a.id);
            if (activity.successors.length === 0) {
                 activity.lateEndDate = projectEndDate;
            } else {
                let newLateEndDate = new Date('2999-12-31'); // A very late date
                activity.successors.forEach(succId => {
                    const successor = activityMap.get(succId);
                    if (!successor.lateStartDate) return; // Successor not ready
                    
                    const prereqType = successor.prerequisiteType || 'FS';
                    const lag = successor.lag || 0;
                    let impliedLateEndDate: Date;
                    
                    switch(prereqType) {
                        case 'SS':
                            const impliedLS = addWorkingDays(successor.lateStartDate, -lag, calendar);
                            impliedLateEndDate = addWorkingDays(impliedLS, Math.max(0, activity.duration - 1), calendar);
                            break;
                        case 'FF':
                            impliedLateEndDate = addWorkingDays(successor.lateEndDate, -lag, calendar);
                            break;
                        case 'SF':
                             const impliedEF = addWorkingDays(successor.lateEndDate, -lag, calendar);
                             // This is complex. We'll simplify SF's backward pass to be like an FF dependency
                             impliedLateEndDate = impliedEF;
                            break;
                        case 'FS':
                        default:
                            const succLS = addWorkingDays(successor.lateStartDate, -1, calendar);
                            impliedLateEndDate = addWorkingDays(succLS, -(1 + lag), calendar);
                            break;
                    }

                    if(impliedLateEndDate < newLateEndDate) newLateEndDate = impliedLateEndDate;
                });
                if(newLateEndDate < new Date('2999-01-01') && activity.lateEndDate?.getTime() !== newLateEndDate.getTime()){
                    activity.lateEndDate = newLateEndDate;
                    changed = true;
                }
            }

            if(activity.lateEndDate && !activity.lateStartDate || activity.lateEndDate?.getTime() !== activity.lateEndDate?.getTime()){
                 activity.lateStartDate = addWorkingDays(activity.lateEndDate, -Math.max(0, activity.duration - 1), calendar);
                 changed = true;
            }
        });
    }

    // --- FINAL CALCULATIONS (FLOATS, etc.) ---
    const today = normalizeDate(new Date())!;
    activityMap.forEach(activity => {
        if (activity.startDate && activity.lateStartDate) {
            activity.totalFloat = countWorkingDays(activity.startDate, activity.lateStartDate, calendar);
        } else {
            activity.totalFloat = 0;
        }
        activity.isCritical = activity.totalFloat <= 0;

        let minSuccessorES = new Date('2999-12-31');
        activity.successors.forEach(succId => {
            const successor = activityMap.get(succId);
            if (successor.startDate && successor.startDate < minSuccessorES) {
                minSuccessorES = successor.startDate;
            }
        });
        if (minSuccessorES < new Date('2999-01-01') && activity.endDate) {
            activity.freeFloat = countWorkingDays(activity.endDate, minSuccessorES, calendar) - 1;
        } else {
            activity.freeFloat = activity.totalFloat;
        }

        if (activity.startDate && activity.endDate) {
             if (plannedProgressType === 'zero-hundred') {
                 activity.plannedProgress = today >= activity.endDate ? 100 : 0;
             } else { // 'continuous'
                 const durationMs = activity.endDate.getTime() - activity.startDate.getTime();
                 if (durationMs >= 0) {
                    const totalDurationMs = (activity.duration - 1) * 24 * 3600 * 1000;
                    const elapsedMs = today.getTime() - activity.startDate.getTime();
                    const plannedProgress = totalDurationMs > 0 ? (elapsedMs / totalDurationMs) * 100 : (today >= activity.startDate ? 100 : 0);
                    activity.plannedProgress = Math.max(0, Math.min(100, plannedProgress));
                 }
             }
        }
    });

    // --- Build Tree and Aggregate ---
    const activityMapWithData = new Map(Array.from(activityMap.values()).map(a => [a.id, { ...a, children: [] as ProjectActivity[] }]));
    const tree: ProjectActivity[] = [];
    activities.forEach(act => {
        const activity = activityMapWithData.get(act.id)!;
        if (act.parentId && activityMapWithData.has(act.parentId)) {
            activityMapWithData.get(act.parentId)!.children.push(activity);
        } else {
            tree.push(activity);
        }
    });
    
    const leafTasks = activities.filter(a => !activities.some(child => child.parentId === a.id));

    if (weightingType === 'time-based') {
        const totalDuration = leafTasks.reduce((sum, task) => sum + (task.duration || 0), 0);
        activities.forEach(a => {
            const activity = activityMapWithData.get(a.id)!;
            if (leafTasks.some(leaf => leaf.id === a.id)) {
                 activity.weight = totalDuration > 0 ? ((a.duration || 0) / totalDuration) * 100 : 0;
            }
        });
    } else if (weightingType === 'cost-based') {
        const totalCost = leafTasks.reduce((sum, task) => sum + (task.cost || 0), 0);
        activities.forEach(a => {
            const activity = activityMapWithData.get(a.id)!;
            if (leafTasks.some(leaf => leaf.id === a.id)) {
                 activity.weight = totalCost > 0 ? ((a.cost || 0) / totalCost) * 100 : 0;
            }
        });
    } else if (weightingType === 'complexity-based') {
        const complexityScores = { Low: 1, Medium: 2, High: 3 };
        const totalComplexityScore = leafTasks.reduce((sum, task) => {
            const score = complexityScores[task.complexity || 'Medium'];
            return sum + score;
        }, 0);
        activities.forEach(a => {
            const activity = activityMapWithData.get(a.id)!;
            if (leafTasks.some(leaf => leaf.id === a.id)) {
                const score = complexityScores[a.complexity || 'Medium'];
                activity.weight = totalComplexityScore > 0 ? (score / totalComplexityScore) * 100 : 0;
            }
        });
    } else if (weightingType === 'combined') {
        const timeFactor = (project.timeWeightFactor ?? 0) / 100;
        const costFactor = (project.costWeightFactor ?? 0) / 100;
        const complexityFactor = (project.complexityWeightFactor ?? 0) / 100;

        const totalDuration = leafTasks.reduce((sum, task) => sum + (task.duration || 0), 0);
        const totalCost = leafTasks.reduce((sum, task) => sum + (task.cost || 0), 0);
        const complexityScores = { Low: 1, Medium: 2, High: 3 };
        const totalComplexityScore = leafTasks.reduce((sum, task) => sum + complexityScores[task.complexity || 'Medium'], 0);

        activities.forEach(a => {
            const activity = activityMapWithData.get(a.id)!;
            if (leafTasks.some(leaf => leaf.id === a.id)) {
                let combinedWeight = 0;
                
                if (totalDuration > 0) {
                    const timeWeight = ((a.duration || 0) / totalDuration) * 100;
                    combinedWeight += timeWeight * timeFactor;
                }
                
                if (totalCost > 0) {
                    const costWeight = ((a.cost || 0) / totalCost) * 100;
                    combinedWeight += costWeight * costFactor;
                }
                
                if (totalComplexityScore > 0) {
                    const score = complexityScores[a.complexity || 'Medium'];
                    const complexityWeight = (score / totalComplexityScore) * 100;
                    combinedWeight += complexityWeight * complexityFactor;
                }
                
                activity.weight = combinedWeight;
            }
        });
    }

    const calculateTree = (nodes: ProjectActivity[], level: number, parentWbs?: string): ProjectActivity[] => {
        nodes.forEach((node, index) => {
            node.level = level;
            node.wbsCode = parentWbs ? `${parentWbs}.${index + 1}` : `${index + 1}`;
            node.isParent = node.children.length > 0;
            if (node.isParent) {
                node.children = calculateTree(node.children, level + 1, node.wbsCode);
                
                const children = node.children;
                const totalChildWeight = children.reduce((sum, c) => sum + c.weight, 0);
                
                node.weight = totalChildWeight;
                node.cost = children.reduce((sum, c) => sum + (c.cost || 0), 0);
                node.manHour = children.reduce((sum, c) => sum + (c.manHour || 0), 0);
                node.actualProgress = totalChildWeight > 0 ? children.reduce((sum, c) => sum + c.actualProgress * c.weight, 0) / totalChildWeight : 0;
                node.plannedProgress = totalChildWeight > 0 ? children.reduce((sum, c) => sum + (c.plannedProgress || 0) * c.weight, 0) / totalChildWeight : 0;
                
                const childStartDates = children.map(c => c.startDate).filter(Boolean) as Date[];
                const childEndDates = children.map(c => c.endDate).filter(Boolean) as Date[];
                
                if(childStartDates.length > 0) node.startDate = new Date(Math.min(...childStartDates.map(d => d.getTime())));
                if(childEndDates.length > 0) node.endDate = new Date(Math.max(...childEndDates.map(d => d.getTime())));
                if(node.startDate && node.endDate) {
                     const durationMs = node.endDate.getTime() - node.startDate.getTime();
                     node.duration = countWorkingDays(node.startDate, node.endDate, calendar) + 1;
                }
            }
        });
        return nodes;
    };
    
    const finalTree = calculateTree(tree, 1);
    
    const rootNode: ProjectActivity = {
        id: 'project-root', name: project.name, duration: 0, prerequisiteId: null, weight: 0, assignedToId: null,
        actualProgress: 0, parentId: null, isParent: true, children: finalTree, cost: 0, manHour: 0,
    };
    
    if (rootNode.children && rootNode.children.length > 0) {
        const totalChildWeight = rootNode.children.reduce((sum, c) => sum + c.weight, 0);
        rootNode.weight = totalChildWeight;
        rootNode.cost = rootNode.children.reduce((sum, c) => sum + (c.cost || 0), 0);
        rootNode.manHour = rootNode.children.reduce((sum, c) => sum + (c.manHour || 0), 0);
        rootNode.actualProgress = totalChildWeight > 0 ? rootNode.children.reduce((sum, c) => sum + c.actualProgress * c.weight, 0) / totalChildWeight : 0;
        rootNode.plannedProgress = totalChildWeight > 0 ? rootNode.children.reduce((sum, c) => sum + (c.plannedProgress || 0) * c.weight, 0) / totalChildWeight : 0;
        
        const childStartDates = rootNode.children.map(c => c.startDate).filter(Boolean) as Date[];
        const childEndDates = rootNode.children.map(c => c.endDate).filter(Boolean) as Date[];
        if (childStartDates.length > 0) rootNode.startDate = new Date(Math.min(...childStartDates.map(d => d.getTime())));
        if (childEndDates.length > 0) rootNode.endDate = new Date(Math.max(...childEndDates.map(d => d.getTime())));
        if (rootNode.startDate && rootNode.endDate) {
            rootNode.duration = countWorkingDays(rootNode.startDate, rootNode.endDate, calendar) + 1;
        }
    }
    
    return { rootNode };
}

export const enrichProjectWithProgress = (project: Project, calendars: Calendar[]): EnrichedProject => {
    const today = new Date();
    const startDate = new Date(project.startDate);
    const endDate = new Date(project.endDate);

    let plannedProgress = 0;
    if (today > startDate && startDate < endDate) {
        const totalDuration = endDate.getTime() - startDate.getTime();
        const elapsedDuration = today.getTime() - startDate.getTime();
        plannedProgress = Math.max(0, Math.min(100, (elapsedDuration / totalDuration) * 100));
    } else if (today >= endDate) {
        plannedProgress = 100;
    }
    
    let actualProgress = 0;
    const enrichedData: Partial<EnrichedProject> = {}; // Use partial type

    if (project.type === 'waterfall' && calendars.length > 0 && project.schedule && project.schedule.length > 0) {
        const projectCalendar = calendars.find(c => c.id === project.calendarId) || calendars.find(c => c.isDefault)!;
        const { rootNode } = calculateScheduleTreeAndProgress(project, projectCalendar, project.weightingType, project.plannedProgressType);
        actualProgress = rootNode?.actualProgress || 0;
        // Overwrite the simple time-based planned progress with the more accurate schedule-based one.
        plannedProgress = rootNode?.plannedProgress || 0;
    } else if (project.type === 'agile') {
        const totalTasks = project.kanbanTasks?.length || 0;
        const doneTasks = project.kanbanTasks?.filter(t => t.status === 'Done').length || 0;
        if (totalTasks > 0) {
            actualProgress = (doneTasks / totalTasks) * 100;
        }
        enrichedData.totalTasks = totalTasks;
        enrichedData.doneTasks = doneTasks;
        enrichedData.todoTasks = project.kanbanTasks?.filter(t => t.status === 'To-Do').length || 0;
        enrichedData.doingTasks = project.kanbanTasks?.filter(t => t.status === 'Doing').length || 0;
    }

    const performance = plannedProgress > 0 ? (actualProgress / plannedProgress) * 100 : (actualProgress > 0 ? 100 : 0);

    return { ...project, plannedProgress, actualProgress, performance, ...enrichedData };
};