// Junta todo en un solo index.html que funciona en GitHub Pages o abriéndolo directamente.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--');
writeFileSync('index.html', readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('index.html', (js.length / 1024).toFixed(0) + ' KB');
if (process.argv.includes('--serve')) createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(readFileSync('index.html')); }).listen(8080, () => console.log('http://localhost:8080'));
