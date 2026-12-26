import { raw } from './texgen.js';
onmessage = (e) => { const { n, hi, y0, y1 } = e.data, r = raw(n, hi, y0, y1); postMessage({ n, y0, ...r }, [r.col.buffer, r.rough.buffer, r.nor.buffer]); };
postMessage(1);
