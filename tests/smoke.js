const {JSDOM}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.env.SB_HTML||require('path').join(__dirname,'..','index.html'),'utf8');
const errors=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',
  beforeParse(w){
    w.addEventListener('error',e=>errors.push('window error: '+e.message));
    const ctx=new Proxy({}, {get:(t,k)=>k in t?t[k]:(typeof k==='string'?function(){}:undefined),set:(t,k,v)=>{t[k]=v;return true;}});
    w.HTMLCanvasElement.prototype.getContext=function(){return ctx;};
    w.matchMedia=w.matchMedia||function(){return {matches:false,addEventListener(){},removeEventListener(){}};};
    w.Element.prototype.setPointerCapture=function(){};
    w.scrollTo=function(){};
  }});
const w=dom.window, d=w.document;
function click(sel){const el=typeof sel==='string'?d.querySelector(sel):sel;if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));}
function ptr(type,x,y,extra){const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y});const props=Object.assign({pointerId:1,isPrimary:true,pointerType:'pen',pressure:.6,buttons:1},extra||{});for(const k in props)Object.defineProperty(e,k,{value:props[k]});d.querySelector('#inkcv').dispatchEvent(e);}
const sb=()=>w.__sb;
function ok(c,m){if(!c){errors.push('FAIL '+m);}else console.log('ok  '+m);}

(async()=>{
  ok(sb().notes().length===0,'starts empty');
  ok(!d.querySelector('#welcome').hidden,'welcome visible when empty');
  click('[data-act=examples]');
  ok(sb().notes().length===5,'5 examples loaded');
  ok(d.querySelectorAll('#list .card').length===5,'5 cards rendered');
  ok(!d.querySelector('#sortbar').hidden&&d.querySelector('#sortn').textContent==='1','sort bar shows inbox 1');
  // capture
  d.querySelector('#cap').value='Buy ink #errands\nsecond line [[Capture rules]]';
  click('[data-act=capture]');
  ok(sb().notes().length===6&&sb().notes()[0].title==='Buy ink #errands','capture creates note');
  ok(sb().notes()[0].tags.includes('errands'),'capture extracts tag');
  // open note, checklist toggle
  const proj=sb().notes().find(n=>n.title.startsWith('Example project'));
  click('[data-act=open][data-id="'+proj.id+'"]');
  ok(!d.querySelector('#noteView').hidden,'note view opens');
  const cbs=d.querySelectorAll('.cb'); ok(cbs.length===3,'3 checklist rows');
  click(cbs[1]);
  ok(/\[x\] Write/.test(proj.body),'checklist toggles in body');
  ok(cbs[1].closest('.ln').classList.contains('done'),'row marked done in DOM');
  // pin
  click('#pinbtn'); ok(proj.pinned===true,'pin sets pinned');
  // edit + link picker
  click('[data-act=toggle-edit]');
  ok(!!d.querySelector('#nbody'),'edit mode shows textarea');
  click('[data-act=pick]'); ok(!d.querySelector('#picker').hidden,'picker opens');
  const first=d.querySelector('#pl [data-act=pick-do]'); click(first);
  ok(proj.body.includes('[['),'link inserted into body');
  const ta=d.querySelector('#nbody'); ta.value=proj.body+'\n#newtag'; ta.dispatchEvent(new w.Event('input',{bubbles:true}));
  ok(proj.tags.includes('newtag'),'typing updates tags');
  // ink
  click('[data-act=ink-open]');
  ok(!d.querySelector('#ink').hidden,'ink opens');
  const cv=d.querySelector('#inkcv'); cv.getBoundingClientRect=()=>({left:0,top:0,width:350,height:490});
  sb().ink.scale=0.35;
  ptr('pointerdown',10,10); ptr('pointermove',40,40); ptr('pointermove',80,60); ptr('pointerup',80,60);
  ok(sb().ink.strokes.length===1&&sb().ink.strokes[0].p.length>=9,'pen stroke recorded');
  ok(sb().ink.penOnly===true,'palm rejection auto-enabled on pen');
  ptr('pointerdown',100,100,{pointerType:'touch',pointerId:2});ptr('pointermove',120,120,{pointerType:'touch',pointerId:2});ptr('pointerup',120,120,{pointerType:'touch',pointerId:2});
  ok(sb().ink.strokes.length===1,'touch ignored while pen-only');
  click('[data-act=ink-tool][data-v=eraser]');
  ptr('pointerdown',30,30); ptr('pointerup',30,30);
  ok(sb().ink.strokes.length===0,'eraser removes stroke');
  click('[data-act=ink-undo]'); ok(sb().ink.strokes.length===1,'undo restores stroke');
  click('[data-act=ink-tool][data-v=pen]');
  click('[data-act=ink-done]');
  ok(proj.ink&&JSON.parse(proj.ink).s.length===1,'ink saved to note');
  ok(!!d.querySelector('canvas[data-ink]'),'ink preview rendered in note');
  click('[data-act=back]');
  ok(d.querySelector('#list canvas.thumb'),'thumb in list');
  // triage
  click('[data-act=triage]');
  ok(!d.querySelector('#triage').hidden&&!!d.querySelector('#trcard'),'triage opens with card');
  const inboxBefore=sb().notes().filter(n=>n.bucket==='inbox').length;
  click('[data-act=tr-pick][data-v=areas]');
  await new Promise(r=>setTimeout(r,400));
  ok(sb().notes().filter(n=>n.bucket==='inbox').length===inboxBefore-1,'triage files a note');
  click('[data-act=toast-act]');
  ok(sb().notes().filter(n=>n.bucket==='inbox').length===inboxBefore,'undo returns note to inbox');
  while(d.querySelector('#trcard')){click('[data-act=tr-pick][data-v=archive]');await new Promise(r=>setTimeout(r,350));}
  ok(!!d.querySelector('.hanko'),'hanko shown when inbox sorted');
  click('[data-act=tr-close]');
  ok(d.querySelector('#triage').hidden,'triage closes');
  // daily
  click('[data-act=daily]'); ok(/^Daily \d{4}-\d{2}-\d{2}$/.test(sb().notes().find(n=>n.id===sb().view.id).title),'daily note created');
  click('[data-act=back]');
  // delete + undo
  const tgt=sb().notes()[0]; click('[data-act=open][data-id="'+tgt.id+'"]');
  click('[data-act=del]'); click('[data-act=del]');
  ok(!sb().notes().includes(tgt),'note deleted');
  click('[data-act=toast-act]'); ok(sb().notes().some(n=>n.id===tgt.id),'delete undone');
  // search + export/import
  const q=d.querySelector('#q'); q.value='capture'; q.dispatchEvent(new w.Event('input',{bubbles:true}));
  ok(d.querySelectorAll('#list .card').length>=1,'search finds notes');
  click('[data-act=exp-json]'); const js=d.querySelector('#io').value; ok(JSON.parse(js).length===sb().notes().length,'json export parses');
  console.log(errors.length?('\nERRORS:\n'+errors.join('\n')):'\nALL PASSED');
  process.exit(errors.length?1:0);
})().catch(e=>{console.log('THROWN',e.stack);process.exit(2);});
