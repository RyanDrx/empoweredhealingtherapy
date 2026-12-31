import type { NavItem } from './nav';

export interface FooterSocial {
	name: string;
	url: string;
	icon: string;
}

export interface FooterList {
	title: string;
	items: NavItem[];
}

export const footerSocials: FooterSocial[] = [];

export const footerLists: FooterList[] = [
	{
		title: 'Practice',
		items: [
			{ title: 'About Meaghan', slug: '/about/' },
			{ title: 'Rates & Insurance', slug: '/rates-and-insurance/' },
			{ title: 'Resources', slug: '/resources/' },
			{ title: 'Contact', slug: '/contact/' },
		],
	},
	{
		title: 'Services',
		items: [
			{ title: 'Somatic Experiencing', slug: '/somatic-experiencing/' },
			{ title: 'Couples Counseling', slug: '/couples-counseling/' },
			{ title: 'Play Therapy', slug: '/play-therapy/' },
		],
	},
	{
		title: 'Get Started',
		items: [
			{ title: 'Free 15-min consult', slug: '/contact/' },
			{ title: 'Client portal', slug: 'https://www.therapyportal.com/p/empowered98403/' },
		],
	},
];
