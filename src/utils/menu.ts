// Mobile menu state, kept out of Header.astro so node:test can run it without a browser.

/** The part of Element the menu uses; real elements and test fakes both fit. */
export interface MenuElement {
	setAttribute(name: string, value: string): void;
	toggleAttribute(name: string, force?: boolean): boolean;
}

export interface MenuParts {
	header: MenuElement;
	button: MenuElement;
	iconOpen: MenuElement;
	iconClose: MenuElement;
	/** Everything outside the header: the open menu covers it, so it must not take focus. */
	behind: readonly MenuElement[];
}

export function setMenuOpen(parts: MenuParts, open: boolean): void {
	parts.header.toggleAttribute('mobile-menu-open', open);
	parts.button.setAttribute('aria-expanded', String(open));
	parts.button.setAttribute('aria-label', open ? 'Close main menu' : 'Open main menu');
	parts.iconOpen.toggleAttribute('hidden', open);
	parts.iconClose.toggleAttribute('hidden', !open);
	for (const el of parts.behind) el.toggleAttribute('inert', open);
}
