import { useEffect, useRef, useState } from "react";
import { Mesh, Program, Renderer, Triangle } from "ogl";
import vertexShader from "../shaders/lab-background.vert.glsl?raw";
import fragmentShader from "../shaders/lab-background.frag.glsl?raw";

const MASK_ID = "lab-shader-corner-mask";
const MAX_PIXEL_RATIO = 1.25;

function getCornerSize(width, height) {
	return 0.48 * Math.min(1, width / 760, height / 680);
}

function getCornerGeometry(size) {
	const control = size / 3;
	const opposite = 1 - size;
	const extent = size * 100;
	const controlExtent = extent / 3;
	const oppositeExtent = 100 - extent;

	return {
		clipPath: `M 0 0 H ${size} C ${size} ${control} ${control} ${size} 0 ${size} Z M 1 1 H ${opposite} C ${opposite} ${1 - control} ${1 - control} ${opposite} 1 ${opposite} Z`,
		topLeftCurve: `M ${extent} 0 C ${extent} ${controlExtent} ${controlExtent} ${extent} 0 ${extent}`,
		bottomRightCurve: `M ${oppositeExtent} 100 C ${oppositeExtent} ${100 - controlExtent} ${100 - controlExtent} ${oppositeExtent} 100 ${oppositeExtent}`,
	};
}

function LabShader() {
	const canvasRef = useRef(null);
	const [cornerSize, setCornerSize] = useState(() => getCornerSize(window.innerWidth, window.innerHeight));
	const cornerGeometry = getCornerGeometry(cornerSize);

	useEffect(() => {
		const canvas = canvasRef.current;
		let renderer;

		try {
			renderer = new Renderer({
				canvas,
				width: window.innerWidth,
				height: window.innerHeight,
				dpr: Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO),
				alpha: true,
				depth: false,
				antialias: false,
				premultipliedAlpha: false,
				powerPreference: "low-power",
				webgl: 1,
			});
		} catch {
			return;
		}

		const { gl } = renderer;
		gl.clearColor(0, 0, 0, 0);
		const uniforms = {
			uTime: { value: 0 },
			uResolution: { value: [canvas.width, canvas.height] },
		};
		const program = new Program(gl, {
			vertex: vertexShader,
			fragment: fragmentShader,
			uniforms,
			transparent: true,
			depthTest: false,
			depthWrite: false,
		});
		const geometry = new Triangle(gl);
		const scene = new Mesh(gl, { geometry, program });
		const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
		let animationFrame = 0;
		let startTime = performance.now();

		function resize() {
			renderer.dpr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
			renderer.setSize(window.innerWidth, window.innerHeight);
			uniforms.uResolution.value = [canvas.width, canvas.height];
			const nextCornerSize = getCornerSize(window.innerWidth, window.innerHeight);
			setCornerSize((current) => Math.abs(current - nextCornerSize) < 0.0001 ? current : nextCornerSize);
			if (motionPreference.matches) renderer.render({ scene });
		}

		function renderFrame(timestamp) {
			uniforms.uTime.value = (timestamp - startTime) / 1_000;
			renderer.render({ scene });
			animationFrame = window.requestAnimationFrame(renderFrame);
		}

		function syncMotionPreference() {
			window.cancelAnimationFrame(animationFrame);
			animationFrame = 0;
			if (motionPreference.matches) {
				uniforms.uTime.value = 0;
				renderer.render({ scene });
				return;
			}

			startTime = performance.now();
			animationFrame = window.requestAnimationFrame(renderFrame);
		}

		resize();
		window.addEventListener("resize", resize, { passive: true });
		motionPreference.addEventListener("change", syncMotionPreference);
		syncMotionPreference();

		return () => {
			window.cancelAnimationFrame(animationFrame);
			window.removeEventListener("resize", resize);
			motionPreference.removeEventListener("change", syncMotionPreference);
			geometry.remove();
			program.remove();
		};
	}, []);

	return (
		<>
			<svg className="lab-shader__mask-defs" aria-hidden="true" focusable="false">
				<defs>
					<clipPath id={MASK_ID} clipPathUnits="objectBoundingBox">
						<path d={cornerGeometry.clipPath} />
					</clipPath>
				</defs>
			</svg>
			<div className="lab-shader" aria-hidden="true">
				<canvas ref={canvasRef} className="lab-shader__canvas" />
			</div>
			<svg className="lab-shader__shadow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
				<g clipPath={`url(#${MASK_ID})`}>
					<path className="lab-shader__shadow-path" d={cornerGeometry.topLeftCurve} fill="none" stroke="#07394D" strokeOpacity="0.3" strokeWidth="4" vectorEffect="non-scaling-stroke" />
					<path className="lab-shader__shadow-path" d={cornerGeometry.bottomRightCurve} fill="none" stroke="#07394D" strokeOpacity="0.3" strokeWidth="4" vectorEffect="non-scaling-stroke" />
				</g>
			</svg>
		</>
	);
}

export default LabShader;
