import { createWorker } from 'tesseract.js';
import { reviewPhotoText } from './photoLabel';

export async function readLabelPhoto(file: File, signal: AbortSignal) {
  signal.throwIfAborted();
  const base = new URL(import.meta.env.BASE_URL + '_label-reader/', window.location.origin).href;
  let worker:Awaited<ReturnType<typeof createWorker>>|undefined;
  const terminate=()=>{if(worker) void worker.terminate().catch(()=>{});};
  signal.addEventListener('abort',terminate,{once:true});
  try {
    worker = await createWorker('eng',1,{
      workerPath:base+'worker.min.js',corePath:base,langPath:base,
      workerBlobURL:false,cacheMethod:'none',legacyCore:false,legacyLang:false,
    });
    signal.throwIfAborted();
    const {data}=await worker.recognize(file);
    return reviewPhotoText(data.text);
  } finally {
    signal.removeEventListener('abort',terminate);
    if(worker) await worker.terminate().catch(()=>{});
  }
}
