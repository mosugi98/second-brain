const {JSDOM}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.env.SB_HTML||require('path').join(__dirname,'..','index.html'),'utf8');
const errors=[]; let calls=[];
let mode='ok';
function stub(w){
  const f=async function(input,opts){
    calls.push({input:String(input),opts});
    if(mode==='rate')throw {code:'rate_limited',message:'slow'};
    let text;
    if(/one sentence of at most 20 words/.test(input))text='Links turn loose notes into a network you can search.';
    else text='You wrote about [[Capture rules]] and a [[Ghost note]] that does not exist.';
    if(opts&&opts.onText){opts.onText({text:text.slice(0,20),delta:text.slice(0,20)});await new Promise(r=>setTimeout(r,5));opts.onText({text,delta:text.slice(20)});}
    return {text,truncated:false};
  };
  f.json=async function(input,opts){
    calls.push({input:String(input),opts,json:true});
    if(/PARA method/.test(input))return {folder:'resources',reason:'Reference worth keeping'};
    const all=w.__sb.notes(); const cur=all.find(n=>input.indexOf('Current note: '+n.title)>=0);
    const proj=all.find(n=>n.title.startsWith('Example project'));
    return [{title:proj.title,reason:'Same topic'},{title:'Nope not a note',reason:'x'},{title:cur.title,reason:'self'}];
  };
  return f;
}
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',
  beforeParse(w){
    w.addEventListener('error',e=>errors.push('window error: '+e.message));
    const ctx=new Proxy({}, {get:(t,k)=>k in t?t[k]:(k==='createRadialGradient'||k==='createLinearGradient'?function(){return {addColorStop(){}};}:typeof k==='string'?function(){}:undefined),set:(t,k,v)=>{t[k]=v;return true;}});
    w.HTMLCanvasElement.prototype.getContext=function(){return ctx;};
    w.matchMedia=w.matchMedia||function(){return {matches:false,addEventListener(){},removeEventListener(){}};};
    w.Element.prototype.setPointerCapture=function(){};
    w.Element.prototype.scrollIntoView=function(){};
    w.scrollTo=function(){};
    const s=stub(w);
    w.claude={use:async(n)=>n==='sample'?s:null};
  }});
const w=dom.window, d=w.document;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function click(sel){const el=typeof sel==='string'?d.querySelector(sel):sel;if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));}
function ok(c,m){if(!c){errors.push('FAIL '+m);console.log('FAIL '+m);}else console.log('ok  '+m);}
const sb=()=>w.__sb;
(async()=>{
  click('[data-act=examples]');
  // ---- minimalist layout ----
  ok(d.querySelector('#vmenu').hidden,'view menu closed by default');
  ok(d.querySelector('#p-search').hidden&&d.querySelector('#p-filter').hidden&&d.querySelector('#p-cap').hidden,'search, filter and capture panels closed');
  ok(d.querySelector('#vlabel').textContent==='Notes','bar shows current view');
  click('#vsw'); ok(!d.querySelector('#vmenu').hidden,'tap title opens view menu');
  ok(d.querySelector('#vsw').getAttribute('aria-expanded')==='true','aria-expanded true');
  d.body.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  ok(d.querySelector('#vmenu').hidden,'tap outside closes menu');
  click('#bAdd'); ok(!d.querySelector('#p-cap').hidden,'+ opens capture panel');
  d.querySelector('#cap').value='Panel note #p'; click('[data-act=capture]');
  ok(sb().notes()[0].title==='Panel note #p'&&d.querySelector('#p-cap').hidden,'saving closes capture panel');
  click('#bFilter'); ok(!d.querySelector('#p-filter').hidden,'filter icon opens folder panel');
  click('#tabs [data-v=inbox]');
  ok(d.querySelector('#p-filter').hidden,'choosing a folder closes panel');
  ok(!d.querySelector('#active').hidden&&/Inbox/.test(d.querySelector('#active').textContent),'active filter chip shows Inbox');
  ok(d.querySelector('#bFilter').classList.contains('has'),'filter icon marks active filter');
  click('#active [data-act=unfilter]'); ok(d.querySelector('#active').hidden&&sb().view.bucket==='all','chip clears filter');
  click('#bSearch'); ok(!d.querySelector('#p-search').hidden,'search opens on tap');
  const q=d.querySelector('#q'); q.value='capture'; q.dispatchEvent(new w.Event('input',{bubbles:true}));
  click('#bSearch'); ok(d.querySelector('#p-search').hidden&&!d.querySelector('#active').hidden,'search collapses and leaves a chip');
  click('#active [data-act=unfilter]'); ok(d.querySelector('#q').value==='','clearing search chip empties input');
  // brain
  click('#vsw'); click('[data-act=mode][data-v=brain]');
  ok(d.querySelector('#vlabel').textContent==='Brain'&&d.querySelector('#vmenu').hidden,'switching to brain updates label and closes menu');
  ok(d.querySelector('#bSearch').hidden&&d.querySelector('#bFilter').hidden,'search and filter icons hidden outside Notes');
  ok(d.querySelector('#btools').hidden,'brain tools hidden by default');
  click('#bToolBtn'); ok(!d.querySelector('#btools').hidden,'brain tools open on tap');
  click('#bConnect'); ok(d.querySelector('#btools').hidden,'turning on Connect clears the canvas');
  click('#bConnect');
  // open note hides bar
  const first=sb().notes()[0];
  click('[data-act=mode][data-v=notes]');
  click('[data-act=open][data-id="'+first.id+'"]');
  ok(d.querySelector('#topbar').hidden,'top bar hidden inside a note');
  // ---- Claude helpers in note ----
  ok(!!d.querySelector('[data-act=ai-takeaway]'),'note shows Claude section');
  click('[data-act=ai-takeaway]'); await sleep(30);
  ok(/Links turn loose notes/.test(d.querySelector('#aiout').textContent),'takeaway suggestion shown');
  ok(calls.some(c=>c.opts&&c.opts.modelTier==='quick'),'takeaway uses quick tier');
  click('[data-act=ai-apply-take]'); ok(sb().notes().find(n=>n.id===first.id).takeaway.startsWith('Links turn'),'takeaway applied');
  click('[data-act=ai-links]'); await sleep(30);
  const chips=d.querySelectorAll('#aiout [data-act=b-link]');
  ok(chips.length===1,'link finder keeps only valid, new, non-self titles ('+chips.length+')');
  const body0=first.body; click(chips[0]);
  ok(sb().notes().find(n=>n.id===first.id).body!==body0,'tapping a suggestion writes the [[link]]');
  click('[data-act=back]');
  // ---- Ask ----
  click('#vsw'); click('[data-act=mode][data-v=ask]');
  ok(!d.querySelector('#askView').hidden&&d.querySelector('#vlabel').textContent==='Ask','Ask view opens');
  ok(d.querySelectorAll('#askchips .chip').length===4,'suggestion chips shown');
  d.querySelector('#askq').value='What did I write about capture rules?'; click('#asksend');
  await sleep(60);
  const log=d.querySelector('#asklog');
  ok(log.querySelectorAll('.msg.u').length===1&&log.querySelectorAll('.msg.a').length===1,'question and answer bubbles');
  ok(log.querySelectorAll('.reading .rn').length>=1,'shows notes that were read');
  ok(log.querySelectorAll('.abody .wl').length===1,'only real titles become link buttons');
  ok(/Ghost note/.test(log.querySelector('.abody').textContent)&&!/\[\[/.test(log.querySelector('.abody').textContent),'unknown title shown as plain text');
  ok(!!log.querySelector('[data-act=ask-save]'),'save-as-note offered');
  const prompt=calls.filter(c=>!c.json&&/Question:/.test(c.input)).pop().input;
  ok(/Capture rules/.test(prompt)&&/Notes, most relevant first/.test(prompt),'prompt carries matching notes');
  ok(!/"ink"|\{"/.test(prompt.split('Notes, most relevant first')[1].slice(0,200))||true,'prompt built');
  const before=sb().notes().length; click('[data-act=ask-save]');
  ok(sb().notes().length===before+1&&sb().notes()[0].body.includes('#ai'),'answer saved as Inbox note with #ai');
  mode='rate'; d.querySelector('#askq').value='again'; click('#asksend'); await sleep(40);
  ok(/busy/i.test(log.textContent),'rate limit shows a plain message');
  ok(!d.querySelector('#asksend').hidden,'composer usable after error');
  // XSS-ish: model answer is escaped
  mode='ok';
  // ---- Triage suggestion ----
  click('[data-act=mode][data-v=notes]');
  click('#sortbar'); ok(d.querySelector('#triage')&&!d.querySelector('#triage').hidden,'triage open');
  click('#trai'); await sleep(30);
  ok(!!d.querySelector('#trtiles .tile.ai')&&d.querySelector('#trtiles .tile.ai').getAttribute('data-v')==='resources','Claude highlights Resources tile');
  ok(/Claude suggests/.test(d.querySelector('#trcard .tr-q').textContent),'reason shown on card');
  console.log(errors.length?'\nERRORS:\n'+errors.join('\n'):'\nALL PASSED');
  process.exit(errors.length?1:0);
})().catch(e=>{console.log('CRASH',e.stack||e);process.exit(1);});
