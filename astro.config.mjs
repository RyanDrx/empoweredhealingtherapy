import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import lit from '@astrojs/lit';
import NetlifyCMS from 'astro-netlify-cms';
import robotsTxt from 'astro-robots-txt';
import partytown from '@astrojs/partytown';
import tailwindcss from '@tailwindcss/vite';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// Pages kept out of the sitemap. Each also sends noindex (meta tag, or X-Robots-Tag in netlify.toml).
const NOT_IN_SITEMAP = /\/(admin|contact-thank-you)\/$/;
assert.ok(NOT_IN_SITEMAP.test('https://www.empoweredhealingwa.com/admin/'));
assert.ok(!NOT_IN_SITEMAP.test('https://www.empoweredhealingwa.com/contact/'));

/** IndexNow keys: 8 to 128 characters of a-z, A-Z, 0-9 and dashes (netlify/lib/indexnow.ts checks the same). */
const INDEXNOW_KEY_SHAPE = /^[A-Za-z0-9-]{8,128}$/;
// The IndexNow key file at the site root, written from the environment at build so the key is never in git.
const indexNowKeyFile = () => ({
	name: 'indexnow-key-file',
	hooks: {
		'astro:build:done': async ({ dir }) => {
			const key = process.env.INDEXNOW_KEY;
			if (key === undefined || !INDEXNOW_KEY_SHAPE.test(key)) return;
			await writeFile(new URL(`${key}.txt`, dir), key);
		},
	},
});

// https://astro.build/config
export default defineConfig({
	site: 'https://www.empoweredhealingwa.com',
	// Your public domain, e.g.: https://my-site.dev/. Used to generate sitemaps and canonical URLs.
	integrations: [
		sitemap({
			filter: (page) => !NOT_IN_SITEMAP.test(page),
			// Force single sitemap file instead of sitemap-index
			entryLimit: 50000, // This sets a high limit to keep everything in one file
			// OR you can set it to a lower number if you want multiple files
		}),
		mdx(),
		lit(),
		robotsTxt(),
		partytown({
			// Adds dataLayer.push as a forwarding-event.
			config: {
				forward: ['dataLayer.push'],
			},
		}),
		indexNowKeyFile(),
		NetlifyCMS({
			config: {
				backend: {
					name: 'git-gateway',
					branch: 'main',
				},
				media_folder: 'public/assets/cms/images',
				public_folder: '/assets/cms/',
				collections: [
					{
						name: 'pageContent',
						label: 'Page Content',
						delete: false,
						editor: {
							preview: false,
						},
						files: [
							{
								name: 'home',
								label: 'Home',
								file: '/public/cms/home.json',
								description: 'Home Page Content',
								fields: [
									{
										name: 'title',
										widget: 'string',
										label: 'Site Title',
									},
									{
										name: 'description',
										widget: 'string',
										label: 'Site Description',
									},
									{
										name: 'quote',
										widget: 'string',
										label: 'Quote',
									},
									{
										name: 'quoteAuthor',
										widget: 'string',
										label: 'Quote Author',
									},
									{
										name: 'introTitle',
										widget: 'string',
										label: 'Intro Title',
									},
									{
										name: 'introDescription',
										widget: 'text',
										label: 'Intro Description',
									},
									{
										name: 'telehealth',
										widget: 'text',
										label: 'Telehealth Description',
									},
									{
                                        name: 'inPerson',
                                        widget: 'text',
                                        label: 'In Person Description',
									},
								],
							},
							{
								name: 'about',
								label: 'About',
								file: '/public/cms/about.json',
								description: 'Home Page Content',
								fields: [
									{
										name: 'aboutBlurb',
										widget: 'string',
										label: 'About Blurb',
									},
									{
										name: 'aboutContent',
										widget: 'text',
										label: 'About Content',
									},
									{
										name: 'education',
										widget: 'text',
										label: 'Education',
									},
									{
										name: 'training',
										widget: 'text',
										label: 'Training',
									},
									{
										name: 'licenseNumber',
										widget: 'string',
										label: 'License Number',
									},
									{
										name: 'quote',
										widget: 'string',
										label: 'Quote',
									},
									{
										name: 'quoteAuthor',
										widget: 'string',
										label: 'Quote Author',
									},
								],
							},
							{
								name: 'ratesAndInsurance',
								label: 'Rates and Insurance',
								file: '/public/cms/ratesandinsurance.json',
								description: 'Rates and Insurance Content',
								fields: [
									{
										name: 'phoneConsultation',
										widget: 'text',
										label: 'Phone Consultation',
									},
									{
										name: 'medicalInsurance',
										widget: 'text',
										label: 'Medical Insurance',
									},
									{
										name: 'payments',
										widget: 'text',
										label: 'Credit Card & HSAs',
									},
									{
										name: 'cancelationPolicy',
										widget: 'text',
										label: 'Cancelation Policy',
									},
									{
										name: 'quote',
										widget: 'string',
										label: 'Quote',
									},
									{
										name: 'quoteAuthor',
										widget: 'string',
										label: 'Quote Author',
									},
								],
							},
							{
								name: 'somaticExperiencing',
								label: 'Somatic Experiencing',
								file: '/public/cms/somaticExperiencing.json',
								description: 'Rates and Insurance Content',
								fields: [
									{
										name: 'quote',
										widget: 'string',
										label: 'Quote',
									},
									{
										name: 'quoteAuthor',
										widget: 'string',
										label: 'Quote Author',
									},
									{
										name: 'whatIsSE',
										widget: 'text',
										label: 'What is Somatic Experiencing?',
									},
									{
										name: 'whySE',
										widget: 'text',
										label: 'Why Somatic Experiencing?',
									},
								],
							},
							{
								name: 'resources',
								label: 'Resources Content',
								file: '/public/cms/resources.json',
								description: 'Resources & Helpful links Content',
								fields: [
									{
										name: 'quote',
										widget: 'string',
										label: 'Quote',
									},
									{
										name: 'quoteAuthor',
										widget: 'string',
										label: 'Quote Author',
									},
								],
							},
						],
					},
					{
						name: 'resourceLinks',
						label: 'Resource Link',
						folder: '/public/cms/ResourceLinks',
						slug: '{{year}}-{{month}}-{{day}}-{{slug}}',
						create: true,
						extension: 'json',
						description: 'Resource Links',
						fields: [
							{
								name: 'title',
								widget: 'string',
								label: 'Resource Title',
								required: true,
							},
							{
								name: 'resourceLink',
								widget: 'string',
								required: true,
								label: 'Link',
							},
							{
								name: 'description',
								widget: 'text',
								label: 'Description',
								required: false,
							},
						],
					},
				],
			},
		}),
	],
	// Add renderers to the config
	// This is for the astro-icon package. You can find more about the package here: https://www.npmjs.com/package/astro-icon
	vite: {
		plugins: [tailwindcss()],
		ssr: {
			external: ['svgo'],
			noExternal: ['@iconify-json/*'],
		},
		build: {
			rollupOptions: {
				onwarn(warning, warn) {
					// Suppress eval warnings from netlify-cms-app
					if (warning.code === 'EVAL' && warning.id?.includes('netlify-cms-app')) {
						return;
					}
					warn(warning);
				},
			},
		},
	},
});
