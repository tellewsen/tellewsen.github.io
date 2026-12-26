// Drag-to-rotate for the CSS-3D puzzle views.

export interface Rotation {
	/** Tilt about the horizontal axis, degrees, kept within ±90. */
	rx: number;
	/** Turn about the vertical axis, degrees. */
	ry: number;
}

const DEGREES_PER_PIXEL = 0.5;
/** Pointer travel, in pixels, before a press counts as a drag and not a click. */
const CLICK_SLOP = 4;

export interface DragRotation {
	/** `pointerdown` handler for the scene. */
	start(e: PointerEvent): void;
	/** True once the latest press has moved; lets click handlers ignore the end of a drag. */
	readonly dragged: boolean;
}

export function dragRotation(get: () => Rotation, set: (rotation: Rotation) => void): DragRotation {
	let dragged = false;

	function start(e: PointerEvent) {
		const from = { x: e.clientX, y: e.clientY, ...get() };
		dragged = false;

		const move = (e: PointerEvent) => {
			const dx = e.clientX - from.x;
			const dy = e.clientY - from.y;
			if (Math.abs(dx) + Math.abs(dy) > CLICK_SLOP) dragged = true;
			set({
				rx: Math.max(-90, Math.min(90, from.rx - dy * DEGREES_PER_PIXEL)),
				ry: from.ry + dx * DEGREES_PER_PIXEL
			});
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), {
			once: true
		});
	}

	return {
		start,
		get dragged() {
			return dragged;
		}
	};
}
