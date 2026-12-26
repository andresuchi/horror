import { raw } from './texgen.js';
onmessage = (e) => { const r = raw(e.data.n, e.data.hi); postMessage({ n: e.data.n, ...r }, [r.col.buffer, r.rough.buffer, r.nor.buffer]); };
postMessage(1);
