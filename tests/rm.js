const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.SB_HTML||require('path').join(__dirname,'..','index.html'),'utf8');const errors=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',beforeParse(w){
 w.addEventListener('error',e=>errors.push(e.message));
 const grad={addColorStop(){}};const ctx=new Proxy({}, {get:(t,k)=>k==='createRadialGradient'?()=>grad:(k in t?t[k]:function(){}),set:(t,k,v)=>{t[k]=v;return true;}});
 w.HTMLCanvasElement.prototype.getContext=()=>ctx;
 w.HTMLCanvasElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:600,height:500});
 w.matchMedia=q=>({matches:/reduced-motion/.test(q),addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};}});
const d=dom.window.document;const c=s=>d.querySelector(s).dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}));
c('[data-act=examples]');c('[data-act=mode][data-v=brain]');
const g=dom.window.__sb.brain.g;
setTimeout(()=>{console.log('reduced motion: alpha',g.alpha,'pulses',g.pulses.length,'raf scheduled',!!g.raf,'finite',g.nodes.every(n=>isFinite(n.x)));console.log(errors.length?errors:'RM OK');process.exit(errors.length?1:0);},500);
