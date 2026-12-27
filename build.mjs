// Junta el juego en index.html, que funciona en GitHub Pages o abriéndolo directamente con personas.js al lado.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
// import X from 'worker:archivo' mete ese archivo, ya empaquetado, como texto
export const worker = { name: 'worker', setup(b) { b.onResolve({ filter: /^worker:/ }, (a) => ({ path: a.path.slice(7), namespace: 'worker' })); b.onLoad({ filter: /.*/, namespace: 'worker' }, async (a) => ({ contents: (await build({ entryPoints: [a.path], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false })).outputFiles[0].text, loader: 'text' })); } };
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none', plugins: [worker] });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--');
writeFileSync('index.html', readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('index.html', (js.length / 1024).toFixed(0) + ' KB');
if (process.argv.includes('--serve')) createServer((q, s) => { const js = q.url.startsWith('/personas.js'); s.setHeader('content-type', (js ? 'text/javascript' : 'text/html') + '; charset=utf-8'); s.end(readFileSync(js ? 'personas.js' : 'index.html')); }).listen(8080, () => console.log('http://localhost:8080'));
