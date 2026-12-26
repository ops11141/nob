// عامل صوت مِشكاة: يولّد صوت حامد (ar-SA-HamedNeural) عند الطلب.
// سبب وجوده: خدمة القراءة ترفض اتصال WebSocket المباشر من متصفح موقعنا
// (Origin الخاص بالموقع)، فكان الصوت لا يعمل على جوال محمد. العامل يتصل
// بالخدمة من جهة الخادم ويعيد MP3 جاهزًا للصفحة.
const TOKEN='6A5AA1D4EAFF4E9FB37E23D68491D6F4';
function ttsEdgeToken(){
  const TOKEN='6A5AA1D4EAFF4E9FB37E23D68491D6F4';
  const INIT=[0x6A09E667,0xBB67AE85,0x3C6EF372,0xA54FF53A,0x510E527F,0x9B05688C,0x1F83D9AB,0x5BE0CD19];
  const STATE=[0xFD9FBEA2,0x91243CE7,0xBE499094,0xCD2E1E0A,0x6C006F49,0x04BD35AB,0xFEB0A7E4,0x03EFFBD2];
  const SCHED=[0xEB24BF9E,0x1558691F,0xA0C09EE2,0x0CFA32BA,0xA622EE8C,0xD1DD9491,0xC0DD25A0,0xF9E70AB6,0xF0C31573,0x7058CE4E,0x7188E606,0x00E5AB33,0xD258B060,0x72766564];
  const K=[0x428A2F98,0x71374491,0xB5C0FBCF,0xE9B5DBA5,0x3956C25B,0x59F111F1,0x923F82A4,0xAB1C5ED5,0xD807AA98,0x12835B01,0x243185BE,0x550C7DC3,0x72BE5D74,0x80DEB1FE,0x9BDC06A7,0xC19BF174,0xE49B69C1,0xEFBE4786,0x0FC19DC6,0x240CA1CC,0x2DE92C6F,0x4A7484AA,0x5CB0A9DC,0x76F988DA,0x983E5152,0xA831C66D,0xB00327C8,0xBF597FC7,0xC6E00BF3,0xD5A79147,0x06CA6351,0x14292967,0x27B70A85,0x2E1B2138,0x4D2C6DFC,0x53380D13,0x650A7354,0x766A0ABB,0x81C2C92E,0x92722C85,0xA2BFE8A1,0xA81A664B,0xC24B8B70,0xC76C51A3,0xD192E819,0xD6990624,0xF40E3585,0x106AA070,0x19A4C116,0x1E376C08,0x2748774C,0x34B0BCB5,0x391C0CB3,0x4ED8AA4A,0x5B9CCA4F,0x682E6FF3,0x748F82EE,0x78A5636F,0x84C87814,0x8CC70208,0x90BEFFFA,0xA4506CEB,0xBEF9A3F7,0xC67178F2];
  const KB=K.slice();KB[14]=0xC9DC06A7;
  const COEF=[[0xE82E91B1,0xB32700D0],[0x44DE24C6,0x88DFF51D],[0x3BEB65BC,0x29514038],[0xC89C5933,0xB328CBDF],[0x8D1EC211,0xD405B4D5],[0x314EF5D5,0x26E55F3C],[0xE92491B1,0x607801C6],[0xF0A5B9D5,0x82B2C1FB],[0x06064CF3,0xFA51A3DA],[0xDA79FA60,0x207CC464],[0xBED20560,0x3C3C74F3],[0x89F9C9F8,0xD2D14B61],[0x35FA38C6,0xBB04A2C1],[0xCB49E3C6,0xC5626167]];
  const u=x=>x>>>0,rotr=(x,n)=>u((x>>>n)|(x<<(32-n))),rol16=x=>u((x<<16)|(x>>>16));
  const sig0=x=>u((x>>>7)^(x<<25)^(x>>>18)^(x<<14)^(x>>>3));
  const sig1=x=>u((x>>>17)^(x<<15)^(x>>>19)^(x<<13)^(x>>>10));
  function expand(w,first){for(let i=first;i<64;i++){const x=w[i-2],y=w[i-15];
    w[i]=u(u((x>>>17)^(x<<15)^(x>>>19)^(x<<13)^(x>>>10))+w[i-7]+u((y>>>7)^(y<<25)^(y>>>18)^(y<<14)^(y>>>3))+w[i-16]);}}
  function rounds(state,w,first){let[a,b,c,d,e,f,g,h]=state;const consts=first===14?KB:K;
    for(let i=first;i<64;i++){const t1=u(h+u(rotr(e,6)^rotr(e,11)^rotr(e,25))+u(g^(e&(f^g)))+consts[i]+w[i]);
      const t2=u(u(rotr(a,2)^rotr(a,13)^rotr(a,22))+u((a&b)|(c&(a|b))));
      h=g;g=f;f=e;e=u(d+t1);d=c;c=b;b=a;a=u(t1+t2);}
    return[a,b,c,d,e,f,g,h];}
  function shaInit(data){const w=new Array(64).fill(0);
    w[14]=(data[0]<<16)|(data[1]<<8)|data[2];
    w[15]=u((data[3]<<24)|(data[4]<<16)|(data[5]<<8)|data[6]);
    for(let i=16;i<30;i++){let v=SCHED[i-16];
      if(i-2>=14)v+=i===16?u(sig1(w[i-2])^0x000B92C0):sig1(w[i-2]);
      if(i-7>=14)v+=w[i-7];
      if(i-15>=14)v+=i===29?u(sig0(w[i-15])^0x059C0B80):sig0(w[i-15]);
      w[i]=u(v);}
    w[30]=u(sig1(w[28])+w[23]+sig0(w[15])+w[14]+0xC9DC06A7-K[14]);
    expand(w,31);const work=rounds(STATE,w,14);
    return INIT.map((x,i)=>u(x+work[i]));}
  function shaDigest(data){const length=57+data.length;const rest=[...data.slice(7),0x80];
    const zeros=((55-length)%64+64)%64;for(let i=0;i<zeros;i++)rest.push(0);
    const bits=length*8;for(let i=7;i>=0;i--)rest.push(Math.floor(bits/Math.pow(2,i*8))&0xff);
    let state=shaInit(data.slice(0,7));
    for(let off=0;off<rest.length;off+=64){const w=new Array(64).fill(0);
      for(let i=0;i<16;i++)w[i]=u((rest[off+i*4]<<24)|(rest[off+i*4+1]<<16)|(rest[off+i*4+2]<<8)|rest[off+i*4+3]);
      expand(w,16);const work=rounds(state,w,0);state=state.map((x,i)=>u(x+work[i]));}
    const out=[];for(const x of state)out.push((x>>>24)&255,(x>>>16)&255,(x>>>8)&255,x&255);return out;}
  function cs64(data,digest){const le=(arr,o)=>u(arr[o]|(arr[o+1]<<8)|(arr[o+2]<<16)|(arr[o+3]<<24));
    const keyA=u(le(digest,0)|1),keyB=u(le(digest,4)|1);
    const factors=[Math.imul(keyA,0x82893933)>>>0,Math.imul(keyB,0x82893933)>>>0];
    const terms=COEF.map(([coef],i)=>Math.imul(coef,factors[i%2])>>>0);
    const offsets=COEF.map(([,off])=>off);
    const padded=[0,...data];while(padded.length%4)padded.push(0);
    const words=[];for(let i=0;i<padded.length;i+=4)words.push(le(padded,i));
    if(words.length%2)words.push(0);
    words.forEach((word,i)=>{let term=Math.imul(word,i%2===0?keyA:keyB)>>>0;
      let offset=Math.imul(rol16(word),i%2===0?0xEF0569FB:0xC31713DB)>>>0;
      if(i===0){term=u(term+Math.imul(0xF2F90B1A,factors[0]));offset=u(offset+0x0B1A0000);}
      terms.push(term);offsets.push(offset);});
    let swapAcc=0,swapLast=0,state=0,acc=0;
    for(let i=0;i<terms.length;i+=2){const x=terms[i],y=terms[i+1];
      let t=rol16(u(offsets[i]+x));let q=Math.imul(t,0x76F50F34)>>>0;
      swapAcc=u(swapAcc+u(Math.imul(rol16(q),0xC3EFEA97)+q));
      t=rol16(u(offsets[i+1]+y));q=Math.imul(t,0x1881CE3C)>>>0;
      swapLast=u(Math.imul(rol16(q),0x35BD1EC9)+q);swapAcc=u(swapAcc+swapLast);
      state=u(Math.imul(state,keyA)+x);
      state=Math.imul(rol16(state),0xCF98B111)>>>0;
      state=Math.imul(rol16(state),0x87085B9F)>>>0;
      state=Math.imul(rol16(state),0x12CEB96D)>>>0;
      state=Math.imul(rol16(state),0x257E1D83)>>>0;
      acc=u(acc+state);
      t=u(Math.imul(state,keyB)+y);
      t=Math.imul(rol16(t),0xA27416F5)>>>0;
      t=Math.imul(rol16(t),0xD38396FF)>>>0;
      state=Math.imul(rol16(u(Math.imul(rol16(t),0x7C932B89))),0xBFA49F69)>>>0;
      acc=u(acc+state);}
    return[u(swapLast^state),u(swapAcc^acc)];}
  let ticks=Date.now()/1000+11644473600;ticks-=ticks%300;ticks*=1e7;
  const data=[...new TextEncoder().encode(ticks.toFixed(0)+TOKEN)];
  const digest=shaDigest(data);const[c1,c2]=cs64(data,digest);
  const hex=arr=>arr.map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
  return hex([c1&255,(c1>>>8)&255,(c1>>>16)&255,(c1>>>24)&255,c2&255,(c2>>>8)&255,(c2>>>16)&255,(c2>>>24)&255])+'-'+hex(digest);
}
const CORS={'Access-Control-Allow-Origin':'https://ops11141.github.io','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'};
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
async function synthesize(text,ratePct){
  const uuid=()=>crypto.randomUUID().replace(/-/g,'');
  const ts=()=>new Date().toISOString().replace(/[-:.]/g,'').slice(0,-1)+'Z';
  const url='https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1'
    +'?TrustedClientToken='+TOKEN+'&Sec-MS-GEC='+ttsEdgeToken()
    +'&Sec-MS-GEC-Version=2-143.0.3650.75&ConnectionId='+uuid();
  const rate=(ratePct>=0?'+':'')+ratePct+'%';
  const ssml="<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ar-SA'>"
    +"<voice name='Microsoft Server Speech Text to Speech Voice (ar-SA, HamedNeural)'>"
    +"<prosody pitch='+0Hz' rate='"+rate+"' volume='+0%'>"+esc(text)+"</prosody></voice></speak>";
  const resp=await fetch(url,{headers:{
    'Upgrade':'websocket',
    'Origin':'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
    'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0'
  }});
  const ws=resp.webSocket;
  if(!ws)throw new Error('upstream status '+resp.status);
  ws.accept();
  const chunks=[];
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{try{ws.close()}catch(e){}reject(new Error('upstream timeout'))},25000);
    ws.addEventListener('message',ev=>{
      if(typeof ev.data==='string'){
        if(ev.data.includes('Path:turn.end')){clearTimeout(timer);try{ws.close()}catch(e){}resolve();}
      }else{
        const buf=new Uint8Array(ev.data);
        const headerLen=(buf[0]<<8)|buf[1];
        const header=new TextDecoder().decode(buf.slice(2,2+headerLen));
        if(header.includes('Path:audio'))chunks.push(buf.slice(2+headerLen));
      }
    });
    ws.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('upstream websocket error'))});
    ws.addEventListener('close',()=>{clearTimeout(timer);resolve();});
    ws.send('X-Timestamp:'+ts()+'\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n'
      +JSON.stringify({context:{synthesis:{audio:{metadataoptions:{sentenceBoundaryEnabled:'false',wordBoundaryEnabled:'false'},outputFormat:'audio-24khz-48kbitrate-mono-mp3'}}}}));
    ws.send('X-RequestId:'+uuid()+'\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:'+ts()+'Z\r\nPath:ssml\r\n\r\n'+ssml);
  });
  if(!chunks.length)throw new Error('no audio from upstream');
  let total=0;for(const c of chunks)total+=c.length;
  const out=new Uint8Array(total);let off=0;
  for(const c of chunks){out.set(c,off);off+=c.length}
  return out;
}
export default {
  async fetch(request){
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
    if(request.method!=='POST')return new Response('mishkat-tts ok',{headers:CORS});
    let body;
    try{body=await request.json()}catch(e){return new Response('bad json',{status:400,headers:CORS})}
    const text=String(body.text||'').trim().slice(0,600);
    if(!text)return new Response('no text',{status:400,headers:CORS});
    const ratePct=Math.max(-50,Math.min(100,Math.round(Number(body.rate)||0)));
    try{
      const audio=await synthesize(text,ratePct);
      return new Response(audio,{headers:{...CORS,'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=86400'}});
    }catch(e){
      return new Response('tts failed: '+(e&&e.message?e.message:e),{status:502,headers:CORS});
    }
  }
};
