import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UpgradeScripts } from '../src/upgrades.js'

const value = (v) => ({ isExpression: false, value: v })

function upgrade({ config = null, secrets = null, actions = [], feedbacks = [] }, from = 0) {
	for (const script of UpgradeScripts.slice(from)) {
		const res = script({ currentConfig: {} }, { config, secrets, actions, feedbacks })
		config = res.updatedConfig ?? config
		secrets = res.updatedSecrets ?? secrets
	}
	return { config, secrets, actions, feedbacks }
}

test('a 0.1.7 config only has its password moved', () => {
	const old = { version: 'v3', ip: '10.0.0.1', serviceItemLimit: 5, slideItemLimit: 20, serviceItemEmptyText: '' }
	const { config, secrets } = upgrade({ config: { ...old, password: 'secret' } }, 3)
	assert.deepEqual(config, old)
	assert.deepEqual(secrets, { password: 'secret' })
})

test('the oldest configs get defaults', () => {
	const { config } = upgrade({ config: { ip: '10.0.0.1' } })
	assert.deepEqual(config, {
		ip: '10.0.0.1',
		version: 'v2',
		serviceItemEmptyText: '-',
		serviceItemLimit: 7,
		slideItemLimit: 12,
	})
})

test('numeric display modes become names, and current ones stay', () => {
	const mode = (v) => ({ id: 'a', controlId: 'c', actionId: 'mode', options: { mode: value(v) } })
	const { actions } = upgrade({ actions: [mode('0'), mode(4), mode('theme')] })
	assert.deepEqual(
		actions.map((a) => a.options.mode.value),
		['show', 'toggle', 'theme'],
	)
})
