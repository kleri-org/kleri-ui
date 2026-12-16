import { describe, expect, it } from 'vitest';
import { parseInline, parseMarkdown, safeHref } from './parse.js';

describe('parseInline', () => {
	it('parses strong, emphasis, strikethrough and code', () => {
		expect(parseInline('a **b** *c* ~~d~~ `e`', 0)).toEqual([
			{ type: 'text', text: 'a ' },
			{ type: 'strong', children: [{ type: 'text', text: 'b' }] },
			{ type: 'text', text: ' ' },
			{ type: 'em', children: [{ type: 'text', text: 'c' }] },
			{ type: 'text', text: ' ' },
			{ type: 'del', children: [{ type: 'text', text: 'd' }] },
			{ type: 'text', text: ' ' },
			{ type: 'code', text: 'e' }
		]);
	});

	it('nests ***x*** as strong emphasis', () => {
		expect(parseInline('***x***', 0)).toEqual([
			{ type: 'strong', children: [{ type: 'em', children: [{ type: 'text', text: 'x' }] }] }
		]);
	});

	it('keeps emphasis around nested strong text', () => {
		expect(parseInline('*a **b** c*', 0)).toEqual([
			{
				type: 'em',
				children: [
					{ type: 'text', text: 'a ' },
					{ type: 'strong', children: [{ type: 'text', text: 'b' }] },
					{ type: 'text', text: ' c' }
				]
			}
		]);
	});

	it('leaves unclosed delimiters literal while streaming', () => {
		expect(parseInline('this is **bo', 0)).toEqual([{ type: 'text', text: 'this is **bo' }]);
		expect(parseInline('run `npm i', 0)).toEqual([{ type: 'text', text: 'run `npm i' }]);
	});

	it('does not treat snake_case or spaced asterisks as emphasis', () => {
		expect(parseInline('my_var_name and 2 * 3 * 4', 0)).toEqual([
			{ type: 'text', text: 'my_var_name and 2 * 3 * 4' }
		]);
	});

	it('does not emphasise inside code spans', () => {
		expect(parseInline('`*a*`', 0)).toEqual([{ type: 'code', text: '*a*' }]);
	});

	it('parses links and autolinks', () => {
		expect(parseInline('see [docs](https://ui.kleri.org) or https://kleri.org.', 0)).toEqual([
			{ type: 'text', text: 'see ' },
			{ type: 'link', href: 'https://ui.kleri.org', children: [{ type: 'text', text: 'docs' }] },
			{ type: 'text', text: ' or ' },
			{
				type: 'link',
				href: 'https://kleri.org',
				children: [{ type: 'text', text: 'https://kleri.org' }]
			},
			{ type: 'text', text: '.' }
		]);
	});

	it('drops unsafe link targets but keeps their text', () => {
		expect(parseInline('[click](javascript:alert(1))', 0)).toEqual([
			{ type: 'text', text: 'click' }
		]);
	});

	it('renders raw HTML as text', () => {
		expect(parseInline('<img src=x onerror=alert(1)>', 0)).toEqual([
			{ type: 'text', text: '<img src=x onerror=alert(1)>' }
		]);
	});

	it('turns soft breaks into spaces and two trailing spaces into a break', () => {
		expect(parseInline('a\nb  \nc', 0)).toEqual([
			{ type: 'text', text: 'a b' },
			{ type: 'break' },
			{ type: 'text', text: 'c' }
		]);
	});

	it('honours backslash escapes', () => {
		expect(parseInline('\\*not em\\*', 0)).toEqual([{ type: 'text', text: '*not em*' }]);
	});
});

describe('safeHref', () => {
	it.each([
		['https://a.b/c', 'https://a.b/c'],
		['mailto:hi@kleri.org', 'mailto:hi@kleri.org'],
		['#section', '#section'],
		['/docs', '/docs'],
		['//evil.com', null],
		['javascript:alert(1)', null],
		['JaVaScRiPt:alert(1)', null],
		['data:text/html,hi', null]
	])('%s → %s', (input, expected) => {
		expect(safeHref(input)).toBe(expected);
	});
});

describe('parseMarkdown', () => {
	it('parses headings, paragraphs and rules', () => {
		expect(parseMarkdown('# Title #\n\nHello\nworld\n\n---')).toEqual([
			{ type: 'heading', level: 1, children: [{ type: 'text', text: 'Title' }] },
			{ type: 'paragraph', children: [{ type: 'text', text: 'Hello world' }] },
			{ type: 'hr' }
		]);
	});

	it('parses fenced code and reports an unclosed fence', () => {
		expect(parseMarkdown('```ts\nconst a = 1;\n```')).toEqual([
			{ type: 'code', lang: 'ts', code: 'const a = 1;', closed: true }
		]);
		expect(parseMarkdown('Here:\n```sh\nbun i')).toEqual([
			{ type: 'paragraph', children: [{ type: 'text', text: 'Here:' }] },
			{ type: 'code', lang: 'sh', code: 'bun i', closed: false }
		]);
	});

	it('parses tight and nested lists', () => {
		const [list] = parseMarkdown('- one\n- two\n  - nested\n- three');
		expect(list).toMatchObject({ type: 'list', ordered: false, tight: true });
		if (list.type !== 'list') throw new Error('expected a list');
		expect(list.items).toHaveLength(3);
		expect(list.items[1][1]).toMatchObject({ type: 'list', items: [[{ type: 'paragraph' }]] });
	});

	it('parses ordered lists with their start number', () => {
		expect(parseMarkdown('3. c\n4. d')[0]).toMatchObject({ type: 'list', ordered: true, start: 3 });
	});

	it('marks lists with blank lines between items as loose', () => {
		expect(parseMarkdown('- a\n\n- b')[0]).toMatchObject({ type: 'list', tight: false });
	});

	it('parses block quotes recursively', () => {
		expect(parseMarkdown('> **quoted**\n> text')).toEqual([
			{
				type: 'blockquote',
				children: [
					{
						type: 'paragraph',
						children: [
							{ type: 'strong', children: [{ type: 'text', text: 'quoted' }] },
							{ type: 'text', text: ' text' }
						]
					}
				]
			}
		]);
	});

	it('parses GFM tables with alignment', () => {
		const [table] = parseMarkdown('| a | b |\n|:--|--:|\n| 1 | 2 |');
		expect(table).toEqual({
			type: 'table',
			align: ['left', 'right'],
			head: [[{ type: 'text', text: 'a' }], [{ type: 'text', text: 'b' }]],
			rows: [[[{ type: 'text', text: '1' }], [{ type: 'text', text: '2' }]]]
		});
	});

	it('lets a table interrupt a paragraph', () => {
		expect(parseMarkdown('Results:\n| a |\n| - |\n| 1 |').map((b) => b.type)).toEqual([
			'paragraph',
			'table'
		]);
	});

	it('bounds nesting depth on hostile input', () => {
		const deep = '>'.repeat(5000) + ' hi';
		expect(() => parseMarkdown(deep)).not.toThrow();
	});
});
