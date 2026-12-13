(()=>{
  try{
    const click=id=>document.getElementById(id).click(), check=(v,t)=>{if(!v)throw Error(t)};
    check(db.sample,'sample');click('weekly');click('prev');check(week===7,'previous');click('current');
    const payload={term:'2026-2027-1',start:'2026-09-07',courses:[{name:'计算机 <x>',teacher:'赵老师',room:'A',d:1,s:1,e:2,weeks:[1,3,5]}]};
    const send=data=>window.receive(btoa(unescape(encodeURIComponent(JSON.stringify(data)))));
    send(payload);check(!$('preview').querySelector('x'),'escape');click('cancel');check(db.sample,'cancel');
    send(payload);click('ok');check(!db.sample&&db.courses.length===1,'save');
    const original=read();send({error:'错误'});click('cancel');check(read()===original,'keep');
    click('add');$('name').value='测试';$('weeks').value='1-16双';click('ok');
    check(db.courses[1].weeks.join(',')==='2,4,6,8,10,12,14,16','weeks');
    click('settings');click('backup');$('json').value=original;click('ok');click('ok');
    check(db.courses.length===1,'restore');
    localStorage.removeItem(key);
    return 'PASS import / cancel / restore / add / escape / error';
  }catch(e){return e.message+' '+e.stack}
})()
