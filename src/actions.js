import { DISPLAY_MODES } from './choices.js'

/** @param {import('./main.js').default} self */
export function getActions(self, config) {
	const actions = {
		next: { name: 'Next Slide', options: [], callback: () => self.openlp?.stepSlide('next') },
		previous: { name: 'Previous Slide', options: [], callback: () => self.openlp?.stepSlide('previous') },
		nextSi: { name: 'Next Service item', options: [], callback: () => self.openlp?.stepItem('next') },
		prevSi: { name: 'Prev Service item', options: [], callback: () => self.openlp?.stepItem('previous') },
		mode: {
			name: 'Display mode',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Mode',
					default: 'toggle',
					choices: [{ id: 'toggle', label: 'Toggle Blank/Show' }, ...DISPLAY_MODES],
				},
			],
			callback: ({ options }) => self.openlp?.setDisplay(options.mode),
		},
		gotoSi: {
			name: 'Specific Service item',
			options: [{ type: 'number', id: 'si', label: 'Service item', default: 1, min: 1, asInteger: true }],
			callback: ({ options }) => self.openlp?.goToItem(options.si - 1),
		},
		gotoSlide: {
			name: 'Specific Slide (in current Service item)',
			options: [{ type: 'number', id: 'slide', label: 'Slide', default: 1, min: 1, asInteger: true }],
			callback: ({ options }) => self.openlp?.goToSlide(options.slide - 1),
		},
	}

	if (config.version === 'v2') {
		actions.refreshSiList = {
			name: 'Refresh Service items list',
			options: [],
			callback: () => self.openlp?.refresh(),
		}
	}

	return actions
}
