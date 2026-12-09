(function(){
var OLD=document.getElementById('punten-tool');
if(OLD){OLD.remove();return;}
var frame=document.getElementById('skore_gb_frame');
function gdoc(){
  try{
    if(frame&&frame.contentDocument&&frame.contentDocument.querySelector('.pupil_space'))return frame.contentDocument;
  }catch(e){}
  if(document.querySelector('.pupil_space'))return document;
  return null;
}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
function norm(s){
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean).sort();
}
function getPupils(d){
  var out=[],seen={};
  d.querySelectorAll('.pupil_space .cell[row^="pupil_"]').forEach(function(c){
    var r=c.getAttribute('row');
    if(seen[r])return;
    seen[r]=1;
    var sp=c.querySelector('span[alternate]')||c.querySelector('span');
    var t=(sp?sp.textContent:c.textContent).replace(/^\s*\d+\.\s*/,'').trim();
    out.push({row:r,label:t,tokens:norm(t)});
  });
  return out;
}
function getCols(d){
  var res=[],seen={};
  d.querySelectorAll('.maxtable_container .cell[col]').forEach(function(c){
    var id=c.getAttribute('col');
    if(!id||id==='0'||seen[id])return;
    seen[id]=1;
    var l=c.querySelector('.gradebook_colid');
    var m=c.querySelector('.gradebook_max input');
    var mx=m?parseFloat(String(m.value).replace(',','.')):NaN;
    res.push({id:id,max:mx,label:'Kolom '+(l?l.textContent.trim():'?')+(m&&m.value?' (max '+m.value+')':'')});
  });
  return res;
}
function match(pupils,name){
  var t=norm(name);
  if(!t.length)return {status:'leeg'};
  var key=t.join(' ');
  var ex=pupils.filter(function(p){return p.tokens.join(' ')===key;});
  if(ex.length===1)return {status:'ok',p:ex[0]};
  if(ex.length>1)return {status:'dubbel',list:ex};
  var sub=pupils.filter(function(p){
    var a=p.tokens,b=t;
    var small=a.length<=b.length?a:b,big=a.length<=b.length?b:a;
    return small.length>=2&&small.every(function(x){return big.indexOf(x)>=0;});
  });
  if(sub.length===1)return {status:'ok',p:sub[0],fuzzy:true};
  if(sub.length>1)return {status:'dubbel',list:sub};
  return {status:'niet'};
}
function parse(text){
  var rows=[];
  text.split(/\r?\n/).forEach(function(line,i){
    if(!line.trim())return;
    var parts=line.split('\t');
    if(parts.length<2)parts=line.split(';');
    if(parts.length<2){
      var m=line.trim().match(/^(.*\S)\s+(\S+)$/);
      parts=m?[m[1],m[2]]:[line,''];
    }
    var name=parts[0].replace(/^"|"$/g,'').trim();
    var score=(parts[1]||'').replace(/^"|"$/g,'').trim();
    if(rows.length===0&&/^(naam|leerling|student|name)\b/i.test(name)&&!/^-?\d+([.,]\d+)?$/.test(score))return;
    rows.push({name:name,score:score});
  });
  return rows;
}
function isNum(s){return /^-?\d+([.,]\d+)?$/.test(s);}
function toNum(s){return parseFloat(String(s).replace(',','.'));}
function getCell(d,col,row){
  return d.querySelector('.divtable .cell[col="'+col+'"][row="'+row+'"]');
}
function readCell(cell){
  if(!cell)return null;
  var g=cell.querySelector('.gbc');
  if(!g)return '';
  var raw=g.getAttribute('raw');
  return (raw!==null&&raw!==undefined)?raw:g.textContent.trim();
}
function same(a,b){
  if(a===null||b===null)return false;
  a=String(a).trim();b=String(b).trim();
  if(isNum(a)&&isNum(b))return toNum(a)===toNum(b);
  return a.toLowerCase()===b.toLowerCase();
}
function kev(win,el,type,k,code){
  var e=new win.KeyboardEvent(type,{key:k,code:k==='Enter'?'Enter':'',bubbles:true,cancelable:true});
  ['keyCode','which','charCode'].forEach(function(p){
    try{Object.defineProperty(e,p,{get:function(){return code;}});}catch(x){}
  });
  el.dispatchEvent(e);
}
function findEditor(d,cell){
  var i=cell?cell.querySelector('input[type=text]:not([readonly]),input:not([type]):not([readonly]),textarea:not([readonly])'):null;
  if(i)return i;
  var a=d.activeElement;
  if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&!a.readOnly&&!a.closest('.maxtable_container'))return a;
  var all=d.querySelectorAll('.gb_grids input[type=text]:not([readonly]),.gb_grids textarea:not([readonly])');
  for(var k=0;k<all.length;k++){if(!all[k].closest('.maxtable_container'))return all[k];}
  return null;
}
async function enter(d,col,row,val){
  var win=d.defaultView;
  var cell=getCell(d,col,row);
  if(!cell)return {ok:false,why:'cel niet gevonden'};
  function mouse(el,types){
    var r=el.getBoundingClientRect();
    types.forEach(function(t){
      el.dispatchEvent(new win.MouseEvent(t,{bubbles:true,cancelable:true,view:win,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,detail:(t==='dblclick'?2:1)}));
    });
  }
  mouse(cell.querySelector('.gbc')||cell,['mousedown','mouseup','click']);
  await sleep(150);
  var ed=findEditor(d,getCell(d,col,row));
  if(!ed){
    mouse(getCell(d,col,row).querySelector('.gbc')||getCell(d,col,row),['dblclick']);
    await sleep(200);
    ed=findEditor(d,getCell(d,col,row));
  }
  var target;
  if(ed){
    target=ed;
    ed.focus();
    var proto=ed.tagName==='TEXTAREA'?win.HTMLTextAreaElement.prototype:win.HTMLInputElement.prototype;
    var setter=Object.getOwnPropertyDescriptor(proto,'value').set;
    setter.call(ed,'');
    setter.call(ed,val);
    ed.dispatchEvent(new win.Event('input',{bubbles:true}));
    var last=val.charAt(val.length-1);
    kev(win,ed,'keyup',last,last.charCodeAt(0));
  }else{
    target=(d.activeElement&&d.activeElement!==d.body)?d.activeElement:(getCell(d,col,row)||d.body);
    for(var i=0;i<val.length;i++){
      var ch=val.charAt(i),cc=ch.charCodeAt(0);
      kev(win,target,'keydown',ch,cc);
      kev(win,target,'keypress',ch,cc);
      kev(win,target,'keyup',ch,cc);
    }
  }
  await sleep(60);
  kev(win,target,'keydown','Enter',13);
  kev(win,target,'keypress','Enter',13);
  kev(win,target,'keyup','Enter',13);
  await sleep(300);
  var after=readCell(getCell(d,col,row));
  return {ok:same(after,val),after:after,usedEditor:!!ed};
}

var css='position:fixed;top:10px;right:10px;width:430px;max-height:92vh;overflow:auto;z-index:2147483647;background:#fff;color:#222;border:2px solid #1a73e8;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.35);font:13px/1.4 Arial,sans-serif;padding:12px';
var box=document.createElement('div');
box.id='punten-tool';
box.style.cssText=css;
document.body.appendChild(box);
function el(tag,txt,style){var e=document.createElement(tag);if(txt)e.textContent=txt;if(style)e.style.cssText=style;return e;}
var head=el('div','Punten invoeren','font-weight:bold;font-size:15px;margin-bottom:6px');
var closeB=el('button','\u2715','float:right;cursor:pointer;border:0;background:none;font-size:16px');
closeB.onclick=function(){box.remove();};
head.insertBefore(closeB,head.firstChild);
box.appendChild(head);
var info=el('div','','margin-bottom:6px');
box.appendChild(info);
var sel=el('select','','width:100%;margin-bottom:6px;padding:3px');
box.appendChild(sel);
var ta=el('textarea','','width:100%;height:130px;box-sizing:border-box;font:12px monospace');
ta.placeholder='Plak hier je Excel-tabel: naam [tab] punten';
box.appendChild(ta);
var bar=el('div','','margin:6px 0');
var b1=el('button','1. Controleer (nog niets invullen)','padding:5px 8px;margin-right:6px;cursor:pointer');
var b2=el('button','2. Voer punten in','padding:5px 8px;cursor:pointer;background:#1a73e8;color:#fff;border:0;border-radius:3px');
bar.appendChild(b1);bar.appendChild(b2);box.appendChild(bar);
var out=el('div','','white-space:pre-wrap;font:12px monospace;border-top:1px solid #ccc;padding-top:6px');
box.appendChild(out);

function refresh(){
  var d=gdoc();
  sel.innerHTML='';
  if(!d){
    info.textContent='Geen puntenboek gevonden. Open eerst een puntenboek (klas + vak) en klik dan opnieuw op de bladwijzer.';
    return null;
  }
  var cols=getCols(d),pups=getPupils(d);
  info.textContent='Puntenboek gevonden: '+pups.length+' leerlingen, '+cols.length+' evaluatiekolom(men). Kies de kolom:';
  cols.forEach(function(c){var o=document.createElement('option');o.value=c.id;o.textContent=c.label;sel.appendChild(o);});
  return {d:d,cols:cols,pups:pups};
}
refresh();

function plan(){
  var ctx=refresh();
  if(!ctx)return null;
  var col=ctx.cols.filter(function(c){return c.id===sel.value;})[0]||ctx.cols[0];
  if(!col){out.textContent='Geen evaluatiekolom gevonden.';return null;}
  var rows=parse(ta.value);
  if(!rows.length){out.textContent='Plak eerst je tabel in het tekstvak.';return null;}
  var P={ctx:ctx,col:col,todo:[],notFound:[],ambiguous:[],noScore:[],tooHigh:[],fuzzy:[],used:{},dupInList:[]};
  rows.forEach(function(r){
    if(!r.score){P.noScore.push(r.name);return;}
    if(!isNum(r.score)&&r.score.length>4){P.noScore.push(r.name+' (ongeldig punt: '+r.score+')');return;}
    var m=match(ctx.pups,r.name);
    if(m.status==='niet'||m.status==='leeg'){P.notFound.push(r.name);return;}
    if(m.status==='dubbel'){P.ambiguous.push(r.name+' \u2192 '+m.list.map(function(p){return p.label;}).join(' / '));return;}
    if(P.used[m.p.row]){P.dupInList.push(r.name);return;}
    if(isNum(r.score)&&!isNaN(col.max)&&toNum(r.score)>col.max){P.tooHigh.push(r.name+' ('+r.score+' > max '+col.max+')');return;}
    P.used[m.p.row]=1;
    if(m.fuzzy)P.fuzzy.push(r.name+' \u2192 '+m.p.label);
    P.todo.push({name:r.name,p:m.p,val:isNum(r.score)?r.score.replace('.',','):r.score});
  });
  P.missing=ctx.pups.filter(function(p){return !P.used[p.row];}).map(function(p){return p.label;});
  return P;
}
function list(title,arr){return arr.length?('\n'+title+' ('+arr.length+'):\n  '+arr.join('\n  ')+'\n'):'';}
function report(P,res){
  var t='';
  if(res){
    t+='Ingevoerd en bevestigd: '+res.ok.length+' van '+P.todo.length+'\n';
    t+=list('NIET bevestigd (controleer manueel)',res.fail);
  }else{
    t+='Klaar om in te voeren: '+P.todo.length+' leerling(en)\n';
  }
  t+=list('NIET GEVONDEN in puntenboek',P.notFound);
  t+=list('Onduidelijk (meerdere treffers)',P.ambiguous);
  t+=list('Dubbel in je lijst (overgeslagen)',P.dupInList);
  t+=list('Zonder (geldig) punt',P.noScore);
  t+=list('Hoger dan maximum (overgeslagen)',P.tooHigh);
  t+=list('Bijna-match (controleer)',P.fuzzy);
  t+=list('Leerlingen in puntenboek die niet in je lijst staan',P.missing);
  out.textContent=t;
}
b1.onclick=function(){var P=plan();if(P)report(P,null);};
b2.onclick=async function(){
  var P=plan();
  if(!P)return;
  b1.disabled=b2.disabled=true;
  var res={ok:[],fail:[]};
  for(var i=0;i<P.todo.length;i++){
    var t=P.todo[i];
    out.textContent='Bezig: '+(i+1)+' / '+P.todo.length+' \u2013 '+t.name;
    var r;
    try{r=await enter(P.ctx.d,P.col.id,t.p.row,t.val);}catch(e){r={ok:false,why:String(e)};}
    if(r.ok)res.ok.push(t.name);
    else res.fail.push(t.name+' (wilde '+t.val+', cel toont '+(r.after===undefined?'?':'"'+r.after+'"')+(r.why?', '+r.why:'')+')');
    if(!r.ok&&i===0&&res.fail.length===1&&P.todo.length>1){
      out.textContent='De eerste invoer werd niet bevestigd, ik stop hier. Controleer de cel van '+t.name+' (cel toont "'+(r.after===undefined?'?':r.after)+'").';
      b1.disabled=b2.disabled=false;
      return;
    }
  }
  b1.disabled=b2.disabled=false;
  report(P,res);
};
})();
