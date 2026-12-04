import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const sharedScssVariablesPath = path.resolve(projectRoot, 'src', 'styles', 'variables.scss');
// Inline the shared Sass variables instead of putting a Windows absolute path
// inside an import statement. Sass may interpret drive-letter paths as module URLs
// on Windows; Node's filesystem API resolves the path safely before Sass runs.
const sharedScssVariables = fs.readFileSync(sharedScssVariablesPath, 'utf8');

export default defineConfig({
	plugins: [sveltekit()],
	css: {
		preprocessorOptions: {
			scss: {
				api: 'modern',
				additionalData: `${sharedScssVariables}\n`
			}
		}
	},
	server: {
		fs: {
			allow: ['..']
		}
	}
});
