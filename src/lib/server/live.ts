type Listener<T> = (value: T) => void;

export type Live<T> = {
	get(): T;
	set(value: T): void;
	subscribe(l: Listener<T>): () => void;
};

// Kept on globalThis so dev-server module reloads don't drop the state.
const store = ((globalThis as any).__live ??= new Map<string, { value: unknown; listeners: Set<Listener<any>> }>());

/** A named in-memory value that SSE endpoints can stream to any number of clients. */
export function liveValue<T>(name: string, initial: T): Live<T> {
	const s = store.get(name) ?? { value: initial, listeners: new Set() };
	store.set(name, s);
	return {
		get: () => s.value as T,
		set(value) {
			s.value = value;
			for (const l of s.listeners) l(value);
		},
		subscribe(l) {
			s.listeners.add(l);
			return () => void s.listeners.delete(l);
		}
	};
}
