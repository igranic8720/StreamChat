import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { splitLinks } from './links.ts';

const hrefs = (text: string) => splitLinks(text).flatMap((s) => s.href ?? []);

describe('splitLinks', () => {
	it('finds web addresses, with or without the scheme', () => {
		expect(hrefs('see https://example.com/a?b=1#c now')).toEqual(['https://example.com/a?b=1#c']);
		expect(hrefs('www.example.com and clips.twitch.tv/abc')).toEqual(['https://www.example.com/', 'https://clips.twitch.tv/abc']);
	});

	it('finds a lone domain with a common ending', () => {
		expect(hrefs('try google.com, or Twitch.TV.')).toEqual(['https://google.com/', 'https://twitch.tv/']);
		for (const text of ['node.js', 'ok.so what', 'example.company', 'google.com@evil', 'me@google.com', 'ftp://google.com']) expect(hrefs(text)).toEqual([]);
	});

	it('leaves the sentence punctuation outside the link', () => {
		expect(splitLinks('(go to https://example.com/x).')).toEqual([{ v: '(go to ' }, { v: 'https://example.com/x', href: 'https://example.com/x' }, { v: ').' }]);
		expect(hrefs('https://en.wikipedia.org/wiki/A_(b)')).toEqual(['https://en.wikipedia.org/wiki/A_(b)']);
	});

	it('does not link other schemes, disguised hosts, emails or ordinary words', () => {
		for (const text of ['javascript:alert(1)', 'file:///etc/passwd', 'ftp://example.com/x', 'https://twitch.tv@evil.example/', 'me@example.com/x', 'ok.so what', 'https://localhost:5757/api/state'])
			expect(hrefs(text)).toEqual([]);
	});

	it('shows look-alike domains in their encoded form', () => {
		expect(hrefs('аpple.com/login')[0]).toMatch(/^https:\/\/xn--/);
	});

	it('never changes the text, and only ever links web addresses', () => {
		const piece = fc.constantFrom('https://', 'www.', 'a', '.com', '/', '@', ':', ' ', ')', '.', 'javascript:');
		fc.assert(
			fc.property(fc.array(piece).map((p) => p.join('')), (text) => {
				expect(splitLinks(text).map((s) => s.v).join('')).toBe(text);
				for (const href of hrefs(text)) expect(href).toMatch(/^https?:\/\//);
			})
		);
	});
});
