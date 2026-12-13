// Runs in the university's timetable page only. No login form, cookie or token access.
(function(requested){
  if(location.origin!=='https://iedu.jlu.edu.cn'||!location.pathname.startsWith('/jwapp/sys/wdkb/'))return false;
  window.__jishiResult=null;
  async function query(key,params={},group='xskcb'){
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),12000);
    try{
      const r=await fetch('/jwapp/sys/wdkb/modules/'+group+'/'+key+'.do',{
        method:'POST',credentials:'same-origin',redirect:'error',signal:controller.signal,
        headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8','X-Requested-With':'XMLHttpRequest','Accept':'application/json'},
        body:new URLSearchParams(params).toString()
      });
      if(!r.ok)throw Error('HTTP '+r.status);
      const j=await r.json(), b=j.datas&&j.datas[key];
      if(!b||!Array.isArray(b.rows)||(j.code!=null&&!['0','200'].includes(String(j.code))))throw Error('格式异常');
      if(+b.totalSize>b.rows.length||((b.totalSize==null||+b.totalSize===-1)&&+b.pageSize>0&&+b.pageSize<=b.rows.length))throw Error('课表未完整返回');
      return b.rows;
    }catch(e){throw Error(key+' · '+(e.message==='课表未完整返回'?e.message:'读取失败，请检查校园网或重新登录'))}
    finally{clearTimeout(timer)}
  }
  const str=v=>String(v==null?'':v).trim().slice(0,160);
  const teacher=v=>str(v).split(/[,，]/).map(n=>n.split('/')[0].trim()).filter(Boolean).join('、');
  function slot(row,p=''){
    let d=+row[p+'SKXQ'],s=+row[p+'KSJC'],e=+row[p+'JSJC'],w=str(row[p+'SKZC']);
    if(![d,s,e].every(Number.isInteger)||d<1||d>7||s<1||s>e||e>30||!/^[01]{1,64}$/.test(w)||!w.includes('1'))return null;
    return {d,s,e,weeks:Array.from(w,(n,i)=>+n?i+1:0).filter(Boolean)}
  }
  async function load(){
    const term=requested||str((await query('dqxnxq',{},'jshkcb'))[0].DM);
    if(!/^\d{4}-\d{4}-[123]$/.test(term))throw Error('学期无法识别，请选择指定学期');
    const p={XNXQDM:term},cal={XN:term.slice(0,9),XQ:term.slice(-1)},notes=[];
    const rows=await query('cxxszhxqkb',p);
    if(!rows.length)throw Error('该学期没有已排课的课程，请检查学期选择');
    const [meta,changes,unscheduled]=await Promise.all([
      (async()=>{for(const [group,k] of [['xskcb','cxxljc'],['jshkcb','cxjcs']]){
        try{const r=(await query(k,cal,group))[0];if(r&&r.XQKSRQ)return r}catch{}
      }return {}})(),
      query('xsdkkc',{...p,'*order':'-SQSJ'}).catch(()=>{notes.push('调停课读取失败，请对照教务通知。');return []}),
      query('xswpkc',p).catch(()=>{notes.push('未排课清单读取失败。');return []})
    ]);
    if(unscheduled.length)notes.push('另有 '+unscheduled.length+' 条未排定时间的课程，未加入课表。');
    let list=[],skipped=0,missed=0,applied=0;
    for(const r of rows){
      const span=slot(r),name=str(r.KCM);
      if(!span||!name){skipped++;continue}
      list.push({...span,name,room:str(r.JASMC||r.JASDM_DISPLAY),teacher:teacher(r.SKJS),campus:str(r.XXXQDM_DISPLAY||r.XXXQMC),id:str(r.KBID),cls:str(r.JXBID)});
    }
    if(skipped)notes.push(skipped+' 条记录的时间或名称不完整，未导入。');
    for(const r of changes.reverse()){
      const old=slot(r),next=slot(r,'X'),room=str(r.XJASMC||r.XJASDM_DISPLAY),t=teacher(r.XSKJS);
      const matching=list.filter(c=>r.KBID&&c.id?c.id===str(r.KBID):r.JXBID&&c.cls?c.cls===str(r.JXBID):c.name===str(r.KCM));
      const candidates=matching.filter(c=>old&&c.d===old.d&&c.s===old.s&&c.e===old.e&&c.weeks.some(w=>old.weeks.includes(w)));
      const kind=str(r.TKLXDM_DISPLAY),cancel=kind.includes('停')||kind.includes('取消');
      const replacement=cancel?null:next||((room||t)&&!r.XKSJC&&!r.XSKZC?old:null);
      if((old&&candidates.length!==1)||(!old&&(!next||!matching.length||!kind.includes('补')))||(!replacement&&!cancel)){missed++;continue}
      const base=candidates[0]||matching[0];
      if(old)base.weeks=base.weeks.filter(w=>!old.weeks.includes(w));
      if(replacement)list.push({...base,...replacement,room:room||base.room,teacher:t||base.teacher});
      applied++;
    }
    if(applied)notes.push('已应用 '+applied+' 条调停课记录。');
    if(missed)notes.push(missed+' 条调整无法确定，请核对教务原课表。');
    const courses=list.filter(c=>c.weeks.length).map(({id,cls,...c})=>c);
    if(!courses.length)throw Error('未识别到有效课程，本地课表未更改');
    return {term,start:str(meta.XQKSRQ).slice(0,10),count:Number(meta.ZZC)||0,courses,notes};
  }
  function finish(data){
    const bytes=new TextEncoder().encode(JSON.stringify(data));
    let value='';for(const b of bytes)value+=String.fromCharCode(b);
    window.__jishiResult=btoa(value);
  }
  load().then(finish).catch(e=>finish({error:e.message||'读取失败'}));
  return true
})("__TERM__")
