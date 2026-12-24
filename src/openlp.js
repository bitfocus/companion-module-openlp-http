const POLL_INTERVAL = 500
const MAX_RETRY_DELAY = 30_000
const REQUEST_TIMEOUT = 5000

class AuthError extends Error {}

/**
 * Talks to OpenLP 2.4 (HTTP polling) or 3.x (HTTP and WebSocket).
 * Status levels passed to `onStatus` are Companion's InstanceStatus values.
 */
export class OpenLP {
	#options
	#handlers
	#abort = new AbortController()
	#timer
	#retryDelay = 1000
	#ws
	#token
	#authProblem
	#lastStatus
	#lastService
	#lastItem
	#refreshId = 0
	#refreshFailed = false

	/** Service items, as listed by OpenLP */
	items = []
	/** Slides of the live item, or undefined while they are loading */
	slides
	/** 0-based index of the live slide, -1 if unknown */
	slide = -1
	/** 'show', 'blank', 'theme' or 'desktop' */
	mode

	/**
	 * @param {{ version: 'v2' | 'v3', host: string, port: number, username?: string, password?: string }} options
	 * @param {{ onStatus: Function, onState: Function, onItems: Function, onSlides: Function, onLog: Function }} handlers
	 */
	constructor(options, handlers) {
		this.#options = options
		this.#handlers = handlers
	}

	get #isV3() {
		return this.#options.version === 'v3'
	}

	connect() {
		this.#setStatus('connecting')
		if (this.#isV3) void this.#connectV3()
		else void this.#pollV2()
	}

	destroy() {
		this.#abort.abort()
		clearTimeout(this.#timer)
		const ws = this.#ws
		this.#ws = undefined
		ws?.close()
	}

	async setDisplay(mode) {
		const display = mode === 'toggle' ? (this.mode === 'blank' ? 'show' : 'blank') : mode
		await this.#send(`display/${display}`, 'core/display', { display })
	}

	/** @param {'next' | 'previous'} action */
	async stepSlide(action) {
		await this.#send(`controller/live/${action}`, 'controller/progress', { action })
	}

	/** @param {'next' | 'previous'} action */
	async stepItem(action) {
		await this.#send(`service/${action}`, 'service/progress', { action })
	}

	/** @param {number} index 0-based */
	async goToSlide(index) {
		if (this.slides && index >= this.slides.length) return
		await this.#send(`controller/live/set?data=${requestId(index)}`, 'controller/show', { id: index })
	}

	/** @param {number} index 0-based */
	async goToItem(index) {
		const id = this.items[index]?.id
		if (this.#isV3 && id === undefined) return
		await this.#send(`service/set?data=${requestId(index)}`, 'service/show', { id })
	}

	/** Reload the service items and the slides of the live item */
	async refresh() {
		const id = ++this.#refreshId
		const isStale = () => id !== this.#refreshId || this.#abort.signal.aborted
		this.slides = undefined
		try {
			const items = this.#isV3
				? await this.#getJson('/api/v2/service/items')
				: (await this.#getJson('/api/service/list')).results.items
			if (isStale()) return
			this.items = Array.isArray(items) ? items : []
			this.#handlers.onItems()

			const live = this.#isV3
				? await this.#getJson('/api/v2/controller/live-items')
				: (await this.#getJson('/api/controller/live/text')).results
			if (isStale()) return
			// OpenLP 3 answers {} when nothing is live
			this.slides = Array.isArray(live.slides) ? live.slides : []
			this.#refreshFailed = false
			this.#handlers.onSlides()
		} catch (e) {
			if (isStale()) return
			if (!this.#refreshFailed) this.#handlers.onLog('warn', `Could not load the service list: ${describe(e)}`)
			this.#refreshFailed = true
			this.#lastService = this.#lastItem = undefined
			// OpenLP 3 only sends its state when something changes, so nothing else would trigger another attempt
			if (this.#isV3 && this.#ws) this.#schedule(() => this.refresh(), this.#nextRetryDelay())
		}
	}

	async #pollV2() {
		let delay = POLL_INTERVAL
		try {
			const { results } = await this.#getJson('/api/poll')
			this.#setOnline()
			this.#handleState(results)
		} catch (e) {
			this.#setOffline(e)
			delay = this.#nextRetryDelay()
		}
		this.#schedule(() => this.#pollV2(), delay)
	}

	async #connectV3() {
		try {
			const system = await this.#getJson('/api/v2/core/system')
			if (!system.websocket_port) throw new Error('OpenLP did not report a WebSocket port')
			this.#token = undefined
			this.#authProblem = undefined
			if (system.login_required) await this.#login()
			if (!this.#abort.signal.aborted) this.#openWebSocket(system.websocket_port)
		} catch (e) {
			this.#setOffline(e)
			this.#schedule(() => this.#connectV3(), this.#nextRetryDelay())
		}
	}

	async #login() {
		const { username, password } = this.#options
		this.#token = undefined
		if (!username || !password) {
			this.#authProblem = 'OpenLP requires a login. Only variables and feedbacks will work'
			return
		}
		try {
			const res = await this.#request('/api/v2/core/login', post({ username, password }))
			this.#token = (await res.json()).token
		} catch (e) {
			if (!(e instanceof AuthError)) throw e
			this.#authProblem = 'Login failed. Check the username and password'
		}
	}

	#openWebSocket(port) {
		const ws = new WebSocket(`ws://${this.#options.host}:${port}`)
		// OpenLP sends its JSON in binary frames
		ws.binaryType = 'arraybuffer'
		this.#ws = ws
		ws.addEventListener('open', () => {
			if (ws !== this.#ws) return
			this.#lastService = this.#lastItem = undefined
			this.#setOnline()
		})
		ws.addEventListener('message', ({ data }) => {
			if (ws !== this.#ws) return
			try {
				const { results } = JSON.parse(typeof data === 'string' ? data : new TextDecoder().decode(data))
				if (results) this.#handleState(results)
			} catch (e) {
				this.#handlers.onLog('debug', `Ignored a message from OpenLP: ${e.message}`)
			}
		})
		ws.addEventListener('error', () => {}) // a close event always follows
		ws.addEventListener('close', () => {
			if (ws !== this.#ws) return
			this.#ws = undefined
			this.#setOffline(new Error('Connection closed'))
			this.#schedule(() => this.#connectV3(), this.#nextRetryDelay())
		})
	}

	#handleState(data) {
		this.slide = data.slide
		this.mode = data.blank ? 'blank' : data.display ? 'desktop' : data.theme ? 'theme' : 'show'
		const changed = data.service !== this.#lastService || data.item !== this.#lastItem
		this.#lastService = data.service
		this.#lastItem = data.item
		this.#handlers.onState()
		if (changed) void this.refresh()
	}

	async #send(pathV2, pathV3, bodyV3) {
		const attempt = () =>
			this.#isV3 ? this.#request(`/api/v2/${pathV3}`, post(bodyV3)) : this.#request(`/api/${pathV2}`)
		try {
			try {
				await attempt()
			} catch (e) {
				if (!this.#isV3 || !(e instanceof AuthError)) throw e
				// The token expires when OpenLP restarts
				await this.#login()
				if (!this.#token) throw e
				await attempt()
			}
			this.#authProblem = undefined
		} catch (e) {
			if (this.#abort.signal.aborted) return
			if (e instanceof AuthError) this.#authProblem ??= 'Not authorised. Check the username and password'
			this.#handlers.onLog('error', `Command failed: ${describe(e)}`)
		}
		if (this.#lastStatus === 'ok' || this.#lastStatus === 'authentication_failure') this.#setOnline()
	}

	async #getJson(path) {
		return (await this.#request(path)).json()
	}

	async #request(path, init = {}) {
		const { host, port, username, password } = this.#options
		const headers = { ...init.headers }
		if (this.#token) headers.Authorization = this.#token
		else if (!this.#isV3 && username && password)
			headers.Authorization = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64')

		const res = await fetch(`http://${host}:${port}${path}`, {
			...init,
			headers,
			signal: AbortSignal.any([this.#abort.signal, AbortSignal.timeout(REQUEST_TIMEOUT)]),
		})
		if (res.status === 401) throw new AuthError('Not authorised')
		if (!res.ok) throw new Error(`HTTP ${res.status}`)
		return res
	}

	#setOnline() {
		this.#retryDelay = 1000
		if (this.#authProblem) this.#setStatus('authentication_failure', this.#authProblem)
		else this.#setStatus('ok')
	}

	#setOffline(error) {
		this.#lastService = this.#lastItem = undefined
		this.#setStatus('connection_failure', describe(error))
	}

	#setStatus(level, message) {
		if (this.#abort.signal.aborted || level === this.#lastStatus) return
		this.#lastStatus = level
		this.#handlers.onStatus(level, message)
	}

	#nextRetryDelay() {
		const delay = this.#retryDelay
		this.#retryDelay = Math.min(delay * 2, MAX_RETRY_DELAY)
		return delay
	}

	#schedule(fn, delay) {
		if (this.#abort.signal.aborted) return
		clearTimeout(this.#timer)
		this.#timer = setTimeout(fn, delay)
	}
}

const requestId = (id) => encodeURIComponent(JSON.stringify({ request: { id } }))

const post = (body) => ({
	method: 'POST',
	headers: { 'Content-Type': 'application/json' },
	body: JSON.stringify(body),
})

// fetch() reports network errors as 'fetch failed', with the reason in `cause`
const describe = (e) => e.cause?.code ?? e.message
