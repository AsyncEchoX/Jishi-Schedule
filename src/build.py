"""Run with Python 3 on Windows. See README.md for prerequisites."""
import os,sys,shutil,zipfile,subprocess,pathlib,urllib.request
P=pathlib.Path
src=P(__file__).resolve().parent
root=src.parent
work=root/'.build'
work.mkdir(exist_ok=True)
out=root/'dist'
out.mkdir(exist_ok=True)
os.chdir(work)
sdk=work/'sdk'
tools=sdk/'android-15'
jar=sdk/'android-35/android.jar'
web=work/'webview'
def call(*args,cwd=work):
    subprocess.run([str(s) for s in args],cwd=cwd,check=True)
def get(name,url,folder,check):
    if check.exists():return
    if not P(name).is_file():urllib.request.urlretrieve(url,name)
    with zipfile.ZipFile(name) as z:z.extractall(folder)
def pack(base,target):
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        for f in base.rglob('*'):
            if f.is_file():z.write(f,base.name+'/'+f.relative_to(base).as_posix())
def pack_sources():
    files=[root/'README.md',root/'.gitignore',root/'.gitattributes']
    for folder in (src,root/'docs'):
        files.extend(f for f in folder.rglob('*') if f.is_file() and
                     f.suffix.lower() in {'.html','.css','.js','.java','.xml','.cs','.manifest','.py','.png','.ico','.txt','.md'})
    with zipfile.ZipFile(out/'Jishi-Source.zip','w',zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(f,'Jishi-Schedule/'+f.relative_to(root).as_posix())
def win(test):
    get('webview.zip','https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg',web,web/'lib/net462')
    dist=work/('Smoke' if test else 'Jishi')
    dist.mkdir(exist_ok=True)
    shutil.copytree(src/'app',dist/'app',dirs_exist_ok=True)
    refs=[]
    for kind in ['Core','WinForms']:
        dll='Microsoft.Web.WebView2.'+kind+'.dll'
        shutil.copy(web/'lib/net462'/dll,dist)
        refs+=['/r:'+dll]
    for f in ['LICENSE.txt','NOTICE.txt']:shutil.copy(web/f,dist)
    shutil.copy(web/'runtimes/win-x64/native/WebView2Loader.dll',dist)
    call(P(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe','/nologo','/target:winexe','/platform:x64','/codepage:65001','/optimize+','/win32icon:'+str(src/'windows/app.ico'),'/win32manifest:'+str(src/'windows/app.manifest'),'/out:Jishi.exe',*refs,src/'windows/App.cs',*(['/define:SMOKE',src/'tests/Tests.cs'] if test else []),cwd=dist)
    if test:
        shutil.copy(src/'tests/ui-test.js',dist)
        call(dist/'Jishi.exe',cwd=dist)
        print((dist/'smoke.log').read_text(encoding='utf8'))
    else:
        shutil.copy(src/'使用说明.txt',dist)
        pack(dist,out/'Jishi-Windows-x64.zip')
def android():
    get('build.zip','https://dl.google.com/android/repository/build-tools_r35_windows.zip',sdk,tools/'aapt2.exe')
    get('platform.zip','https://dl.google.com/android/repository/platform-35_r02.zip',sdk,jar)
    a=src/'android'
    b=work/'android-build'
    b.mkdir(exist_ok=True)
    classes=b/'classes'
    classes.mkdir(exist_ok=True)
    call(tools/'aapt2.exe','compile','--dir',a/'res','-o',b/'res.zip')
    call(tools/'aapt2.exe','link','-o',b/'base.apk','-I',jar,'--manifest',a/'AndroidManifest.xml','-A',src/'app',b/'res.zip')
    call('javac','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',str(tools/'core-lambda-stubs.jar')+os.pathsep+str(jar),'-d',classes,a/'MainActivity.java')
    call('java','-cp',tools/'lib/d8.jar','com.android.tools.r8.D8','--lib',jar,'--min-api','26','--output',b,*classes.rglob('*.class'))
    with zipfile.ZipFile(b/'base.apk','a',zipfile.ZIP_DEFLATED) as z:z.write(b/'classes.dex','classes.dex')
    call(tools/'zipalign.exe','-f','4',b/'base.apk',b/'aligned.apk')
    signing=root/'.signing'
    signing.mkdir(exist_ok=True)
    key=signing/'local-signing.p12'
    pw=signing/'local-signing.pass'
    if key.exists()!=pw.exists():
        raise SystemExit('Incomplete signing files. Restore the matching key and password before building.')
    if not key.exists():
        import secrets
        pw.write_text(secrets.token_hex(24),encoding='ascii')
        call('keytool','-genkeypair','-keystore',key,'-storepass:file',pw,'-alias','jishi','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Jishi Local Build')
    signer=['java','-jar',tools/'lib/apksigner.jar']
    apk=out/'Jishi-Android.apk'
    call(*signer,'sign','--ks',key,'--ks-pass','file:'+str(pw),'--v4-signing-enabled','false','--out',apk,b/'aligned.apk')
    call(*signer,'verify','--verbose',apk)
if __name__=='__main__':
    mode=sys.argv[1] if len(sys.argv)>1 else 'all'
    if mode in ('all','win','smoke'):win(mode=='smoke')
    if mode in ('all','android'):android()
    if mode=='all':pack_sources()
