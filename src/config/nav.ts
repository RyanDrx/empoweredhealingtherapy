export interface NavItem {
	title: string;
	slug: string;
}

export const nav: NavItem[] = [
	{
		title: 'Home',
		slug: '/',
	},
	{
		title: 'About',
		slug: '/about/',
    },
	{
		title: 'Somatic Experiencing',
		slug: '/somatic-experiencing/',
	},
	{
		title: 'Play Therapy',
		slug: '/play-therapy/',
	},
	{
		title: 'Couples Counseling',
		slug: '/couples-counseling/',
	},
	{
		title: 'Rates & Insurance',
		slug: '/rates-and-insurance/',
	},
    {
        title: 'Resources',
        slug: '/resources/',
    }
	// {
	// 	title: 'Contact',
	// 	slug: '/contact/',
	// },
];
