// 노드에서도 브라우저와 같은 vendor/three를 쓰게 한다
import { registerHooks } from 'node:module';
const url = new URL('../vendor/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => s === 'three' ? { url, shortCircuit: true, format: 'module' } : next(s, c) });
