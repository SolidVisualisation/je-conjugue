const FR=require('./engine.js');
const dump = process.argv[2]==='dump';
if(dump){
  for(const v of FR.VERBS){
    for(const t of FR.TENSE_KEYS){
      const rows=FR.refRows(v,t).map(r=>r.text).join(' | ');
      console.log(v.inf.padEnd(11), t.padEnd(4), rows);
    }
  }
} else {
  let n=0, bad=0, t0=Date.now();
  const styles=['choose','write','phrase','table','mix'];
  const groups=['ea','etre','avoir',1,2,3,'all'];
  const tenses=['pres','pc','imp','fut','fp','mix'];
  const samples={};
  for(let i=0;i<60000;i++){
    const opts={style:styles[i%5],group:groups[i%7],tense:tenses[i%6]};
    let q;
    try{ q=FR.buildQuestion(opts);}catch(e){console.log('ERR',opts,e.stack);bad++;continue;}
    n++;
    const err=(m)=>{bad++; if(bad<25) console.log('BAD',m,JSON.stringify(q));};
    if(q.mode==='mc'){
      const texts=q.options.map(o=>o.text);
      if(new Set(texts).size!==texts.length) err('dup options');
      const ok=q.options.filter(o=>o.ok);
      if(ok.length!==1) err('ok count');
      if(q.variant!=='sentpick' && ok[0].text!==q.answer) err('answer mismatch');
      if(q.variant==='sentpick' && ok[0].text!==q.full) err('sentpick mismatch');
      if(q.options.length<3) err('few options');
    }
    if(q.mode==='type'){
      const r=FR.checkTyped(q.answer,q.answer,q.p); if(!r.ok) err('self check');
      const r2=FR.checkTyped(q.answer,FR.withPron(q.p,q.answer,q.subj.pron),q.p); if(!r2.ok) err('pron check '+FR.withPron(q.p,q.answer,q.subj.pron));
    }
    if(q.mode==='table'){ if(!q.rows.length) err('rows'); q.rows.forEach(r=>{ if(!FR.checkTyped(r.answer,r.answer).ok) err('row self');});}
    if(q.full && /undefined|NaN|\s\s|\s\./.test(q.full)) err('format');
    const k=q.style+'/'+q.variant+'/'+q.t;
    (samples[k]=samples[k]||[]).push(q);
  }
  console.log('built',n,'bad',bad,'ms',Date.now()-t0);
  console.log('variants ~',FR.countVariants());
  if(process.argv[2]==='samples'){
    for(const k of Object.keys(samples).sort()){
      const q=samples[k][5];
      console.log('\n##',k,'|',q.v,q.p);
      console.log(q.instr,'|',q.before,'___',q.after,'| hint',q.hint);
      if(q.options) console.log('  options:',q.options.map(o=>(o.ok?'*':'')+o.text+(o.why?' ['+o.why+']':'')).join(' / '));
      console.log('  answer:',q.answer||'(table)','| full:',q.full);
    }
  }
}
