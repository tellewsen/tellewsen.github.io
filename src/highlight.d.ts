// `import html from './file.ts?highlight'`: see the plugin in vite.config.ts.
declare module '*?highlight' {
	const html: string;
	export default html;
}
