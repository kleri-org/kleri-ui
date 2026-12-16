/**
 * A small Markdown parser for chat replies.
 *
 * It returns a tree that `KleriMarkdown` renders as Svelte elements, never as
 * an HTML string, so model output cannot inject markup or scripts: raw HTML is
 * shown as text and links only keep safe schemes. It is built for streaming:
 * an unclosed code fence is still a code block and an unclosed `**` is plain
 * text, so a half-written reply renders sensibly on every token.
 *
 * Supported: paragraphs, ATX headings, fenced code, bullet and ordered lists
 * (nested), block quotes, GFM tables, thematic breaks, strong, emphasis,
 * strikethrough, inline code, links, autolinks and hard breaks.
 */

export type MarkdownInline =
	| { type: 'text'; text: string }
	| { type: 'strong'; children: MarkdownInline[] }
	| { type: 'em'; children: MarkdownInline[] }
	| { type: 'del'; children: MarkdownInline[] }
	| { type: 'code'; text: string }
	| { type: 'link'; href: string; children: MarkdownInline[] }
	| { type: 'break' };

export type MarkdownAlign = 'left' | 'center' | 'right' | null;

export type MarkdownBlock =
	| { type: 'paragraph'; children: MarkdownInline[] }
	| { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: MarkdownInline[] }
	| { type: 'code'; lang: string; code: string; closed: boolean }
	| { type: 'list'; ordered: boolean; start: number; tight: boolean; items: MarkdownBlock[][] }
	| { type: 'blockquote'; children: MarkdownBlock[] }
	| {
			type: 'table';
			align: MarkdownAlign[];
			head: MarkdownInline[][];
			rows: MarkdownInline[][][];
	  }
	| { type: 'hr' };

/** Nesting past this depth is rendered as plain text, which bounds recursion on hostile input. */
const MAX_DEPTH = 10;

const FENCE = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s`]*)/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/;
const HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^ {0,3}> ?(.*)$/;
const LIST = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)(.*)$/;
const TABLE_SEP = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const PUNCT = /[!-/:-@[-`{-~]/;

export function parseMarkdown(source: string): MarkdownBlock[] {
	const lines = source
		.replace(/\r\n?/g, '\n')
		.split('\n')
		.map((line) => line.replace(/^\t+/, (tabs) => '    '.repeat(tabs.length)));
	return parseBlocks(lines, 0);
}

function isBlank(line: string): boolean {
	return line.trim() === '';
}

function indentOf(line: string): number {
	return line.length - line.trimStart().length;
}

function isTableStart(lines: string[], i: number): boolean {
	const head = lines[i];
	const sep = lines[i + 1];
	if (head === undefined || sep === undefined) return false;
	if (!head.includes('|') || !TABLE_SEP.test(sep)) return false;
	return splitRow(head).length === splitRow(sep).length;
}

/** Lines that end a paragraph without a blank line in between. */
function interruptsParagraph(lines: string[], i: number): boolean {
	const line = lines[i];
	if (FENCE.test(line) || HEADING.test(line) || HR.test(line) || QUOTE.test(line)) return true;
	const list = LIST.exec(line);
	if (list && list[4].trim() !== '') return true;
	return isTableStart(lines, i);
}

function parseBlocks(lines: string[], depth: number): MarkdownBlock[] {
	const blocks: MarkdownBlock[] = [];
	if (depth > MAX_DEPTH) {
		const text = lines.join('\n').trim();
		return text ? [{ type: 'paragraph', children: [{ type: 'text', text }] }] : [];
	}

	let i = 0;
	while (i < lines.length) {
		const line = lines[i];

		if (isBlank(line)) {
			i++;
			continue;
		}

		const fence = FENCE.exec(line);
		if (fence) {
			const marker = fence[1];
			const indent = indentOf(line);
			const body: string[] = [];
			let closed = false;
			i++;
			while (i < lines.length) {
				const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(lines[i]);
				if (close && close[1][0] === marker[0] && close[1].length >= marker.length) {
					closed = true;
					i++;
					break;
				}
				// Content is de-indented by the fence's own indent, as CommonMark does.
				body.push(lines[i].replace(new RegExp(`^ {0,${indent}}`), ''));
				i++;
			}
			blocks.push({ type: 'code', lang: fence[2] ?? '', code: body.join('\n'), closed });
			continue;
		}

		const heading = HEADING.exec(line);
		if (heading) {
			const text = (heading[2] ?? '').replace(/(?:^|[ \t]+)#+[ \t]*$/, '');
			blocks.push({
				type: 'heading',
				level: heading[1].length as 1 | 2 | 3 | 4 | 5 | 6,
				children: parseInline(text, 0)
			});
			i++;
			continue;
		}

		if (HR.test(line)) {
			blocks.push({ type: 'hr' });
			i++;
			continue;
		}

		if (QUOTE.test(line)) {
			const body: string[] = [];
			while (i < lines.length) {
				const quote = QUOTE.exec(lines[i]);
				if (quote) {
					body.push(quote[1]);
				} else if (
					!isBlank(lines[i]) &&
					body.length > 0 &&
					!isBlank(body[body.length - 1]) &&
					!interruptsParagraph(lines, i)
				) {
					body.push(lines[i]); // lazy continuation of the quoted paragraph
				} else {
					break;
				}
				i++;
			}
			blocks.push({ type: 'blockquote', children: parseBlocks(body, depth + 1) });
			continue;
		}

		if (LIST.test(line)) {
			i = parseList(lines, i, depth, blocks);
			continue;
		}

		if (isTableStart(lines, i)) {
			const align = splitRow(lines[i + 1]).map(toAlign);
			const head = splitRow(lines[i]).map((cell) => parseInline(cell, 0));
			const rows: MarkdownInline[][][] = [];
			i += 2;
			while (i < lines.length && !isBlank(lines[i]) && lines[i].includes('|')) {
				const cells = splitRow(lines[i]);
				rows.push(align.map((_, c) => parseInline(cells[c] ?? '', 0)));
				i++;
			}
			blocks.push({ type: 'table', align, head, rows });
			continue;
		}

		const paragraph: string[] = [line];
		i++;
		while (i < lines.length && !isBlank(lines[i]) && !interruptsParagraph(lines, i)) {
			paragraph.push(lines[i]);
			i++;
		}
		blocks.push({ type: 'paragraph', children: parseInline(paragraph.join('\n').trim(), 0) });
	}
	return blocks;
}

function parseList(lines: string[], start: number, depth: number, out: MarkdownBlock[]): number {
	const first = LIST.exec(lines[start])!;
	const ordered = /\d/.test(first[2]);
	const delimiter = first[2].slice(-1);
	const items: string[][] = [];
	let tight = true;
	let i = start;

	while (i < lines.length) {
		const match = LIST.exec(lines[i]);
		if (!match || /\d/.test(match[2]) !== ordered || match[2].slice(-1) !== delimiter) break;

		const gap = match[3].length;
		const contentIndent = match[1].length + match[2].length + (gap === 0 || gap > 4 ? 1 : gap);
		const body: string[] = [match[4]];
		let sawBlank = false;
		i++;

		while (i < lines.length) {
			const line = lines[i];
			if (isBlank(line)) {
				body.push('');
				sawBlank = true;
				i++;
				continue;
			}
			if (indentOf(line) >= contentIndent) {
				if (sawBlank && body.some((l, idx) => idx > 0 && l === '')) tight = false;
				body.push(line.slice(contentIndent));
				sawBlank = false;
				i++;
				continue;
			}
			if (sawBlank || LIST.test(line) || interruptsParagraph(lines, i)) break;
			body.push(line.trim()); // lazy continuation
			i++;
		}

		let trailingBlank = false;
		while (body.length > 1 && body[body.length - 1] === '') {
			body.pop();
			trailingBlank = true;
		}
		items.push(body);

		if (trailingBlank) {
			const next = i < lines.length ? LIST.exec(lines[i]) : null;
			if (next && /\d/.test(next[2]) === ordered) tight = false;
			else break;
		}
	}

	out.push({
		type: 'list',
		ordered,
		start: ordered ? Number.parseInt(first[2], 10) : 1,
		tight,
		items: items.map((body) => parseBlocks(body, depth + 1))
	});
	return i;
}

function splitRow(line: string): string[] {
	let row = line.trim();
	if (row.startsWith('|')) row = row.slice(1);
	if (row.endsWith('|') && !row.endsWith('\\|')) row = row.slice(0, -1);
	const cells: string[] = [];
	let cell = '';
	for (let i = 0; i < row.length; i++) {
		if (row[i] === '\\' && row[i + 1] === '|') {
			cell += '|';
			i++;
		} else if (row[i] === '|') {
			cells.push(cell.trim());
			cell = '';
		} else {
			cell += row[i];
		}
	}
	cells.push(cell.trim());
	return cells;
}

function toAlign(cell: string): MarkdownAlign {
	const left = cell.startsWith(':');
	const right = cell.endsWith(':');
	if (left && right) return 'center';
	if (right) return 'right';
	if (left) return 'left';
	return null;
}

/**
 * Keeps only links that cannot run code: http(s), mailto, same-page anchors
 * and root-relative paths. Anything else (`javascript:`, `data:`…) is dropped
 * and the link text renders as plain text.
 */
export function safeHref(raw: string): string | null {
	const href = raw.trim().replace(/^<|>$/g, '').replace(/\s+/g, '');
	if (/^(?:https?:\/\/|mailto:)/i.test(href)) return href;
	if (href.startsWith('#') || (href.startsWith('/') && !href.startsWith('//'))) return href;
	return null;
}

function isWhitespace(char: string | undefined): boolean {
	return char === undefined || /\s/.test(char);
}

function isWordChar(char: string | undefined): boolean {
	return char !== undefined && /[\p{L}\p{N}]/u.test(char);
}

/** Finds `[text](url)` starting at `open`; returns null when it isn't a complete link yet. */
function readLink(src: string, open: number): { text: string; url: string; end: number } | null {
	let depth = 0;
	let close = -1;
	for (let j = open; j < src.length; j++) {
		const char = src[j];
		if (char === '\\') {
			j++;
		} else if (char === '[') {
			depth++;
		} else if (char === ']') {
			depth--;
			if (depth === 0) {
				close = j;
				break;
			}
		}
	}
	if (close < 0 || src[close + 1] !== '(') return null;

	let parens = 0;
	let end = -1;
	for (let j = close + 1; j < src.length; j++) {
		const char = src[j];
		if (char === '\\') {
			j++;
		} else if (char === '(') {
			parens++;
		} else if (char === ')') {
			parens--;
			if (parens === 0) {
				end = j;
				break;
			}
		}
	}
	if (end < 0) return null;

	const target = src.slice(close + 2, end).trim();
	const url = target.startsWith('<')
		? target.slice(1, target.indexOf('>'))
		: target.split(/\s+/)[0];
	return { text: src.slice(open + 1, close), url: url ?? '', end: end + 1 };
}

/** Index of the delimiter run closing one opened at `from`, or -1. */
function findCloser(src: string, delimiter: string, from: number): number {
	const char = delimiter[0];
	for (let j = from; j < src.length; j++) {
		if (src[j] === '`') {
			// Delimiters inside a code span don't close anything.
			const run = /^`+/.exec(src.slice(j))![0];
			const end = src.indexOf(run, j + run.length);
			if (end > 0) j = end + run.length - 1;
			continue;
		}
		if (src[j] === '\\') {
			j++;
			continue;
		}
		if (src[j] !== char) continue;

		let runEnd = j;
		while (src[runEnd] === char) runEnd++;
		const runLength = runEnd - j;
		const skip =
			// After whitespace a run opens rather than closes.
			isWhitespace(src[j - 1]) ||
			runLength < delimiter.length ||
			// A `**` pair inside emphasis belongs to nested strong text.
			(delimiter.length === 1 && runLength === 2) ||
			// `snake_case_words` never close underscore emphasis.
			(char === '_' && isWordChar(src[runEnd]));
		if (skip) {
			j = runEnd - 1;
			continue;
		}
		// Close on the last delimiter of a run, so `***x***` nests as strong(em(x)).
		return runEnd - delimiter.length;
	}
	return -1;
}

export function parseInline(src: string, depth: number): MarkdownInline[] {
	const out: MarkdownInline[] = [];
	if (depth > MAX_DEPTH) return src ? [{ type: 'text', text: src }] : [];

	let buffer = '';
	const flush = () => {
		if (buffer) out.push({ type: 'text', text: buffer });
		buffer = '';
	};

	let i = 0;
	while (i < src.length) {
		const char = src[i];

		if (char === '\\' && i + 1 < src.length) {
			const next = src[i + 1];
			if (next === '\n') {
				flush();
				out.push({ type: 'break' });
				i += 2;
				continue;
			}
			if (PUNCT.test(next)) {
				buffer += next;
				i += 2;
				continue;
			}
		}

		if (char === '\n') {
			const hard = / {2,}$/.test(buffer);
			buffer = buffer.replace(/ +$/, '');
			if (hard) {
				flush();
				out.push({ type: 'break' });
			} else {
				buffer += ' ';
			}
			i++;
			while (src[i] === ' ') i++;
			continue;
		}

		if (char === '`') {
			const run = /^`+/.exec(src.slice(i))![0];
			let close = src.indexOf(run, i + run.length);
			while (close >= 0 && src[close + run.length] === '`') {
				close = src.indexOf(run, close + run.length + 1);
			}
			if (close >= 0) {
				let text = src.slice(i + run.length, close).replace(/\n/g, ' ');
				if (/^ .*[^ ].* $/.test(text)) text = text.slice(1, -1);
				flush();
				out.push({ type: 'code', text });
				i = close + run.length;
				continue;
			}
			buffer += run;
			i += run.length;
			continue;
		}

		if (char === '[' || (char === '!' && src[i + 1] === '[')) {
			const open = char === '!' ? i + 1 : i;
			const link = readLink(src, open);
			if (link) {
				flush();
				const children = parseInline(link.text, depth + 1);
				const href = safeHref(link.url);
				// Images render as links: inline images from model output can be trackers.
				if (href) out.push({ type: 'link', href, children });
				else out.push(...children);
				i = link.end;
				continue;
			}
		}

		if (char === '<') {
			const auto = /^<((?:https?:\/\/|mailto:)[^\s<>]+)>/i.exec(src.slice(i));
			if (auto) {
				flush();
				out.push({ type: 'link', href: auto[1], children: [{ type: 'text', text: auto[1] }] });
				i += auto[0].length;
				continue;
			}
		}

		if ((char === 'h' || char === 'H') && !isWordChar(src[i - 1])) {
			const bare = /^https?:\/\/[^\s<]+/i.exec(src.slice(i));
			if (bare) {
				let url = bare[0].replace(/[.,;:!?'"*_~]+$/, '');
				while (url.endsWith(')') && url.split('(').length < url.split(')').length) {
					url = url.slice(0, -1);
				}
				flush();
				out.push({ type: 'link', href: url, children: [{ type: 'text', text: url }] });
				i += url.length;
				continue;
			}
		}

		if (char === '*' || char === '_' || char === '~') {
			const double = src[i + 1] === char;
			const delimiter = double ? char + char : char;
			const opensWord = char !== '_' || !isWordChar(src[i - 1]);
			if ((char !== '~' || double) && opensWord && !isWhitespace(src[i + delimiter.length])) {
				const close = findCloser(src, delimiter, i + delimiter.length + 1);
				if (close > 0) {
					flush();
					const children = parseInline(src.slice(i + delimiter.length, close), depth + 1);
					const type = char === '~' ? 'del' : double ? 'strong' : 'em';
					out.push({ type, children });
					i = close + delimiter.length;
					continue;
				}
			}
			// Unclosed (often mid-stream): keep the run literal.
			buffer += delimiter;
			i += delimiter.length;
			continue;
		}

		buffer += char;
		i++;
	}
	flush();
	return out;
}
