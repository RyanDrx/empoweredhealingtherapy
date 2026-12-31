import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expectIcon } from './icons.ts';

test('expectIcon returns the shape of an icon from each set', () => {
	const menu = expectIcon('line-md:menu');
	assert.match(menu.body, /<path/);
	assert.deepEqual([menu.width, menu.height], [24, 24]);
	assert.match(expectIcon('mdi:brain').body, /<path/);
});

test('expectIcon throws on an unknown icon, set or malformed name', () => {
	for (const name of ['line-md:not-an-icon', 'nope:menu', 'menu', '', 'mdi:constructor', 'line-md:menu:typo', 'line-md:menu:']) {
		assert.throws(() => expectIcon(name), new Error(`Unknown icon: ${name}`));
	}
});
