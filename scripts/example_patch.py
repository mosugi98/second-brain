import re, sys
P='index.html'  # run from the repo root
s=open(P).read()
def rep(old,new,count=1):
    global s
    if s.count(old)!=count:
        print('PATTERN COUNT',s.count(old),'for:',old[:100]); sys.exit(1)
    s=s.replace(old,new)
def rx(pat,new,flags=re.S):
    global s
    m=list(re.finditer(pat,s,flags))
    if len(m)!=1:
        print('REGEX COUNT',len(m),'for:',pat[:100]); sys.exit(1)
    s=s[:m[0].start()]+new+s[m[0].end():]

# ---------- CSS: top bar ----------
rx(r"\.top\{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px\}\n\.brand.*?\.top \.sub\{[^\n]*\}\n",
""".top{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;margin:0;background:color-mix(in srgb,var(--paper) 94%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.vsw{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 10px 0 4px;border:0;background:transparent;border-radius:12px;font:700 20px/1 var(--display);cursor:pointer;color:var(--ink)}
.vsw .mark{width:30px;height:30px}
.vsw .ic{width:16px;height:16px;color:var(--ink2);transition:transform .2s}
.vsw[aria-expanded=true] .ic{transform:rotate(180deg)}
.vsw.bad::after{content:'';width:8px;height:8px;border-radius:50%;background:var(--danger)}
.top .tools{display:flex;gap:4px}
.top .iconbtn{position:relative;border-color:transparent;background:transparent}
.top .iconbtn.has::after{content:'';position:absolute;top:8px;right:8px;width:8px;height:8px;border-radius:50%;background:var(--accent)}
.iconbtn.add{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.top .iconbtn.add{background:var(--accent);border-color:var(--accent)}
.iconbtn.add .ic{transition:transform .2s}
.top .iconbtn.add[aria-pressed=true]{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.iconbtn.add[aria-pressed=true] .ic{transform:rotate(45deg)}
.vmenu{position:absolute;left:0;top:calc(100% - 2px);min-width:260px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:6px;box-shadow:0 14px 36px rgba(15,37,64,.16);animation:sheetin .2s}
.vfoot{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 10px 4px;border-top:1px solid var(--line);margin-top:4px;font-size:13px;color:var(--ink2)}
.panels .panel{margin-bottom:10px}
.panels .panel.enter{animation:sheetin .22s cubic-bezier(.2,1.2,.4,1)}
.active{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}
.chip.x{display:inline-flex;align-items:center;gap:6px;background:var(--ink);color:var(--paper);border-color:var(--ink)}
.in-note .wrap{padding-top:16px}
""")
rep(".wrap{max-width:760px;margin:0 auto;padding:16px 16px 96px}",".wrap{max-width:760px;margin:0 auto;padding:0 16px 96px}")

# ---------- header + modebar -> slim bar, menu, panels ----------
hdr=re.search(r'<header class="top">.*?</header>\n',s,re.S); assert hdr
mbstyle=re.search(r'<style>\n\.modebar\{.*?</style>\n<div class="modebar".*?\n</div>\n',s,re.S); assert mbstyle
# pull out the capture / search / filter blocks from the list view
capm=re.search(r'<div class="cap">.*?\n</div>\n',s,re.S); assert capm
capblock=capm.group(0)
findm=re.search(r'<div class="find">.*?\n</div>\n<nav class="tabs"[^\n]*</nav>\n<div class="chips" id="tagrow"[^\n]*</div>\n',s,re.S); assert findm
fm=re.search(r'(<div class="find">.*?\n</div>\n)(<nav class="tabs"[^\n]*</nav>\n<div class="chips" id="tagrow"[^\n]*</div>\n)',findm.group(0),re.S)
searchblock,filterblock=fm.group(1),fm.group(2)
# remove from list view first (later in file), then replace the header region
s=s.replace(findm.group(0),'')
s=s.replace(capblock,'')
hdr=re.search(r'<header class="top">.*?</header>\n',s,re.S)
mbstyle=re.search(r'<style>\n\.modebar\{.*?</style>\n<div class="modebar".*?\n</div>\n',s,re.S)
new_top='''<style>
.modebar{display:flex;flex-direction:column;gap:2px}
.modebar button{display:flex;gap:12px;align-items:center;width:100%;min-height:52px;padding:6px 12px;border:0;border-radius:10px;background:transparent;font:700 16px var(--body);color:var(--ink);cursor:pointer;text-align:left;transition:background .15s,transform .12s}
.modebar button:active{transform:scale(.97)}
.modebar button small{display:block;font:400 13px var(--body);color:var(--ink2)}
.modebar button[aria-pressed=true]{background:var(--paper-2)}
.sronly{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.wrap.wide{max-width:none;padding-left:0;padding-right:0;padding-bottom:0}
.wide .top,.wide .panels{padding-left:16px;padding-right:16px}
</style>
<header class="top" id="topbar">
  <h1 class="sronly">Second brain</h1>
  <button class="vsw" id="vsw" data-act="vmenu" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="vmenu">
    <svg class="mark" viewBox="0 0 44 44" aria-hidden="true">
      <rect x="2" y="3" width="30" height="9" rx="4.5" fill="var(--b-inbox)"/>
      <rect x="6" y="9" width="30" height="9" rx="4.5" fill="var(--b-projects)"/>
      <rect x="10" y="15" width="30" height="9" rx="4.5" fill="var(--b-areas)"/>
      <rect x="6" y="21" width="30" height="9" rx="4.5" fill="var(--b-resources)"/>
      <rect x="2" y="27" width="30" height="9" rx="4.5" fill="var(--b-archive)"/>
    </svg>
    <span id="vlabel">Notes</span><i data-ic="chev"></i>
  </button>
  <div class="tools">
    <button class="iconbtn" id="bSearch" data-act="panel" data-v="search" type="button" aria-label="Search" aria-pressed="false"><i data-ic="search"></i></button>
    <button class="iconbtn" id="bFilter" data-act="panel" data-v="filter" type="button" aria-label="Filter by folder or tag" aria-pressed="false"><i data-ic="filter"></i></button>
    <button class="iconbtn add" id="bAdd" data-act="panel" data-v="cap" type="button" aria-label="New note" aria-pressed="false"><i data-ic="plus"></i></button>
  </div>
  <div class="vmenu" id="vmenu" hidden>
    <div class="modebar" id="modebar" role="group" aria-label="View">
      <button type="button" data-act="mode" data-v="notes" aria-pressed="true"><i data-ic="list"></i><span>Notes<small>Capture, sort and search</small></span></button>
      <button type="button" data-act="mode" data-v="brain" aria-pressed="false"><i data-ic="net"></i><span>Brain<small>See how ideas connect</small></span></button>
      <button type="button" data-act="mode" data-v="ask" aria-pressed="false"><i data-ic="spark"></i><span>Ask<small>Questions answered from your notes</small></span></button>
    </div>
    <div class="vfoot"><span id="count">0 notes</span><span class="pill" id="sync" role="status">On this device</span></div>
  </div>
</header>
<div class="panels" id="panels">
<div class="panel" id="p-search" hidden>
'''+searchblock+'''</div>
<div class="panel" id="p-filter" hidden>
'''+filterblock+'''</div>
<div class="panel" id="p-cap" hidden>
'''+capblock+'''</div>
</div>
'''
s=s[:hdr.start()]+new_top+s[hdr.end():]
# old modebar style/div removed (now inside new_top)
mb=re.search(r'<style>\n\.modebar\{display:flex;gap:6px.*?</style>\n<div class="modebar" id="modebar" role="group" aria-label="View">.*?\n</div>\n',s,re.S); assert mb
s=s[:mb.start()]+s[mb.end():]
rep('<section id="listView">\n','<section id="listView">\n<div class="active" id="active" hidden></div>\n')

# ---------- compact inbox sorter, collapsible revisit ----------
rep(".sortbar{width:100%;margin-bottom:12px;justify-content:space-between;background:var(--card);border-color:var(--b-inbox);border-width:2px;padding:10px 16px;font-size:16px}",
    ".sortbar{margin:0 0 10px;background:var(--card);border-color:var(--b-inbox);padding:4px 14px 4px 10px;font-size:15px;gap:12px}")
rep(".sortbar .n{display:inline-grid;place-items:center;min-width:30px;height:30px;",".sortbar .n{display:inline-grid;place-items:center;min-width:26px;height:26px;")
rep(".revisit{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 14px 6px;margin-bottom:14px}",
    ".revisit{margin-bottom:10px}\n.revisit summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:10px;color:var(--ink2);font-weight:700;font-size:14px;list-style:none}\n.revisit summary::-webkit-details-marker{display:none}\n.revisit summary::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--b-inbox)}\n.revisit details[open]{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:0 14px 6px}")
rep("""el.innerHTML='<h2>Revisit</h2><p class="s">Your three least recently touched notes. Open one, or mark it reviewed.</p>'+pool.map(""",
    """el.innerHTML='<details'+(view.rvOpen?' open':'')+'><summary>Revisit '+pool.length+' quiet notes</summary>'+pool.map(""")
rep("}).join('');\n}\nfunction snippet(n){","}).join('')+'</details>';\n}\nfunction snippet(n){")

# ---------- brain: full bleed, tools hidden until tapped ----------
rep(".brain{position:relative;height:calc(100vh - 190px);height:calc(100dvh - 190px);min-height:440px;border:1px solid var(--line);border-radius:18px;overflow:hidden;background:var(--paper-2)}",
    ".brain{position:relative;height:calc(100vh - 60px);height:calc(100dvh - 60px);min-height:420px;border:0;border-radius:0;overflow:hidden;background:var(--paper-2)}")
rep(".bt-top{position:absolute;left:10px;right:10px;top:10px;display:flex;flex-direction:column;gap:8px;pointer-events:none}\n.bt-top>*{pointer-events:auto}\n",
    ".bt-open{position:absolute;right:10px;top:10px;z-index:3;background:color-mix(in srgb,var(--card) 92%,transparent)}\n.bt-panel{position:absolute;left:10px;right:62px;top:10px;z-index:3;display:flex;flex-direction:column;gap:8px;background:color-mix(in srgb,var(--card) 95%,transparent);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border:1px solid var(--line);border-radius:14px;padding:10px;animation:sheetin .22s cubic-bezier(.2,1.2,.4,1)}\n")
rep(".bt-side{position:absolute;right:10px;top:118px;display:flex;flex-direction:column;gap:8px;align-items:flex-end}",
    ".bt-side{display:flex;flex-wrap:wrap;gap:6px}")
rep(".bt-side .iconbtn{background:color-mix(in srgb,var(--card) 92%,transparent)}",".bt-side .iconbtn{background:var(--card)}")
rep(".ask{display:flex;flex-direction:column;min-height:calc(100vh - 190px);min-height:calc(100dvh - 190px)}",
    ".ask{display:flex;flex-direction:column;min-height:calc(100vh - 76px);min-height:calc(100dvh - 76px)}")
bt=re.search(r'    <div class="bt-top">.*?    <div class="bt-note" id="bstat"',s,re.S); assert bt
s=s[:bt.start()]+'''    <button class="iconbtn bt-open" id="bToolBtn" data-act="b-tools" type="button" aria-label="Brain tools" aria-expanded="false" aria-pressed="false"><i data-ic="filter"></i></button>
    <div class="bt-panel" id="btools" hidden>
      <label for="bq" class="sronly">Light up matching notes</label>
      <input type="search" id="bq" placeholder="Light up notes that match" autocomplete="off">
      <div class="bfil" id="bfil" role="group" aria-label="Folders shown"></div>
      <div class="bt-side">
        <button class="iconbtn lbl" id="bConnect" data-act="b-connect" type="button" aria-pressed="false"><i data-ic="link"></i>Connect</button>
        <button class="iconbtn lbl" id="bSug" data-act="b-sug" type="button" aria-pressed="true"><i data-ic="spark"></i>Ideas</button>
        <button class="iconbtn lbl" id="bTags" data-act="b-tags" type="button" aria-pressed="true"><i data-ic="tag"></i>Tags</button>
        <button class="iconbtn lbl" data-act="b-fit" type="button"><i data-ic="target"></i>Fit</button>
      </div>
    </div>
    <div class="bt-note" id="bstat"'''+s[bt.end():]

# ---------- icons ----------
rep("""  tag:'<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>'\n};""",
"""  tag:'<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  filter:'<path d="M4 7h16M7 12h10M10 17h4"/>',
  chev:'<path d="M6 9l6 6 6-6"/>'
};""")

# ---------- JS ----------
rep("""function updateModebar(){
  var mb=$('#modebar'); mb.hidden=!!view.id;
  var bs=mb.querySelectorAll('[data-act=mode]'); for(var i=0;i<bs.length;i++)bs[i].setAttribute('aria-pressed',String(bs[i].getAttribute('data-v')===view.mode));
}""","""function updateModebar(){
  var inNote=!!view.id;
  $('#topbar').hidden=inNote; $('#panels').hidden=inNote; document.body.classList.toggle('in-note',inNote);
  var bs=$('#modebar').querySelectorAll('[data-act=mode]'); for(var i=0;i<bs.length;i++)bs[i].setAttribute('aria-pressed',String(bs[i].getAttribute('data-v')===view.mode));
  $('#vlabel').textContent={notes:'Notes',brain:'Brain',ask:'Ask'}[view.mode]||'Notes';
  var nm=view.mode==='notes'; $('#bSearch').hidden=!nm; $('#bFilter').hidden=!nm;
  if(!nm&&(view.panel==='search'||view.panel==='filter'))setPanel(null);
  closeVmenu();
}
function closeVmenu(){var m=$('#vmenu'); if(!m||m.hidden)return; m.hidden=true; $('#vsw').setAttribute('aria-expanded','false');}
function toggleVmenu(){var m=$('#vmenu'),open=m.hidden; m.hidden=!open; $('#vsw').setAttribute('aria-expanded',String(open)); if(open)setPanel(null);}
function setPanel(name){
  if(name&&name===view.panel)name=null;
  view.panel=name||null;
  var map={search:'#bSearch',filter:'#bFilter',cap:'#bAdd'};
  Object.keys(map).forEach(function(k){
    var on=k===view.panel; $('#p-'+k).hidden=!on; $(map[k]).setAttribute('aria-pressed',String(on));
  });
  if(view.panel){
    closeVmenu(); animate($('#p-'+view.panel),'enter');
    var f=view.panel==='search'?$('#q'):view.panel==='cap'?$('#cap'):null;
    if(f){try{f.focus({preventScroll:true});}catch(e){}}
  }
}
function renderActive(){
  var el=$('#active'), h='';
  function chip(t,k){return '<button class="chip x" data-act="unfilter" data-v="'+k+'" type="button">'+esc(t)+' <span aria-hidden="true">\\u00d7</span><span class="sronly"> clear</span></button>';}
  if(view.bucket!=='all')h+=chip(bucketOf(view.bucket).l,'bucket');
  if(view.tag)h+=chip('#'+view.tag,'tag');
  if(view.q)h+=chip('\\u201c'+view.q+'\\u201d','q');
  el.innerHTML=h; el.hidden=!h;
  $('#bFilter').classList.toggle('has',view.bucket!=='all'||!!view.tag);
  $('#bSearch').classList.toggle('has',!!view.q);
}
function setBrainTools(on){brain.tools=!!on; $('#btools').hidden=!on; var b=$('#bToolBtn'); b.setAttribute('aria-expanded',String(!!on)); b.setAttribute('aria-pressed',String(!!on));}""")
rep("function render(){renderHeader();renderTabs();","function render(){renderHeader();renderActive();renderTabs();")
rep("$('#q').addEventListener('input',function(e){view.q=e.target.value;renderRevisit();renderList();});",
    "$('#q').addEventListener('input',function(e){view.q=e.target.value;renderRevisit();renderList();renderActive();});\ndocument.addEventListener('toggle',function(e){var d=e.target; if(d&&d.closest&&d.closest('#revisit'))view.rvOpen=d.open;},true);")
rep("document.addEventListener('click',function(e){\n  var el=e.target.closest('[data-act]'); if(!el)return;",
    "document.addEventListener('click',function(e){\n  if(!e.target.closest('#vmenu,#vsw'))closeVmenu();\n  var el=e.target.closest('[data-act]'); if(!el)return;")
rep("    case 'capture':capture('inbox');break;\n    case 'capture-edit':capture('edit');break;\n    case 'sketch':capture('sketch');break;\n    case 'daily':openDaily();break;",
    """    case 'capture':var had=$('#cap').value.trim();capture('inbox');if(had)setPanel(null);break;
    case 'capture-edit':capture('edit');setPanel(null);break;
    case 'sketch':capture('sketch');setPanel(null);break;
    case 'daily':setPanel(null);openDaily();break;
    case 'vmenu':toggleVmenu();break;
    case 'panel':setPanel(v);break;
    case 'unfilter':if(v==='bucket')view.bucket='all';else if(v==='tag')view.tag=null;else{view.q='';$('#q').value='';$('#bq').value='';if(brain.g)brain.g.setQuery('');}render();break;
    case 'b-tools':setBrainTools(!brain.tools);break;""")
rep("    case 'bucket':view.bucket=v;view.tag=null;render();break;\n    case 'tag-filter':view.tag=view.tag===v?null:v;render();break;",
    "    case 'bucket':view.bucket=v;view.tag=null;render();setPanel(null);break;\n    case 'tag-filter':view.tag=view.tag===v?null:v;render();setPanel(null);break;")
rep("    case 'mode':if(view.mode!==v)showMode(v);break;","    case 'mode':closeVmenu();if(view.mode!==v)showMode(v);break;")
rep("    case 'b-connect':brain.connect=!brain.connect;brain.g.setConnect(brain.connect);updateBrainUI();break;",
    "    case 'b-connect':brain.connect=!brain.connect;brain.g.setConnect(brain.connect);updateBrainUI();if(brain.connect)setBrainTools(false);break;")
rep("{e.preventDefault();capture('inbox');}","{e.preventDefault();capture('inbox');if(!$('#cap').value.trim())setPanel(null);}")
rep("  if(e.key==='Escape'){\n    if(!$('#picker').hidden)closePicker(); else if(ink.open)closeInk(); else if(tr.open)closeTriage();",
    "  if(e.key==='Escape'){\n    if(!$('#picker').hidden)closePicker(); else if(ink.open)closeInk(); else if(tr.open)closeTriage(); else if(!$('#vmenu').hidden)closeVmenu(); else if(view.panel)setPanel(null); else if(brain.open&&brain.tools)setBrainTools(false);")
rep("  var el=$('#sync'); el.className='pill'+(s==='synced'?' ok':s==='error'?' bad':'');",
    "  var el=$('#sync'); el.className='pill'+(s==='synced'?' ok':s==='error'?' bad':''); $('#vsw').classList.toggle('bad',s==='error');")
rep("var brain={g:null,open:false,","var brain={g:null,open:false,tools:false,")
open(P,'w').write(s)
print('patched',len(s))
