'use strict';
const $=id=>document.getElementById(id),days='一二三四五六日',pad=v=>String(v).padStart(2,'0');
const icons={download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',gear:'M4 8h8m4 0h4M4 16h4m4 0h8M12 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',add:'M12 5v14M5 12h14',grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',close:'M6 6l12 12M6 18L18 6'};
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
const startTimes='08:00 08:55 10:00 10:55 13:30 14:25 15:30 16:25 18:20 19:05 20:00 20:45'.split(' ');
const endTimes='08:45 09:40 10:45 11:40 14:15 15:10 16:15 17:10 19:05 19:50 20:45 21:30'.split(' ');
const palette=['d9f1eb 165e55 2b9c89','e0ebff 244e91 5587d6','fff0d5 875319 e8a53f','ebe5fc 60429a 9a74db','fbe3e5 964956 d77986','daf1fb 215e78 49a0c3','e7f1d9 486529 87ad4e'];
const date=s=>new Date(s+'T12:00:00'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),md=d=>(d.getMonth()+1)+'月'+d.getDate()+'日';
function plus(d,n){d=new Date(d);d.setDate(d.getDate()+n);return d}
const dow=d=>d.getDay()||7, today=()=>date(iso(new Date())), monday=d=>plus(d,1-dow(d));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const seq=n=>Array.from({length:n},(_,i)=>i+1),validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&iso(date(s))===s&&dow(date(s))===1;
const compact=weeks=>weeks.reduce((a,n,i)=>{if(i&&weeks[i-1]+1===n)a[a.length-1][1]=n;else a.push([n]);return a},[]).map(a=>a.join('-')).join(',');
function parseWeeks(s){
  let all=new Set();
  for(const token of s.replace(/\s|第|周/g,'').split(/[,，、]/)){
    const m=/^(\d{1,2})(?:[-~至](\d{1,2}))?([单双])?$/.exec(token);
    if(!m||+m[1]<1||+(m[2]||m[1])>64||+m[1]>+(m[2]||m[1]))throw Error('周次可写成 1-16、1-15单 或 1-6,9,12');
    for(let n=+m[1];n<=+(m[2]||m[1]);n++)if(!m[3]||m[3]===(n%2?'单':'双'))all.add(n);
  }
  if(!all.size)throw Error('请填写有效周次');return [...all].sort((a,b)=>a-b);
}
function validate(data){
  if(!data||!Array.isArray(data.courses)||data.courses.length>2000||!validDate(data.start))throw Error('请检查课表格式和第一周周一日期');
  const clean=s=>String(s??'').trim().slice(0,160);
  let count=+data.count||19;
  if(!Number.isInteger(count)||count>64||count<1)throw Error('总周数应为 1 至 64');
  const courses=data.courses.map(c=>{
    const {d,s,e,weeks}=c;
    if(![d,s,e].every(Number.isInteger)||d<1||d>7||s<1||s>e||e>30||!clean(c.name)||!Array.isArray(weeks)||!weeks.length||weeks.some(w=>!Number.isInteger(w)||w<1||w>64))throw Error('课程字段有误，未保存');
    count=Math.max(count,...weeks);
    return {name:clean(c.name),room:clean(c.room),teacher:clean(c.teacher),campus:clean(c.campus),d,s,e,weeks:[...new Set(weeks)].sort((a,b)=>a-b)};
  });
  return {term:clean(data.term),start:data.start,count,courses,updated:clean(data.updated),sample:data.sample===true};
}
function sample(){
  const courses=[
    ['高等数学 A','经信 F101','刘老师',1,1,2],['大学英语','外语楼 302','张老师',1,5,6],
    ['数据结构','逸夫楼 202','王老师',2,3,4],['大学物理','经信 B201','周老师',2,7,8],
    ['高等数学 A','经信 F101','刘老师',3,1,2],['体育 · 羽毛球','体育馆','孙老师',3,5,6],
    ['程序设计实验','计算机楼 405','陈老师',3,9,11],['大学英语','外语楼 302','张老师',4,3,4],
    ['数据结构','逸夫楼 202','王老师',4,7,8],['大学物理','经信 B201','周老师',5,1,2],
    ['线性代数','经信 F103','赵老师',5,5,6],['艺术赏析','中心东阶','李老师',6,3,4]
  ].map(([name,room,teacher,d,s,e])=>({name,room,teacher,d,s,e,weeks:seq(17)}));
  return validate({term:'示例学期',start:iso(plus(monday(today()),-7*7)),count:19,sample:true,courses});
}
const key='jishi-v1',read=()=>window.Device?Device.read():localStorage.getItem(key);
let db,week,day=dow(today()),mode='weekly',timer;
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4000)}
try{const v=read();db=v?validate(JSON.parse(v)):sample()}catch{db=sample();toast('本地课表读取异常，暂时展示示例')}
if(!db.sample&&innerWidth<600)mode='daily';
const currentWeek=()=>1+Math.floor(Math.round((today()-date(db.start))/86400000)/7);
const clamp=n=>Math.min(db.count,Math.max(1,n));
function reset(){week=clamp(currentWeek());day=dow(today());render()}
function save(data,home=true){
  const next=validate(data);next.updated=iso(today());const value=JSON.stringify(next);
  if(window.Device){if(!Device.save(value))throw Error('设备存储失败，请检查可用空间')}else localStorage.setItem(key,value);
  db=next;closeModal();if(home)reset();else render();toast('已保存在此设备');
}
const when=c=>'周'+days[c.d-1]+' · 第 '+c.s+(c.s===c.e?'':'–'+c.e)+' 节';
const at=c=>[c.campus,c.room].filter(Boolean).join(' ')||'地点待定';
const time=c=>startTimes[c.s-1]&&endTimes[c.e-1]?startTimes[c.s-1]+'–'+endTimes[c.e-1]:'';
const period=term=>/^\d{4}-\d{4}-[123]$/.test(term)?term.slice(0,9)+' 学年 · 第'+term.slice(-1)+'学期':term;
function color(c){
  const names=[...new Set(db.courses.map(o=>o.name))],p=palette[names.indexOf(c.name)%palette.length].split(' ');
  return '--bg:#'+p[0]+';--fg:#'+p[1]+';--accent:#'+p[2];
}
function items(courses){
  return courses.map(c=>'<button class="item" data-id="'+db.courses.indexOf(c)+'" style="'+color(c)+'"><time>'+(startTimes[c.s-1]||'第'+c.s+'节')+'<small>'+(endTimes[c.e-1]||'第'+c.e+'节')+'</small></time><div><b>'+esc(c.name)+'</b><span>'+esc([at(c),c.teacher].filter(Boolean).join(' · '))+'</span></div></button>').join('')||'<div class="empty">这一天没有排课</div>';
}
function render(){
  const first=plus(date(db.start),(week-1)*7),last=plus(first,6),chosen=plus(first,day-1),now=currentWeek();
  const list=db.courses.filter(c=>c.weeks.includes(week)).sort((a,b)=>a.s-b.s||a.d-b.d),focus=list.filter(c=>c.d===day);
  $('badge').textContent=db.sample?'示例':'';
  $('term').textContent=period(db.term)+'  ·  '+list.length+' 次课';
  $('title').innerHTML='第 '+week+' 周<span>'+md(first)+' – '+md(last)+'</span>';
  $('prev').disabled=week===1;$('next').disabled=week===db.count;
  for(const id of ['daily','weekly'])$(id).classList.toggle('active',mode===id);
  $('days').innerHTML='<span>'+(mode==='weekly'?'节次':'日期')+'</span>'+seq(7).map(n=>{
    let d=plus(first,n-1);return '<button class="'+(n===day?'selected ':'')+(iso(d)===iso(today())?'actual':'')+'" data-day="'+n+'">周'+days[n-1]+'<b>'+d.getDate()+'</b></button>'
  }).join('');
  $('sheet').className=mode==='daily'?'listing':'';
  $('layout').style.gridTemplateColumns=mode==='daily'?'1fr':'';
  document.querySelector('aside').hidden=mode==='daily';
  const sub='<h3>'+md(chosen)+' · 周'+days[day-1]+'　<small>'+focus.length+' 次课</small></h3>'+items(focus);
  $('today').innerHTML='<strong>'+(iso(chosen)===iso(today())?'今天':md(chosen))+'</strong>星期'+days[day-1]+' · '+focus.length+' 次课';
  $('agenda').innerHTML='<h3>当日课程</h3>'+items(focus);
  let grid='',conflict=false;
  if(mode==='weekly'){
    for(const n of seq(Math.max(12,...list.map(c=>c.e)))){
      for(let x=0;x<=7;x++)grid+='<div style="grid-area:'+n+'/'+(x+1)+'" class="'+(x?'slot':'num')+(x===day?' focus':'')+([4,8].includes(n)?' break':'')+'">'+(!x?n+'<small>'+(startTimes[n-1]||'')+'</small>':'')+'</div>';
    }
    for(const c of list){
      const overlaps=list.filter(o=>o.d===c.d&&o.e>=c.s&&o.s<=c.e);
      const clash=overlaps.length>1;conflict=conflict||clash;
      const detail=esc([c.name,when(c),at(c),c.teacher].join(' '));
      grid+='<button data-id="'+db.courses.indexOf(c)+'" title="'+detail+'" style="grid-area:'+c.s+'/'+(c.d+1)+'/'+(c.e+1)+'/'+(c.d+2)+';'+color(c)+(clash?';width:calc('+100/overlaps.length+'% - 5px);margin-left:calc('+100*overlaps.indexOf(c)/overlaps.length+'% + 2px)':'')+'" class="lesson'+(c.e===c.s?' short':'')+(clash?' conflict':'')+'"><b>'+esc(c.name)+'</b>'+(c.e>c.s?'<span>'+esc(c.room||'地点待定')+'</span>'+(c.teacher?'<i>'+esc(c.teacher)+'</i>':''):'')+'</button>'
    }
  }
  $('sheet').innerHTML=mode==='daily'?sub:grid;
  $('foot').textContent=(conflict?'虚线标记时间冲突，请切换日程核对。 ':'')+(db.sample?'正在展示示例课表。点击「导入课表」连接吉大教务。':(now<1||now>db.count?'今天在本学期之外。 ':'')+'本机保存 · '+db.updated+' 更新 · 临时调课请以教务通知为准');
}
function closeModal(){$('shade').hidden=true;$('modal').innerHTML=''}
window.back=()=>{if($('shade').hidden)return false;closeModal();return true};
function modal(title,body,ok,action){
  $('modal').innerHTML='<div class="row"><h2 id="heading">'+esc(title)+'</h2><div class="spacer"></div><button id="close" class="square" aria-label="关闭">'+icon('close')+'</button></div>'+body+(ok?'<div class="row actions"><button id="cancel">取消</button><button id="ok" class="primary">'+esc(ok)+'</button></div>':'');
  $('shade').hidden=false;$('modal').scrollTop=0;$('close').onclick=closeModal;
  if(ok){$('cancel').onclick=closeModal;$('ok').onclick=()=>{try{action()}catch(e){toast(e.message)}}}
}
$('shade').onclick=e=>{if(e.target===$('shade'))closeModal()};
document.onkeydown=e=>{if(e.key==='Escape')closeModal()};
const field=(label,id,v='',type='text')=>'<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(v)+'"></label>';
function edit(i){
  const c=db.courses[i]||{name:'',room:'',teacher:'',d:day,s:1,e:2,weeks:seq(Math.min(17,db.count))};
  const select=(label,id,n,val,fmt)=>'<label>'+label+'<select id="'+id+'">'+seq(n).map(x=>'<option value="'+x+'" '+(x===val?'selected':'')+'>'+fmt(x)+'</option>').join('')+'</select></label>';
  modal(i===undefined?'添加课程':'编辑课程',field('课程名称','name',c.name)+field('教室','room',c.room)+field('教师','teacher',c.teacher)+'<div class="row fields">'+select('星期','day',7,c.d,n=>'周'+days[n-1])+select('开始节','s',Math.max(12,c.e),c.s,n=>n)+select('结束节','e',Math.max(12,c.e),c.e,n=>n)+'</div>'+field('周次 · 支持 1-16单、2-16双、1-8,10','weeks',compact(c.weeks)),'保存',()=>{
    if(!$('name').value.trim()||+$('s').value>+$('e').value)throw Error('请检查课程名称与起止节次');
    let courses=[...db.courses];courses[i??courses.length]={...c,name:$('name').value,room:$('room').value,teacher:$('teacher').value,d:+$('day').value,s:+$('s').value,e:+$('e').value,weeks:parseWeeks($('weeks').value)};save({...db,courses},false)
  });
}
function detail(i){
  const c=db.courses[i];
  modal(c.name,'<p class="note">'+when(c)+'　'+time(c)+'</p><p>地点　'+esc(at(c))+'</p><p>教师　'+esc(c.teacher||'待定')+'</p><p>周次　'+compact(c.weeks)+' 周</p><div class="row actions"><button id="remove" class="danger">删除</button><div class="spacer"></div><button id="edit" class="primary">编辑课程</button></div>');
  $('edit').onclick=()=>edit(i);$('remove').onclick=()=>modal('删除这项安排？','<p>'+esc(c.name)+' · '+when(c)+'，将删除所列全部周次。</p>','确认删除',()=>save({...db,courses:db.courses.filter((_,j)=>i!==j)},false))
}
$('layout').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.day){day=+b.dataset.day;if(innerWidth<=1120)mode='daily';render()}
  if(b.dataset.id!==undefined)detail(+b.dataset.id);
};
$('prev').onclick=()=>{week=clamp(week-1);render()};$('next').onclick=()=>{week=clamp(week+1);render()};$('current').onclick=reset;
for(const id of ['daily','weekly'])$(id).onclick=()=>{mode=id;render()};
$('add').onclick=()=>db.sample?newTable():edit();
function newTable(){
  modal('新建空白课表','<p>保存后将替换当前课表，可先在设置中复制备份。</p>'+field('学期名称','termName','我的学期')+field('第一周周一','start',iso(monday(today())),'date'),'创建并添加',()=>{save({term:$('termName').value,start:$('start').value,count:19,courses:[]});edit()})
}
$('settings').onclick=()=>{
  modal('课表设置',field('学期名称','termName',db.term)+field('第一周周一','start',db.start,'date')+field('教学周数（至少覆盖全部课程）','count',db.count,'number')+'<button class="outline wide" id="backup">复制或恢复课表备份</button><button class="outline wide" id="blank">新建空白课表</button><p>吉时课表 · 非官方工具　1.0<br>课程保存在本机。更新请重新导入。</p>','保存设置',()=>save({...db,term:$('termName').value,start:$('start').value,count:+$('count').value}));
  $('blank').onclick=newTable;$('backup').onclick=backup;
};
function backup(){
  modal('课表备份','<p>长按或右键复制下方文本，在另一台设备粘贴并预览。备份包含个人课表，请妥善保管。</p><textarea id="json" spellcheck="false"></textarea><button id="all" class="wide outline">全选备份文本</button>','预览恢复',()=>{
    let data;try{data=JSON.parse($('json').value)}catch{throw Error('备份文本不是完整的 JSON')};preview(validate(data))
  });
  $('json').value=JSON.stringify(db);$('all').onclick=()=>{$('json').focus();$('json').select();try{if(document.execCommand('copy'))toast('已复制')}catch{}}
}
function preview(data){
  const notes=Array.isArray(data.notes)?data.notes.slice(0,10).map(esc):[];
  if(!validDate(data.start)){
    data.start=data.term==='2026-2027-1'?'2026-09-07':'';
    notes.push('未取得有效校历，请确认第一周周一。');
  }
  const html=data.courses.slice().sort((a,b)=>a.d-b.d||a.s-b.s).map(c=>'<p><b>'+esc(c.name)+'</b> · '+esc(when(c))+'<small>'+esc(compact(c.weeks))+' 周　'+esc(at(c))+'　'+esc(c.teacher)+'</small></p>').join('');
  modal('核对课表','<p>'+esc(period(data.term))+' · '+new Set(data.courses.map(c=>c.name)).size+' 门课，'+data.courses.length+' 项安排</p>'+(notes.length?'<p class="note">'+notes.join('<br>')+'</p>':'')+field('第一周周一','start',data.start,'date')+'<div id="preview">'+html+'</div><p>确认后将替换本机当前课表及手动修改。</p>','确认导入',()=>save({...data,start:$('start').value}));
}
window.receive=encoded=>{
  try{
    const raw=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))));
    if(raw.error){modal('未更新课表','<p>'+esc(raw.error)+'</p><p>可换用另一登录入口重试，原课表未改动。</p>','重新导入',openImport);return}
    const data=validate({...raw,start:validDate(raw.start)?raw.start:'2026-09-07',sample:false});
    if(!data.courses.length)throw Error();
    preview({...data,start:raw.start,notes:raw.notes});
  }catch{toast('课表格式无法识别，已保留原课表')}
};
function openImport(){
  const y=today().getFullYear(),terms=[];
  for(let a=y+1;a>=y-2;a--)for(const t of [2,1])terms.push(a+'-'+(a+1)+'-'+t);
  modal('从吉大教务导入','<p>在吉林大学统一认证页自行登录。进入「我的课表」后，应用会读取所选学期并显示预览。</p><label>选择学期<select id="semester"><option value="auto">当前学期（由教务确定）</option>'+terms.map(t=>'<option value="'+t+'">'+period(t)+'</option>').join('')+'</select></label><p class="note">请核对登录域名 cas.jlu.edu.cn。应用不读取密码或验证码，不向第三方上传课表。</p><button id="direct" class="primary wide">登录并读取课表</button><button id="portal" class="outline wide">从统一认证门户进入</button><p>若直达失败，可使用门户入口，登录后点顶部「我的课表」。校外访问可能需要校园 VPN。</p>');
  for(const kind of ['direct','portal'])$(kind).onclick=()=>{const term=$('semester').value;closeModal();location.href='jishi://'+kind+'/'+term};
}
$('import').onclick=openImport;
reset();
let lastDate=iso(today());
setInterval(()=>{if(iso(today())!==lastDate){lastDate=iso(today());reset()}},60000);
