import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setMenuOpen, type MenuElement } from './menu.ts';

class FakeElement implements MenuElement {
	attrs = new Map<string, string>();
	setAttribute(name: string, value: string): void {
		this.attrs.set(name, value);
	}
	toggleAttribute(name: string, force?: boolean): boolean {
		const on = force ?? !this.attrs.has(name);
		if (on) this.attrs.set(name, '');
		else this.attrs.delete(name);
		return on;
	}
}

test('setMenuOpen opens, then closes back to the starting state', () => {
	const header = new FakeElement();
	const button = new FakeElement();
	const iconOpen = new FakeElement();
	const iconClose = new FakeElement();
	const main = new FakeElement();
	const footer = new FakeElement();
	iconClose.toggleAttribute('hidden', true);
	const parts = { header, button, iconOpen, iconClose, behind: [main, footer] };

	setMenuOpen(parts, true);
	assert.ok(header.attrs.has('mobile-menu-open'));
	assert.equal(button.attrs.get('aria-expanded'), 'true');
	assert.equal(button.attrs.get('aria-label'), 'Close main menu');
	assert.ok(iconOpen.attrs.has('hidden'));
	assert.ok(!iconClose.attrs.has('hidden'));
	assert.ok(main.attrs.has('inert') && footer.attrs.has('inert'));

	// closing twice must not flip anything back on
	setMenuOpen(parts, false);
	setMenuOpen(parts, false);
	assert.ok(!header.attrs.has('mobile-menu-open'));
	assert.equal(button.attrs.get('aria-expanded'), 'false');
	assert.equal(button.attrs.get('aria-label'), 'Open main menu');
	assert.ok(!iconOpen.attrs.has('hidden'));
	assert.ok(iconClose.attrs.has('hidden'));
	assert.ok(!main.attrs.has('inert') && !footer.attrs.has('inert'));
});
