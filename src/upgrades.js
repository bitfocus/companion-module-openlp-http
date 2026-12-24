import { CreateConvertToBooleanFeedbackUpgradeScript } from '@companion-module/base'

// Mode ids used before 0.1.6
const OLD_MODES = ['show', 'blank', 'theme', 'desktop', 'toggle']

const noChanges = () => ({ updatedConfig: null, updatedSecrets: null, updatedActions: [], updatedFeedbacks: [] })

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	CreateConvertToBooleanFeedbackUpgradeScript({ mode: true }),

	// 0.1.3
	(_context, { config }) => {
		const result = noChanges()
		if (config && (!config.version || !config.serviceItemEmptyText || !config.serviceItemLimit)) {
			config.version ||= 'v2'
			config.serviceItemEmptyText ||= '-'
			config.serviceItemLimit ||= 7
			result.updatedConfig = config
		}
		return result
	},

	// 0.1.6
	(_context, { config, actions }) => {
		const result = noChanges()
		if (config && !config.slideItemLimit) {
			config.slideItemLimit = 12
			result.updatedConfig = config
		}
		for (const action of actions) {
			const mode = action.options.mode
			if (action.actionId !== 'mode' || !mode || mode.isExpression || !OLD_MODES[mode.value]) continue
			mode.value = OLD_MODES[mode.value]
			result.updatedActions.push(action)
		}
		return result
	},

	// 1.0.0: the password moved to the secrets store
	(_context, { config, secrets }) => {
		const result = noChanges()
		if (config?.password !== undefined) {
			result.updatedSecrets = { ...secrets, password: secrets?.password || config.password }
			delete config.password
			result.updatedConfig = config
		}
		return result
	},
]
