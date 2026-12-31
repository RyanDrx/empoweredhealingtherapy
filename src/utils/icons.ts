// Icon shapes read at build time from the installed Iconify sets, so pages ship plain SVG
// instead of asking api.iconify.design for each icon in the visitor's browser.
import { icons as lineMd } from '@iconify-json/line-md';
import { icons as mdi } from '@iconify-json/mdi';

const sets = [lineMd, mdi];

export interface IconShape {
	/** SVG markup that goes inside the <svg> element. */
	body: string;
	width: number;
	height: number;
}

/**
 * `name` is "prefix:icon", for example "mdi:brain". Throws on an unknown name so a typo fails
 * the build instead of printing an empty icon.
 */
export function expectIcon(name: string): IconShape {
	const [prefix, key, extra] = name.split(':');
	// a third segment ("mdi:brain:x") is a malformed name, not the icon before it
	const set = extra === undefined ? sets.find((s) => s.prefix === prefix) : undefined;
	// shortcut: aliases (renamed or rotated icons) are not resolved; add that if one is ever needed
	const icon = set && key !== undefined && Object.hasOwn(set.icons, key) ? set.icons[key] : undefined;
	if (!set || !icon) throw new Error(`Unknown icon: ${name}`);
	return {
		body: icon.body,
		width: icon.width ?? set.width ?? 24,
		height: icon.height ?? set.height ?? 24,
	};
}
