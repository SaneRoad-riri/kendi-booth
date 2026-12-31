/* Anonymous counts for /admin: which pages open and which buttons get used. Never photos, names or notes.
   The tables and functions behind it are in supabase/analytics.sql. The key is the public one, meant to be visible. */
const STATS={url:'https://nvetevfkpaebautvyenb.supabase.co/rest/v1/rpc/',key:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im52ZXRldmZrcGFlYmF1dHZ5ZW5iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwNjgyMzcsImV4cCI6MjExMjY0NDIzN30.OKoTjvTh5EF_5JoVmStOZfy2XaldnnlGwcFLsMSMpao',site:'kendi-booth.vercel.app',
 rpc(fn,body){return fetch(this.url+fn,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:this.key},body:JSON.stringify(body)})}};
/* counting must never get in the way of the booth, so every problem here is swallowed */
const stat=(()=>{let id='',on=false,ref='';
 try{on=location.hostname===STATS.site&&!navigator.globalPrivacyControl&&!navigator.webdriver&&localStorage.getItem('nocount')!=='1';
  if(on){id=localStorage.getItem('visitor');if(!/^[0-9a-f-]{36}$/.test(id||'')){id=crypto.randomUUID();localStorage.setItem('visitor',id)}}}catch{on=false}
 try{const h=new URL(document.referrer).hostname.replace(/^www\./,'');if(h!==location.hostname)ref=h}catch{}
 const ua=navigator.userAgent,pad=/iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)||(/Android/.test(ua)&&!/Mobile/.test(ua));
 const device=pad?'Tablet':/iPhone|Android|Mobile/.test(ua)?'Phone':'Computer';
 return(name,props={})=>{if(!on)return;try{STATS.rpc('kendi_track',{p_name:name,p_visitor:id,p_device:device,p_ref:ref,p_props:props}).catch(()=>{})}catch{}}})();
