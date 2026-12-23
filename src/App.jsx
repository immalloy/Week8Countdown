import { useEffect, useRef, useState } from "react";
import Countdown from "react-countdown";
import { DateTime } from "luxon";
import LabShader from "./components/LabShader.jsx";
import thanosGif from "./assets/images/check-steam-thanos.gif";
import finalDayImage from "./assets/images/dawn-of-the-final-day.webp";
import finalDaySound from "./assets/sounds/panic-suspense.mp3";

const TARGET_DATE = DateTime.local(2027, 2, 14).startOf("day");
const PROGRESS_START = DateTime.local(2026, 10, 5).startOf("day");
const PROGRESS_DURATION_MS = TARGET_DATE.toMillis() - PROGRESS_START.toMillis();
const UNIT_LENGTHS_IN_MS = {
	weeks: 604_800_000,
	days: 86_400_000,
	hours: 3_600_000,
	minutes: 60_000,
	seconds: 1_000,
	deciseconds: 100,
};
const UNIT_NAMES = ["months", "weeks", "days", "hours", "minutes", "seconds", "deciseconds"];
const UNIT_ABBREVIATIONS = {
	months: "mo",
	weeks: "w",
	days: "d",
	hours: "h",
	minutes: "m",
	seconds: "s",
	deciseconds: "ds",
};
const numberFormatter = new Intl.NumberFormat();

function CountdownUnit({ unit, value, selected, onHoverStart, onHoverEnd }) {
	const [numberInteraction, setNumberInteraction] = useState({ value, pointer: false, focus: false });
	if (numberInteraction.value !== value) {
		setNumberInteraction({ value, pointer: false, focus: false });
	}

	const displayValue = unit !== "days"
		? String(value).padStart(2, "0")
		: value;
	const numberHovered = numberInteraction.pointer || numberInteraction.focus;

	function handlePointerEnter() {
		onHoverStart(unit);
	}

	function handlePointerLeave() {
		onHoverEnd();
	}

	function handleNumberPointerEnter() {
		setNumberInteraction((current) => ({ ...current, pointer: true }));
	}

	function handleNumberPointerLeave() {
		setNumberInteraction((current) => ({ ...current, pointer: false }));
	}

	function handleFocus() {
		setNumberInteraction((current) => ({ ...current, focus: true }));
		onHoverStart(unit);
	}

	function handleBlur() {
		setNumberInteraction((current) => ({ ...current, focus: false }));
		onHoverEnd();
	}

	return (
		<button
			className={`countdown__unit${selected ? " countdown__unit--selected" : ""}${numberHovered ? " countdown__unit--number-hovered" : ""}`}
			type="button"
			aria-label={`Show total ${unit} remaining`}
			aria-pressed={selected}
			title={`Hover briefly to pin total ${unit} remaining`}
			onPointerEnter={handlePointerEnter}
			onPointerLeave={handlePointerLeave}
			onFocus={handleFocus}
			onBlur={handleBlur}
		>
			<span
				className="countdown__unit-value"
				onPointerEnter={handleNumberPointerEnter}
				onPointerLeave={handleNumberPointerLeave}
			>
				{displayValue}
			</span>
			<span className="countdown__unit-label">{UNIT_ABBREVIATIONS[unit]}</span>
		</button>
	);
}

function renderCountdown(
	{ total, milliseconds },
	selectedUnit,
	onHoverStart,
	onHoverEnd,
) {
	const progress = Math.min(100, Math.max(0, (1 - total / PROGRESS_DURATION_MS) * 100));
	const current = TARGET_DATE.minus({ milliseconds: Math.max(0, total) });
	const months = Math.max(0, Math.floor(TARGET_DATE.diff(current, "months").months));
	const afterMonths = TARGET_DATE.diff(current.plus({ months }));
	const weeks = Math.floor(afterMonths.as("weeks"));
	const afterWeeks = afterMonths.minus({ weeks });
	const days = Math.floor(afterWeeks.as("days"));
	const afterDays = afterWeeks.minus({ days });
	const hours = Math.floor(afterDays.as("hours"));
	const afterHours = afterDays.minus({ hours });
	const minutes = Math.floor(afterHours.as("minutes"));
	const afterMinutes = afterHours.minus({ minutes });
	const seconds = Math.floor(afterMinutes.as("seconds"));
	const totalSeconds = Math.ceil(Math.max(0, total) / UNIT_LENGTHS_IN_MS.seconds);
	const totalValues = {
		months,
		weeks: Math.floor(Math.max(0, total) / UNIT_LENGTHS_IN_MS.weeks),
		days: Math.floor(Math.max(0, total) / UNIT_LENGTHS_IN_MS.days),
		hours: Math.floor(total / UNIT_LENGTHS_IN_MS.hours),
		minutes: Math.floor(total / UNIT_LENGTHS_IN_MS.minutes),
		seconds: totalSeconds,
		deciseconds: Math.floor(total / UNIT_LENGTHS_IN_MS.deciseconds),
	};
	const selectedValue = selectedUnit ? totalValues[selectedUnit] : totalSeconds;
	const selectedLabel = selectedUnit ?? "seconds";
	const selectedDisplay = `${numberFormatter.format(selectedValue)} ${selectedLabel.slice(0, -1)}${selectedValue === 1 ? "" : "s"} remaining`;
	const countdownValues = {
		months,
		weeks,
		days,
		hours,
		minutes,
		seconds,
		deciseconds: Math.floor(Math.max(0, milliseconds) / 100),
	};

	return (
		<main className="page">
			<section className="countdown" aria-labelledby="page-title">
				<h1 id="page-title">
					Time Until <a className="countdown__title-link" href="https://www.youtube.com/watch?v=NpkgrxZWJhs" target="_blank" rel="noopener noreferrer">Week 8</a>
				</h1>
				<div className="countdown__units" role="group" aria-label="Countdown units">
					{UNIT_NAMES.filter((unit) => unit !== "months" || countdownValues.months > 0).map((unit) => (
						<CountdownUnit
							key={unit}
							unit={unit}
							value={countdownValues[unit]}
							selected={selectedUnit === unit}
							onHoverStart={onHoverStart}
							onHoverEnd={onHoverEnd}
						/>
					))}
				</div>
				<div
					className="countdown__progress"
					role="progressbar"
					aria-label="Progress since October 5, 2026"
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round(progress)}
					aria-valuetext={`${progress.toFixed(1)}% of the countdown elapsed since October 5, 2026`}
				>
					<div className="countdown__progress-track">
						<div className="countdown__progress-fill" style={{ width: `${progress}%` }} />
					</div>
				</div>
				<p className="countdown__progress-label">{Math.round(progress)}%</p>
				<p className={`countdown__seconds${selectedUnit ? " countdown__seconds--selected" : ""}`} aria-live="off">
					{selectedDisplay}
				</p>
			</section>
		</main>
	);
}

function Week8Countdown({ onFinalDay, onFinished, forceFinished, transitionStarted }) {
	const [selectedUnit, setSelectedUnit] = useState(null);
	const hoverTimeout = useRef(null);
	const hasReachedFinalDay = useRef(false);
	const lastActiveProps = useRef(null);

	function startHoverDelay(unit) {
		window.clearTimeout(hoverTimeout.current);
		hoverTimeout.current = window.setTimeout(() => setSelectedUnit(unit), 700);
	}

	function cancelHoverDelay() {
		window.clearTimeout(hoverTimeout.current);
		hoverTimeout.current = null;
	}

	function handleCountdownTick({ total }) {
		if (!forceFinished && !hasReachedFinalDay.current && total > 0 && total <= UNIT_LENGTHS_IN_MS.days) {
			hasReachedFinalDay.current = true;
			onFinalDay();
		}
	}

	useEffect(() => () => window.clearTimeout(hoverTimeout.current), []);

	return (
		<Countdown
			date={TARGET_DATE.toJSDate()}
			intervalDelay={100}
			precision={1}
			onTick={handleCountdownTick}
			onComplete={onFinished}
			renderer={(props) => {
				if (!props.completed && !transitionStarted) lastActiveProps.current = props;
				const visibleProps = props.completed || transitionStarted
					? lastActiveProps.current ?? props
					: props;
				return renderCountdown(visibleProps, selectedUnit, startHoverDelay, cancelHoverDelay);
			}}
		/>
	);
}

function App() {
	const [finalDayFlash, setFinalDayFlash] = useState({ id: 0, visible: false });
	const [isFinished, setIsFinished] = useState(false);
	const [transitionDone, setTransitionDone] = useState(false);
	const audioRef = useRef(null);
	const query = new URLSearchParams(window.location.search);
	const testMode = query.get("testFinalDay") === "1";
	const forceFinished = query.get("testFinished") === "1";

	useEffect(() => {
		if (forceFinished) setIsFinished(true);
	}, [forceFinished]);

	function playFinalDayAlert() {
		setFinalDayFlash((current) => ({ id: current.id + 1, visible: true }));
		const audio = audioRef.current;
		if (!audio) return;

		audio.pause();
		audio.currentTime = 0;
		audio.volume = 0.45;
		audio.play()?.catch(() => {});
	}

	function finishFlash(flashId) {
		setFinalDayFlash((current) => current.id === flashId ? { ...current, visible: false } : current);
	}

	function finishTransition(event) {
		if (isFinished && event.propertyName === "opacity") setTransitionDone(true);
	}

	return (
		<div className="app-shell">
			{!transitionDone && <LabShader />}
			{!transitionDone && (
				<Week8Countdown
					onFinalDay={playFinalDayAlert}
					onFinished={() => setIsFinished(true)}
					forceFinished={forceFinished}
					transitionStarted={isFinished}
				/>
			)}
			<audio ref={audioRef} src={finalDaySound} preload="auto" />
			{!transitionDone && finalDayFlash.visible && (
				<div
					key={finalDayFlash.id}
					className="final-day-flash"
					aria-hidden="true"
					onAnimationEnd={() => finishFlash(finalDayFlash.id)}
				>
					<img src={finalDayImage} alt="Dawn of the final day: 24 hours remain" />
				</div>
			)}
			{!transitionDone && testMode && (
				<button className="final-day-test" type="button" onClick={playFinalDayAlert}>
					Test final-day alert
				</button>
			)}
			<div
				className={`completion-transition${isFinished ? " completion-transition--active" : ""}`}
				aria-hidden={!isFinished}
			>
				<img
					className="completion-transition__gif"
					src={thanosGif}
					alt="Thanos checks Steam"
					onTransitionEnd={finishTransition}
				/>
			</div>
		</div>
	);
}

export default App;
