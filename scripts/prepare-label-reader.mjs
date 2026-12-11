import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const root = (name) => dirname(require.resolve(name + '/package.json'));
const out = new URL('../public/_label-reader/', import.meta.url);
mkdirSync(out,{recursive:true});
const files = [
  ['tesseract.js','dist/worker.min.js','worker.min.js'],
  ['tesseract.js','LICENSE.md','LICENSE-tesseract.js.md'],
  ['tesseract.js-core','LICENSE','LICENSE-tesseract-core.txt'],
  ['tesseract.js-core','tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core','tesseract-core-simd-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js'],
  ['@tesseract.js-data/eng','4.0.0_best_int/eng.traineddata.gz','eng.traineddata.gz'],
  ['@tesseract.js-data/eng','README.md','LANGUAGE-DATA.md'],
];
for(const [name, source, target] of files) copyFileSync(join(root(name),source),new URL(target,out));
