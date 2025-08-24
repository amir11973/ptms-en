import React, { useMemo, useContext, useEffect, useRef, ReactElement } from 'react';
import { motion, animate } from 'framer-motion';
import { LocalizationContext } from '../context';

export const ProjectCountCard = ({ count, title }: { count: number, title: string }): ReactElement => {
    const countRef = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        const node = countRef.current;
        if (!node) return;
        
        const controls = animate(0, count, {
            duration: 1,
            ease: "easeOut",
            onUpdate(value) {
                if(node) node.textContent = Math.round(value).toString();
            }
        });

        return () => controls.stop();
    }, [count]);

    return (
        React.createElement("div", { className: "stat-card-content" },
            React.createElement(motion.h2, { ref: countRef, className: "stat-card-number" }, 0),
            React.createElement("p", { className: "stat-card-title" }, title)
        )
    );
};

export const CostStatCard = ({ cost, title }: { cost: number, title: string }): ReactElement => {
    const costRef = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        const node = costRef.current;
        if (!node) return;
        
        const controls = animate(0, cost, {
            duration: 1,
            ease: "easeOut",
            onUpdate(value) {
                if(node) node.textContent = new Intl.NumberFormat('en-US').format(Math.round(value));
            }
        });

        return () => controls.stop();
    }, [cost]);

    return (
        React.createElement("div", { className: "stat-card-content" },
            React.createElement("div", { className: "cost-stat-card-main" },
                 React.createElement(motion.h2, { ref: costRef, className: "stat-card-number" }, 0)
            ),
            React.createElement("p", { className: "stat-card-title" }, title)
        )
    );
};

export const PieDoughnutChart = ({ data, type = 'doughnut' }: { data: { name: string, value: number, color: string }[], type?: 'pie' | 'doughnut' }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const radius = 80;
    const strokeWidth = type === 'pie' ? radius : 35;
    const innerRadius = radius - strokeWidth / 2;
    const circumference = 2 * Math.PI * innerRadius;

    const total = useMemo(() => data.reduce((acc, item) => acc + item.value, 0), [data]);

    let accumulatedAngle = -90; // Start from the top

    return (
        React.createElement("div", { className: "doughnut-chart-container" },
            React.createElement("div", { className: "doughnut-chart-svg-wrapper" },
                React.createElement("svg", { viewBox: "0 0 200 200", className: "doughnut-chart-svg" },
                    type === 'doughnut' && React.createElement("circle", { cx: "100", cy: "100", r: innerRadius, fill: "transparent", stroke: "var(--border-color)", strokeWidth: strokeWidth, strokeOpacity: "0.2" }),
                    total > 0 && data.map((item, index) => {
                        const arcLength = (item.value / total) * circumference;
                        const rotation = accumulatedAngle;
                        accumulatedAngle += (item.value / total) * 360;

                        return (
                            React.createElement(motion.circle, {
                                key: index,
                                cx: "100",
                                cy: "100",
                                r: innerRadius,
                                fill: "transparent",
                                stroke: item.color,
                                strokeWidth: strokeWidth,
                                strokeDasharray: `${circumference} ${circumference}`,
                                strokeLinecap: "round",
                                transform: `rotate(${rotation} 100 100)`,
                                initial: { strokeDashoffset: circumference },
                                animate: { strokeDashoffset: circumference - arcLength },
                                transition: { duration: 1, ease: "easeInOut", delay: index * 0.1 }
                            })
                        );
                    })
                )
            ),
            React.createElement("div", { className: "doughnut-chart-legend" },
                data.map((item, index) => (
                    React.createElement("div", { key: index, className: "legend-item" },
                        React.createElement("span", { className: "legend-color-box", style: { backgroundColor: item.color } }),
                        React.createElement("span", { className: "legend-label" }, `${item.name}: ${item.value}`)
                    )
                ))
            )
        )
    );
};

export const HorizontalBarChart = ({ data }: { data: { label: string; value: number; color: string }[] }): ReactElement => {
    const { t } = useContext(LocalizationContext);
    const maxValue = useMemo(() => Math.max(...data.map(d => d.value), 1), [data]);

    return React.createElement("div", { className: "horizontal-bar-chart-container" },
        React.createElement("div", { className: "chart-area-horizontal" },
            data.length > 0 ? (
                data.map(item => (
                    React.createElement("div", { key: item.label, className: "bar-grid-row" },
                         React.createElement("span", { className: "bar-label-horizontal" }, item.label),
                         React.createElement("div", { className: "bar-wrapper-horizontal" },
                            React.createElement(motion.div, {
                                className: "bar-fill-horizontal",
                                style: { backgroundColor: item.color },
                                initial: { width: '0%' },
                                animate: { width: `${(item.value / maxValue) * 100}%` },
                                transition: { duration: 0.8, ease: "easeInOut" }
                            }),
                            React.createElement("span", { className: "bar-value-horizontal" }, item.value)
                        )
                    )
                ))
            ) : (
                 React.createElement("div", { className: "placeholder-content", style: { marginTop: 0, padding: '2rem' } }, t('noProjectsToDisplay'))
            )
        ),
        React.createElement("div", { className: "chart-legend-bottom" },
            data.map(item => (
                React.createElement("div", { key: item.label, className: "legend-item" },
                    React.createElement("span", { className: "legend-color-box", style: { backgroundColor: item.color } }),
                    React.createElement("span", { className: "legend-label" }, item.label)
                )
            ))
        )
    );
};

export const GaugeChart = ({ value, label }: { value: number; label: string }): ReactElement => {
    const valueRef = useRef<HTMLSpanElement>(null);
    const clampedValue = Math.max(0, Math.min(100, value || 0));

    useEffect(() => {
        const node = valueRef.current;
        if (!node) return;
        
        const controls = animate(0, clampedValue, {
            duration: 1.5,
            ease: "circOut",
            onUpdate(v) {
                if(node) node.textContent = `${Math.round(v)}%`;
            }
        });
        return () => controls.stop();
    }, [clampedValue]);

    const circumference = Math.PI * 70; // PI * radius
    const strokeDashoffset = circumference - (clampedValue / 100) * circumference;

    return (
        React.createElement("div", { className: "gauge-card" },
            React.createElement("div", { className: "gauge-container" },
                React.createElement("svg", { viewBox: "0 0 160 80" },
                    React.createElement("path", {
                        d: "M 10 80 A 70 70 0 0 1 150 80",
                        className: "gauge-background"
                    }),
                    React.createElement(motion.path, {
                        d: "M 10 80 A 70 70 0 0 1 150 80",
                        className: "gauge-value",
                        initial: { strokeDashoffset: circumference },
                        animate: { strokeDashoffset },
                        transition: { duration: 1.5, ease: "circOut" }
                    })
                ),
                React.createElement("span", { ref: valueRef, className: "gauge-text-value" }, "0%")
            ),
            React.createElement("h4", { className: "gauge-label" }, label)
        )
    );
};