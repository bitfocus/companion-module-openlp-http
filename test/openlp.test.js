import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { setImmediate as tick } from 'node:timers/promises'
import { OpenLP } from '../src/openlp.js'

const slides = [
	{ tag: 'V1', text: 'One' },
	{ tag: 'C1', text: 'Two' },
]
const real = { fetch: globalThis.fetch, WebSocket: globalThis.WebSocket }
let requests, sockets, events, login, openlp

const settle = async () => {
	for (let i = 0; i < 20; i++) await tick()
}

beforeEach(() => {
	requests = []
	sockets = []
	events = { status: [], state: 0, items: 0, slides: 0 }
	login = { required: false, token: 'token-1' }
	globalThis.fetch = async (url, { method = 'GET', body, headers }) => {
		const path = new URL(url).pathname
		requests.push({ method, path, body: body && JSON.parse(body) })
		const reply = (data, status = 200) => new Response(data === undefined ? null : JSON.stringify(data), { status })
		if (path === '/api/v2/core/system') return reply({ websocket_port: 4317, login_required: login.required })
		if (path === '/api/v2/core/login')
			return JSON.parse(body).password === 'right' ? reply({ token: login.token }) : reply(undefined, 401)
		if (path === '/api/v2/service/items') return reply([{ id: 'abc', title: 'Song', selected: true }])
		if (path === '/api/v2/controller/live-items') return reply({ slides })
		return login.required && headers.Authorization !== login.token ? reply(undefined, 401) : reply(undefined, 204)
	}
	globalThis.WebSocket = class extends EventTarget {
		constructor(url) {
			super()
			this.url = url
			sockets.push(this)
		}
		close() {}
		open() {
			this.dispatchEvent(new Event('open'))
		}
		state(results) {
			const bytes = new TextEncoder().encode(JSON.stringify({ results }))
			const data = this.binaryType === 'arraybuffer' ? bytes.buffer : new Blob([bytes])
			this.dispatchEvent(new MessageEvent('message', { data }))
		}
	}
})

afterEach(() => {
	openlp.destroy()
	Object.assign(globalThis, real)
})

async function connect(options = {}) {
	openlp = new OpenLP(
		{ version: 'v3', host: 'openlp', port: 4316, ...options },
		{
			onStatus: (level) => events.status.push(level),
			onLog: () => {},
			onState: () => events.state++,
			onItems: () => events.items++,
			onSlides: () => events.slides++,
		},
	)
	openlp.connect()
	await settle()
	sockets[0].open()
}

test('reads the binary state messages and loads the service', async () => {
	await connect()
	sockets[0].state({ service: 1, item: 'abc', slide: 1, blank: true })
	await settle()
	assert.equal(sockets[0].url, 'ws://openlp:4317')
	assert.deepEqual(events, { status: ['connecting', 'ok'], state: 1, items: 1, slides: 1 })
	assert.equal(openlp.mode, 'blank')
	assert.deepEqual(openlp.slides, slides)
})

test('commands are only sent for items and slides that exist', async () => {
	await connect()
	sockets[0].state({ service: 1, item: 'abc', slide: 0 })
	await settle()
	requests = []
	await openlp.goToItem(0)
	await openlp.goToItem(5)
	await openlp.goToSlide(1)
	await openlp.goToSlide(2)
	await openlp.setDisplay('toggle')
	assert.deepEqual(requests, [
		{ method: 'POST', path: '/api/v2/service/show', body: { id: 'abc' } },
		{ method: 'POST', path: '/api/v2/controller/show', body: { id: 1 } },
		{ method: 'POST', path: '/api/v2/core/display', body: { display: 'blank' } },
	])
})

test('logs in again when the token has expired', async () => {
	login.required = true
	await connect({ username: 'user', password: 'right' })
	login.token = 'token-2'
	requests = []
	await openlp.stepSlide('next')
	assert.deepEqual(
		requests.map((r) => r.path),
		['/api/v2/controller/progress', '/api/v2/core/login', '/api/v2/controller/progress'],
	)
	assert.equal(events.status.at(-1), 'ok')
})

test('a wrong password is reported, and variables keep working', async () => {
	login.required = true
	await connect({ username: 'user', password: 'wrong' })
	sockets[0].state({ service: 1, item: 'abc', slide: 0 })
	await settle()
	assert.equal(events.status.at(-1), 'authentication_failure')
	assert.equal(events.slides, 1)
})
