import { combineRgb } from '@companion-module/base'
import { DISPLAY_MODES } from './choices.js'

const WHITE = combineRgb(255, 255, 255)
const RED = combineRgb(255, 0, 0)
const BLUE = combineRgb(0, 0, 255)

/** @param {import('./main.js').default} self */
export function getFeedbacks(self) {
	return {
		mode: {
			type: 'boolean',
			name: 'Display mode',
			description: 'True when the display is in the selected mode',
			defaultStyle: { color: WHITE, bgcolor: BLUE },
			options: [{ type: 'dropdown', id: 'mode', label: 'Mode', default: 'show', choices: DISPLAY_MODES }],
			callback: ({ options }) => self.openlp?.mode === options.mode,
		},
		fbk_slide: {
			type: 'boolean',
			name: 'Service item on specified slide',
			description: 'True when this slide of the current service item is live',
			defaultStyle: { color: WHITE, bgcolor: RED },
			options: [{ type: 'number', id: 'slide', label: 'Slide', default: 1, min: 1, asInteger: true }],
			callback: ({ options }) => self.openlp?.slide === options.slide - 1,
		},
		fbk_si: {
			type: 'boolean',
			name: 'Service item active',
			description: 'True when this service item is live',
			defaultStyle: { color: WHITE, bgcolor: RED },
			options: [{ type: 'number', id: 'si', label: 'Service item', default: 1, min: 1, asInteger: true }],
			callback: ({ options }) => !!self.openlp?.items[options.si - 1]?.selected,
		},
	}
}
