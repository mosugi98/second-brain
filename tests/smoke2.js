const {JSDOM}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.env.SB_HTML||require('path').join(__dirname,'..','index.html'),'utf8');
const errors=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',
  beforeParse(w){
    w.addEventListener('error',e=>errors.push('window error: '+(e.error&&e.error.stack||e.message)));
    const grad={addColorStop(){}};
    const ctx=new Proxy({}, {get:(t,k)=>k==='createRadialGradient'?()=>grad:(k in t?t[k]:(typeof k==='string'?function(){}:undefined)),set:(t,k,v)=>{t[k]=v;return true;}});
    w.HTMLCanvasElement.prototype.getContext=function(){return ctx;};
    w.HTMLCanvasElement.prototype.getBoundingClientRect=function(){return {left:0,top:0,width:600,height:500,right:600,bottom:500};};
    w.Element.prototype.setPointerCapture=function(){};
    w.scrollTo=function(){};
  }});
const w=dom.window, d=w.document;
function click(sel){const el=typeof sel==='string'?d.querySelector(sel):sel;if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));}
function ptr(cv,type,x,y,extra){const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y});const props=Object.assign({pointerId:1,isPrimary:true,pointerType:'pen',pressure:.5,buttons:1},extra||{});for(const k in props)Object.defineProperty(e,k,{value:props[k]});cv.dispatchEvent(e);}
const sb=()=>w.__sb;
function ok(c,m){if(!c){errors.push('FAIL '+m);console.log('FAIL '+m);}else console.log('ok  '+m);}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function screen(g,n){const k=g.cam.k;return {x:(n.x-g.cam.x)*k+g.w/2,y:(n.y-g.cam.y)*k+g.h/2};}

(async()=>{
  click('[data-act=examples]');
  ok(!d.querySelector('#modebar').hidden,'mode bar visible');
  click('[data-act=mode][data-v=brain]');
  const b=sb().brain; ok(b.open&&!!b.g,'brain opens with graph');
  ok(d.querySelector('#listView').hidden&&!d.querySelector('#brainView').hidden,'list hidden, brain shown');
  const g=b.g;
  const noteNodes=g.nodes.filter(n=>n.kind==='note'), tagNodes=g.nodes.filter(n=>n.kind==='tag');
  ok(noteNodes.length===5,'5 note nodes');
  ok(g.links.length===6,'6 link edges (got '+g.links.length+')');
  ok(tagNodes.length>=2,'tag hubs present ('+tagNodes.length+')');
  ok(/5<\/b> notes/.test(d.querySelector('#bstat').innerHTML),'stats show note count');
  // simulate frames
  for(let i=0;i<120;i++){g.step(0.016,performance.now()+i*16);g.draw(performance.now()+i*16);}
  ok(g.nodes.every(n=>isFinite(n.x)&&isFinite(n.y)),'positions stay finite after 120 frames');
  ok(g.pulses.length>0||g.links.length>0,'signals can fire');
  // fit then tap a node
  g.fit(true);
  const cv=d.querySelector('#brainCv');
  const target=noteNodes[0]; const sp=screen(g,target);
  ptr(cv,'pointerdown',sp.x,sp.y,{pointerId:3}); ptr(cv,'pointerup',sp.x,sp.y,{pointerId:3});
  ok(b.sel===target.id,'tap selects node');
  ok(!d.querySelector('#bsheet').hidden&&/Open/.test(d.querySelector('#bsheet').innerHTML),'detail sheet shows with Open');
  // drag node
  const x0=target.x; const sp2=screen(g,target);
  ptr(cv,'pointerdown',sp2.x,sp2.y,{pointerId:4}); ptr(cv,'pointermove',sp2.x+60,sp2.y+20,{pointerId:4}); ptr(cv,'pointerup',sp2.x+60,sp2.y+20,{pointerId:4});
  ok(Math.abs(target.x-x0)>10,'drag moves the node');
  // pan on empty
  const cx0=g.cam.x; ptr(cv,'pointerdown',5,5,{pointerId:5}); ptr(cv,'pointermove',65,5,{pointerId:5}); ptr(cv,'pointerup',65,5,{pointerId:5});
  ok(Math.abs(g.cam.x-cx0)>5,'pan moves camera');
  // wheel zoom
  const k0=g.cam.k; const we=new w.MouseEvent('wheel',{bubbles:true,cancelable:true,clientX:300,clientY:250}); Object.defineProperty(we,'deltaY',{value:-200}); cv.dispatchEvent(we);
  ok(g.cam.k>k0,'wheel zooms in');
  // search lights up
  const bq=d.querySelector('#bq'); bq.value='capture'; bq.dispatchEvent(new w.Event('input',{bubbles:true}));
  ok(g.nodes.filter(n=>n.match&&n.kind==='note').length>=1&&g.nodes.filter(n=>!n.match).length>=1,'search highlights matches and dims others');
  bq.value=''; bq.dispatchEvent(new w.Event('input',{bubbles:true}));
  // filter folder
  click('[data-act=b-filter][data-v=resources]');
  ok(g.nodes.filter(n=>n.kind==='note').length===2,'folder filter hides Resources (got '+g.nodes.filter(n=>n.kind==='note').length+')');
  click('[data-act=b-filter][data-v=resources]');
  // toggles
  click('[data-act=b-tags]'); ok(g.nodes.filter(n=>n.kind==='tag').length===0,'tags toggle off removes hubs'); click('[data-act=b-tags]');
  // connect mode: create link by dragging
  const notes=sb().notes();
  const A=notes.find(n=>n.title==='Idea: weekly review'), B=notes.find(n=>n.title==='Example project: finish a draft');
  ok(!A.body.includes('[[Example project'),'A not linked to B yet');
  click('[data-act=b-connect]'); ok(g.connect===true&&!d.querySelector('#bhintwrap').hidden,'connect mode on with hint');
  g.fit(true);
  const na=g.byId[A.id], nb=g.byId[B.id]; const pa=screen(g,na), pb=screen(g,nb);
  ptr(cv,'pointerdown',pa.x,pa.y,{pointerId:6}); ptr(cv,'pointermove',(pa.x+pb.x)/2,(pa.y+pb.y)/2,{pointerId:6}); ptr(cv,'pointermove',pb.x,pb.y,{pointerId:6}); ptr(cv,'pointerup',pb.x,pb.y,{pointerId:6});
  ok(A.body.includes('[[Example project: finish a draft]]'),'dragging between notes writes a [[link]]');
  ok(g.links.length===7,'new link edge appears (got '+g.links.length+')');
  ok(g.pulses.some(p=>p.t<=0||p.gen===2),'burst pulses fired on new link');
  click('[data-act=toast-act]'); ok(!A.body.includes('[[Example project'),'undo removes link'); ok(g.links.length===6,'edge removed after undo');
  // tap-tap connect
  const pa2=screen(g,g.byId[A.id]), pb2=screen(g,g.byId[B.id]);
  ptr(cv,'pointerdown',pa2.x,pa2.y,{pointerId:7}); ptr(cv,'pointerup',pa2.x,pa2.y,{pointerId:7});
  ptr(cv,'pointerdown',pb2.x,pb2.y,{pointerId:8}); ptr(cv,'pointerup',pb2.x,pb2.y,{pointerId:8});
  ok(A.body.includes('[[Example project: finish a draft]]'),'tap then tap links two notes');
  click('[data-act=b-connect]'); ok(g.connect===false,'connect mode toggles off');
  // open note from brain, mini map, back returns to brain
  g.select(B.id); click('[data-act=b-open]');
  ok(sb().view.id===B.id&&d.querySelector('#brainView').hidden,'Open from sheet shows note view');
  ok(!!sb().mini.g&&sb().mini.g.nodes.length>=2,'mini connection map built ('+(sb().mini.g&&sb().mini.g.nodes.length)+' nodes)');
  ok(/Back to brain/.test(d.querySelector('[data-act=back]').textContent),'back button says brain');
  const mg=sb().mini.g;
  for(let i=0;i<30;i++){mg.step(0.016,performance.now()+i*16);mg.draw(performance.now()+i*16);}
  ok(mg.nodes.some(n=>n.pin),'mini center node pinned');
  // mini: tap a linked neighbour opens it
  const neigh=mg.nodes.find(n=>!n.pin&&n.kind==='note'&&!n.sugg);
  if(neigh){ const mcv=d.querySelector('#miniCv'); mg.cam.k=1;mg.cam.x=0;mg.cam.y=0; const ps=screen(mg,neigh); ptr(mcv,'pointerdown',ps.x,ps.y,{pointerId:9});ptr(mcv,'pointerup',ps.x,ps.y,{pointerId:9}); ok(sb().view.id!==B.id,'tapping neighbour in mini opens that note'); }
  click('[data-act=back]');
  ok(sb().view.id===null&&!d.querySelector('#brainView').hidden,'back returns to brain');
  // open in brain from a note
  click('[data-act=mode][data-v=notes]'); ok(!d.querySelector('#listView').hidden&&d.querySelector('#brainView').hidden,'switch back to notes');
  click('[data-act=open][data-id="'+B.id+'"]'); click('[data-act=mini-brain]');
  ok(sb().brain.open&&sb().brain.sel===B.id,'Open in brain selects the note');
  // mini suggestion link
  click('[data-act=mode][data-v=notes]');
  const C=sb().notes().find(n=>n.title==='Capture rules'); click('[data-act=open][data-id="'+C.id+'"]');
  const m2=sb().mini.g; const sug=m2&&m2.nodes.find(n=>n.sugg);
  console.log('suggestion nodes in mini for Capture rules:',m2.nodes.filter(n=>n.sugg).length);
  if(sug){ const before=C.body; m2.cam.k=1;m2.cam.x=0;m2.cam.y=0; const ps=screen(m2,sug); const mcv=d.querySelector('#miniCv'); ptr(mcv,'pointerdown',ps.x,ps.y,{pointerId:10});ptr(mcv,'pointerup',ps.x,ps.y,{pointerId:10}); ok(C.body!==before&&C.body.includes('[['+sug.label+']]'),'tapping an idea node in mini links it'); }
  // reduced motion path + empty state
  click('[data-act=back]');
  console.log(errors.length?('\nERRORS:\n'+errors.join('\n')):'\nALL PASSED');
  process.exit(errors.length?1:0);
})().catch(e=>{console.log('THROWN',e.stack);process.exit(2);});
