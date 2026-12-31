/* Finds faces off the main thread, so a slow phone never freezes the page. Photos stay on the device. */
importScripts('face-api.js');
const F=self.faceapi,here=new URL('.',self.location.href).href,None=class{};
F.env.setEnv({Canvas:self.OffscreenCanvas||None,CanvasRenderingContext2D:self.OffscreenCanvasRenderingContext2D||None,Image:None,ImageData:self.ImageData,Video:None,
 createCanvasElement:()=>new OffscreenCanvas(1,1),createImageElement:()=>new None,createVideoElement:()=>new None,fetch:self.fetch.bind(self),readFile:()=>Promise.reject(Error('no files'))});
const avg=(p,a,b)=>{let x=0,y=0;for(let i=a;i<b;i++){x+=p[i].x;y+=p[i].y}return[x/(b-a),y/(b-a)]};
async function find({data,w,h}){
 const t=F.tf.tidy(()=>F.tf.tensor4d(new Uint8Array(data),[1,h,w,4],'int32').slice([0,0,0,0],[1,h,w,3]).toFloat());
 try{const got=await F.detectAllFaces(t,new F.TinyFaceDetectorOptions({inputSize:256,scoreThreshold:.32})).withFaceLandmarks(true);
  return got.slice(0,5).map(g=>{const p=g.landmarks.positions;return[avg(p,36,42),avg(p,42,48),[p[1].x,p[1].y],[p[15].x,p[15].y],[p[30].x,p[30].y]].map(([x,y])=>[x/w,y/h])})}
 finally{t.dispose()}}
const ready=(async()=>{
 F.tf.setWasmPaths({'tfjs-backend-wasm.wasm':here+'tfjs-backend-wasm.wasm','tfjs-backend-wasm-simd.wasm':here+'tfjs-backend-wasm-simd.wasm','tfjs-backend-wasm-threaded-simd.wasm':here+'tfjs-backend-wasm-simd.wasm'});
 let ok=false;try{ok=await F.tf.setBackend('wasm')}catch{}if(!ok)await F.tf.setBackend('cpu');await F.tf.ready();
 await Promise.all([F.nets.tinyFaceDetector.loadFromUri(here),F.nets.faceLandmark68TinyNet.loadFromUri(here)]);
 await find({data:new Uint8Array(64*48*4).buffer,w:64,h:48});postMessage({ready:F.tf.getBackend()})})().catch(e=>postMessage({fail:String(e)}));
onmessage=async e=>{await ready;try{postMessage({faces:await find(e.data)})}catch(x){postMessage({faces:[],error:String(x)})}};
