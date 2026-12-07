"use client";

import {useEffect, useId, useRef, useState} from "react";
import styles from "./ReviewDescription.module.css";

const MAX_HEIGHT = 157;

type Props = {
    text: string;
    expandLabel?: string;
    collapseLabel?: string;
};

export default function ReviewDescription({
    text,
    expandLabel = "Развернуть отзыв",
    collapseLabel = "Свернуть",
}: Props) {
    const id = useId();
    const measureRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [clamped, setClamped] = useState(true);
    const [naturalHeight, setNaturalHeight] = useState(false);
    const [size, setSize] = useState({full: MAX_HEIGHT, collapsed: MAX_HEIGHT, lines: 6});

    useEffect(() => {
        const element = measureRef.current;
        if (!element) return;

        const measure = () => {
            const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
            if (!Number.isFinite(lineHeight) || lineHeight <= 0) return;
            // Layout pixels, unaffected by transforms on the slide or its parents.
            const full = Math.max(element.scrollHeight, element.offsetHeight);
            const lines = Math.max(1, Math.floor(MAX_HEIGHT / lineHeight));
            const collapsed = Math.min(full, MAX_HEIGHT, lines * lineHeight);
            setSize(previous => previous.full === full && previous.collapsed === collapsed && previous.lines === lines
                ? previous : {full, collapsed, lines});
        };

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [text]);

    useEffect(() => {
        // Numeric height is only needed during the animation. Once open,
        // natural height also accommodates font loads and mobile line wrapping.
        const timer = window.setTimeout(() => {
            if (expanded) setNaturalHeight(true);
            else setClamped(true);
        }, 360);
        return () => window.clearTimeout(timer);
    }, [expanded]);

    const overflowing = size.full > size.collapsed + 0.5;
    const canExpand = overflowing && !expanded;

    const toggle = () => {
        if (expanded && viewportRef.current) {
            // Freeze the current auto height before animating back to the limit.
            const viewport = viewportRef.current;
            viewport.style.height = `${viewport.offsetHeight}px`;
            void viewport.offsetHeight;
        }
        setNaturalHeight(false);
        setClamped(false);
        setExpanded(value => !value);
    };

    return (
        <div className={`review_description ${styles.root}`}>
            <div className={styles.content}>
                <div
                    id={id}
                    ref={viewportRef}
                    className={styles.viewport}
                    style={{height: expanded ? (naturalHeight ? "auto" : size.full) : size.collapsed}}
                    role={canExpand ? "button" : undefined}
                    tabIndex={canExpand ? 0 : undefined}
                    aria-expanded={canExpand ? false : undefined}
                    aria-label={canExpand ? expandLabel : undefined}
                    onClick={event => {
                        if (!canExpand) return;
                        event.stopPropagation();
                        toggle();
                    }}
                    onKeyDown={event => {
                        if (!canExpand || (event.key !== "Enter" && event.key !== " ")) return;
                        event.preventDefault();
                        event.stopPropagation();
                        toggle();
                    }}
                >
                    <div
                        className={`${styles.text} ${clamped && !expanded ? styles.clamped : ""}`}
                        style={{WebkitLineClamp: clamped && !expanded ? size.lines : "unset"}}
                    >
                        {text}
                    </div>
                </div>

                <div ref={measureRef} className={`${styles.text} ${styles.measure}`} aria-hidden="true">
                    {text}
                </div>

                {overflowing && expanded && (
                    <button
                        type="button"
                        className={`${styles.toggle} ${styles.less} swiper-no-swiping`}
                        aria-expanded={expanded}
                        aria-controls={id}
                        aria-label={collapseLabel}
                        onClick={event => {event.stopPropagation(); toggle();}}
                    >
                        {collapseLabel}
                    </button>
                )}
            </div>
        </div>
    );
}
