import { combineRgb } from '@companion-module/base'
import { DISPLAY_MODES } from './choices.js'

const WHITE = combineRgb(255, 255, 255)
const GREY = combineRgb(125, 125, 125)
const BLACK = combineRgb(0, 0, 0)
const RED = combineRgb(255, 0, 0)
const GREEN = combineRgb(0, 51, 0)

const button = (name, style, action, feedbacks = []) => ({
	type: 'simple',
	name,
	style: { color: WHITE, bgcolor: BLACK, size: 'auto', ...style },
	steps: [{ down: [action], up: [] }],
	feedbacks,
})

export function getPresets(label) {
	const progress = {
		previous: button('Previous slide', { text: 'Prev\nslide', size: 18 }, { actionId: 'previous', options: {} }),
		next: button('Next slide', { text: 'Next\nslide', size: 18 }, { actionId: 'next', options: {} }),
		prevSi: button(
			'Previous service item',
			{ text: 'Prev\nservice item', size: 18 },
			{ actionId: 'prevSi', options: {} },
		),
		nextSi: button('Next service item', { text: 'Next\nservice item', size: 18 }, { actionId: 'nextSi', options: {} }),
	}

	const items = {}
	const slides = {}
	for (const i of [1, 2, 3]) {
		items[`gotoSi_${i}`] = button(
			`Service item ${i}`,
			{ text: `${i} $(${label}:si_${i})`, size: 14 },
			{ actionId: 'gotoSi', options: { si: i } },
			[{ feedbackId: 'fbk_si', options: { si: i }, style: { color: WHITE, bgcolor: RED } }],
		)
		slides[`gotoSlide_${i}`] = button(
			`Slide ${i}`,
			{ text: `Slide $(${label}:slide_tag_${i})` },
			{ actionId: 'gotoSlide', options: { slide: i } },
			[{ feedbackId: 'fbk_slide', options: { slide: i }, style: { color: WHITE, bgcolor: RED } }],
		)
	}

	const modes = {}
	for (const mode of DISPLAY_MODES) {
		modes[`mode_${mode.id}`] = button(
			mode.label,
			{ text: mode.label, size: 18, bgcolor: GREEN },
			{ actionId: 'mode', options: { mode: mode.id } },
			[{ feedbackId: 'mode', options: { mode: mode.id }, style: { color: WHITE, bgcolor: RED } }],
		)
	}
	modes.mode_toggle = button(
		'Toggle show/blank',
		{ text: `Toggle $(${label}:display_mode)` },
		{ actionId: 'mode', options: { mode: 'toggle' } },
		[
			{ feedbackId: 'mode', options: { mode: 'show' }, style: { color: RED } },
			{ feedbackId: 'mode', options: { mode: 'blank' }, style: { color: GREY } },
		],
	)

	const group = (id, name, presets) => ({ id, name, type: 'simple', presets: Object.keys(presets) })
	return {
		structure: [
			{
				id: 'service',
				name: 'Service items & Slides',
				definitions: [
					group('progress', 'Previous / next', progress),
					group('items', 'Service items', items),
					group('slides', 'Slides', slides),
				],
			},
			{ id: 'display', name: 'Display mode', definitions: [group('modes', 'Display mode', modes)] },
		],
		presets: { ...progress, ...items, ...slides, ...modes },
	}
}
