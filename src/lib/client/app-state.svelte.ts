import { SHARED, SHARED_KEYS, type Shared, type SharedKey } from '../shared/state.ts';
import type { ChatMessage } from '../shared/types.ts';

/**
 * State shared between the control panel and the overlays, kept by the server and streamed to every
 * page over one connection (`/api/state`). Pages that call `publish` own that value: if the server
 * forgets it (a restart), they send it again. They don't fight other pages that publish something
 * else, so two open copies of the app can't undo each other forever.
 */
export class AppState {
	featured = $state.raw<Shared['featured']>(SHARED.featured.empty);
	sources = $state.raw<Shared['sources']>(SHARED.sources.empty);
	settings = $state.raw<Shared['settings']>(SHARED.settings.empty);
	pace = $state.raw<Shared['pace']>(SHARED.pace.empty);
	look = $state.raw<Shared['look']>(SHARED.look.empty);

	#es: EventSource | null = null;
	#sent: Partial<Record<SharedKey, string>> = {};
	#boot = '';

	start() {
		this.stop();
		const es = (this.#es = new EventSource('/api/state'));
		// The server was restarted, possibly with a newer version: load the page afresh (no manual
		// cache refresh in OBS).
		es.addEventListener('boot', (e) => {
			const boot = (e as MessageEvent).data;
			if (this.#boot && boot !== this.#boot) location.reload();
			this.#boot = boot;
		});
		for (const key of SHARED_KEYS) {
			es.addEventListener(key, (e) => {
				const value = JSON.parse((e as MessageEvent).data);
				this.#set(key, value);
				// The server fell back to its empty value, but we have something else to say: say it again.
				const mine = this.#sent[key];
				const empty = JSON.stringify(SHARED[key].empty);
				if (mine && mine !== empty && JSON.stringify(value) === empty) this.#post(key, mine);
			});
		}
		// EventSource reconnects on its own, and the server resends everything on connect.
	}

	stop() {
		this.#es?.close();
		this.#es = null;
	}

	/** Features a message, or clears the overlay with null. */
	feature(msg: ChatMessage | null) {
		return this.#post('featured', JSON.stringify(msg));
	}

	/** Click behaviour: feature the message, or clear it if it's already featured. */
	toggle(msg: ChatMessage) {
		const same = this.featured?.platform === msg.platform && this.featured.id === msg.id;
		return this.feature(same ? null : msg);
	}

	/** Shares a value this page owns (everything but the featured message). */
	publish<K extends Exclude<SharedKey, 'featured'>>(key: K, value: Shared[K]) {
		const body = JSON.stringify(value);
		if (body === this.#sent[key]) return;
		this.#sent[key] = body;
		this.#set(key, value);
		return this.#post(key, body);
	}

	#set<K extends SharedKey>(key: K, value: Shared[K]) {
		(this as unknown as Shared)[key] = value;
	}

	async #post(key: SharedKey, body: string) {
		try {
			await fetch('/api/state', { method: 'POST', headers: { 'content-type': 'application/json' }, body: `{"${key}":${body}}` });
		} catch {
			// Server unreachable (restarting); the stream reconnects and a page that owns a value resends it.
		}
	}
}
