/** A run of message text; `href` is set when the run is a link. */
export type Segment = { v: string; href?: string };

// Three kinds: http(s):// and www. addresses; a domain followed by a path ("youtu.be/abc"); and a
// lone domain with a common ending ("google.com"), so that "node.js" or "ok.so" stay text.
// The last two must not continue a longer word, an email address or another kind of address.
const START = String.raw`(?<![\p{L}\p{N}_.@:/\\-])(?:[\p{L}\p{N}-]+\.)+`;
const ENDINGS = 'com|net|org|tv|gg|io|dev|app|xyz|info|ly|hr|de|uk';
const LINK = new RegExp(
	[
		String.raw`(?<![\p{L}\p{N}_])(?:https?:\/\/|www\.)[^\s<>"]+`,
		String.raw`${START}\p{L}{2,}\/[^\s<>"]*`,
		String.raw`${START}(?:${ENDINGS})(?![\p{L}\p{N}_@/\\-]|\.[\p{L}\p{N}])`
	].join('|'),
	'giu'
);

/** Drops punctuation that ends the sentence rather than the address. */
function trim(s: string): string {
	for (;;) {
		const last = s.at(-1) ?? '';
		const unopened = (open: string) => s.split(open).length < s.split(last).length;
		if (/[.,!?;:'*]/.test(last) || (last === ')' && unopened('(')) || (last === ']' && unopened('['))) s = s.slice(0, -1);
		else return s;
	}
}

/**
 * The address a chat link really opens, or undefined if it shouldn't be a link. Only web addresses
 * pass, and none with a name before an "@" (`twitch.tv@evil.example` goes to evil.example).
 * Look-alike letters in the domain come out as "xn--…", so they can be spotted.
 */
function toHref(s: string): string | undefined {
	try {
		const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
		if (url.username || url.password || !url.hostname.includes('.')) return undefined;
		return url.href;
	} catch {
		return undefined;
	}
}

/** Splits text into plain runs and links. Joining the runs gives the text back unchanged. */
export function splitLinks(text: string): Segment[] {
	const out: Segment[] = [];
	let done = 0;
	for (const m of text.matchAll(LINK)) {
		const v = trim(m[0]);
		const href = toHref(v);
		if (!href) continue;
		if (m.index > done) out.push({ v: text.slice(done, m.index) });
		out.push({ v, href });
		done = m.index + v.length;
	}
	if (done < text.length) out.push({ v: text.slice(done) });
	return out;
}
