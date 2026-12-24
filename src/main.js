import { InstanceBase, InstanceStatus } from '@companion-module/base'
import { getActions } from './actions.js'
import { getConfigFields } from './config.js'
import { getFeedbacks } from './feedbacks.js'
import { OpenLP } from './openlp.js'
import { getPresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'
import { getItemValues, getSlideValues, getStateValues, getVariables } from './variables.js'

export { UpgradeScripts }

export default class OpenLPInstance extends InstanceBase {
	/** @type {OpenLP | undefined} */
	openlp

	async init(config, _isFirstInit, secrets) {
		await this.configUpdated(config, secrets)
	}

	async configUpdated(config, secrets) {
		this.openlp?.destroy()
		this.openlp = undefined

		this.setActionDefinitions(getActions(this, config))
		this.setFeedbackDefinitions(getFeedbacks(this))
		this.setVariableDefinitions(getVariables(config))
		const { structure, presets } = getPresets(this.label)
		this.setPresetDefinitions(structure, presets)

		if (!config.ip) {
			this.updateStatus(InstanceStatus.BadConfig, 'Enter the address of OpenLP')
			return
		}

		const openlp = new OpenLP(
			{
				version: config.version,
				host: config.ip,
				port: config.version === 'v3' ? 4316 : config.port,
				username: config.username,
				password: secrets?.password,
			},
			{
				onStatus: (level, message) => this.updateStatus(level, message),
				onLog: (level, message) => this.log(level, message),
				onState: () => {
					this.setVariableValues(getStateValues(openlp))
					this.checkFeedbacks('mode', 'fbk_slide')
				},
				onItems: () => {
					this.setVariableValues(getItemValues(openlp, config))
					this.checkFeedbacks('fbk_si')
				},
				onSlides: () => this.setVariableValues(getSlideValues(openlp, config)),
			},
		)
		this.openlp = openlp
		openlp.connect()
	}

	async destroy() {
		this.openlp?.destroy()
		this.openlp = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}
}
