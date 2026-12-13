using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class App : Form {
    const string Origin="https://jishi.local";
    const string Direct="https://iedu.jlu.edu.cn/jwapp/sys/wdkb/*default/index.do";
    const string Portal="https://cas.jlu.edu.cn/tpass/login?service=https%3A%2F%2Fjwcidentity.jlu.edu.cn%2Fiplat-pass-jlu%2FthirdLogin%2Fjlu%2Flogin";
    readonly string folder=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"app");
    readonly string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"JishiSchedule","Browser");
    WebView2 home,school;
    Panel bar;
    Label status;
    string semester;
    int generation;
    bool busy;

    [STAThread] static void Main(){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new App());
    }
    public App(){
        #if SMOKE
        profile=Path.Combine(Path.GetTempPath(),"JishiLocalSmokeTest");
        #endif
        Text="吉时课表";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Font=new Font("Microsoft YaHei UI",10);
        BackColor=Color.White;
        StartPosition=FormStartPosition.CenterScreen;
        MinimumSize=new Size(600,540);
        var size=Screen.PrimaryScreen.WorkingArea.Size;
        ClientSize=new Size(Math.Min(size.Width-46,1550),Math.Min(size.Height-84,1050));
        Shown+=async delegate {await Init();};
    }
    WebView2 Browser(bool remote){
        var w=new WebView2();
        w.Dock=DockStyle.Fill;
        w.CreationProperties=new CoreWebView2CreationProperties{
            UserDataFolder=profile,ProfileName=remote?"School":"Timetable",IsInPrivateModeEnabled=remote
        };
        Controls.Add(w);w.BringToFront();return w;
    }
    static void LockDown(CoreWebView2 core){
        core.Settings.AreDevToolsEnabled=false;
        core.Settings.IsWebMessageEnabled=false;
        core.Settings.AreHostObjectsAllowed=false;
        core.Settings.IsPasswordAutosaveEnabled=false;
        core.Settings.IsGeneralAutofillEnabled=false;
        core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
        core.DownloadStarting+=(s,e)=>e.Cancel=true;
    }
    async Task Init(){
        try{
            if(!File.Exists(Path.Combine(folder,"index.html")))throw new Exception("请先完整解压压缩包，保留 app 目录。");
            home=Browser(false);
            await home.EnsureCoreWebView2Async(null);
            var c=home.CoreWebView2;LockDown(c);
            c.SetVirtualHostNameToFolderMapping("jishi.local",folder,CoreWebView2HostResourceAccessKind.Deny);
            c.NewWindowRequested+=(s,e)=>e.Handled=true;
            c.NavigationStarting+=(s,e)=>{
                if(e.Uri==Origin+"/index.html")return;
                e.Cancel=true;
                var m=Regex.Match(e.Uri,@"^jishi://(direct|portal)/(auto|\d{4}-\d{4}-[123])$");
                if(m.Success&&school==null&&c.Source==Origin+"/index.html")
                    BeginInvoke(new Action(()=>Open(m.Groups[1].Value,m.Groups[2].Value)));
            };
            #if SMOKE
            Tests.Start(this,home);
            #endif
            c.Navigate(Origin+"/index.html");
        }catch(Exception ex){
            #if SMOKE
            File.WriteAllText("failure.txt",ex.ToString());Close();
            #else
            MessageBox.Show("无法启动。请检查 WebView2 运行时及解压目录。\n"+ex.Message,Text);Close();
            #endif
        }
    }
    static bool Allowed(string url){
        Uri u;
        return Uri.TryCreate(url,UriKind.Absolute,out u)&&u.Scheme=="https"&&u.IsDefaultPort&&u.Host.EndsWith(".jlu.edu.cn",StringComparison.OrdinalIgnoreCase)&&u.UserInfo=="";
    }
    static bool IsTable(string url){
        return url!=null&&url.StartsWith("https://iedu.jlu.edu.cn/jwapp/sys/wdkb/",StringComparison.Ordinal);
    }
    Button ActionButton(string title,DockStyle side,Action action){
        var button=new Button{Text=title,Dock=side,Width=112,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(8,121,109),ForeColor=Color.White};
        button.FlatAppearance.BorderSize=0;
        button.Click+=delegate{action();};return button;
    }
    async void Open(string kind,string term){
        semester=term=="auto"?"":term;
        try{
            var page=school=Browser(true);
            bar=new Panel{Height=54,Padding=new Padding(8),Dock=DockStyle.Top,BackColor=Color.White};
            status=new Label{Text="正在打开吉林大学统一认证…",Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft,AutoEllipsis=true,Padding=new Padding(10,0,0,0)};
            bar.Controls.Add(status);
            bar.Controls.Add(ActionButton("返回",DockStyle.Left,End));
            bar.Controls.Add(ActionButton("我的课表",DockStyle.Right,delegate{
                if(school!=null&&school.CoreWebView2!=null)school.CoreWebView2.Navigate(Direct);
            }));
            Controls.Add(bar);bar.BringToFront();page.BringToFront();
            await page.EnsureCoreWebView2Async(null);
            if(page!=school)return;
            var c=page.CoreWebView2;LockDown(c);
            c.NewWindowRequested+=(s,e)=>{e.Handled=true;if(Allowed(e.Uri))c.Navigate(e.Uri);};
            c.NavigationStarting+=(s,e)=>{
                if(!Allowed(e.Uri)){e.Cancel=true;return;}
                generation++;busy=false;status.Text="吉林大学  ·  "+new Uri(e.Uri).Host;
            };
            c.NavigationCompleted+=async (s,e)=>{
                if(page!=school)return;
                if(!e.IsSuccess){status.Text="载入失败，请检查网络后点「我的课表」重试";return;}
                if(IsTable(c.Source))await Read(page,generation);
                else if(Allowed(c.Source))status.Text=new Uri(c.Source).Host+"  ·  登录后若未跳转，请点「我的课表」";
            };
            c.Navigate(kind=="portal"?Portal:Direct);
        }catch(Exception ex){End();MessageBox.Show("教务窗口无法打开。\n"+ex.Message,Text);}
    }
    async Task Read(WebView2 page,int token){
        if(busy)return;
        busy=true;status.Text="iedu.jlu.edu.cn  ·  正在读取课程和教学日历…";
        try{
            string js=File.ReadAllText(Path.Combine(folder,"read.js")).Replace("__TERM__",semester);
            var result=await page.ExecuteScriptAsync(js);
            if(result!="true")throw new Exception();
            for(int n=0;n<200;n++){
                await Task.Delay(300);
                if(page!=school||generation!=token)return;
                if(!IsTable(page.CoreWebView2.Source))break;
                result=await page.ExecuteScriptAsync("window.__jishiResult||null");
                if(page!=school||generation!=token)return;
                if(result=="null")continue;
                if(result.Length>3000000||!Regex.IsMatch(result,"^\"[A-Za-z0-9+/]+=*\"$"))break;
                End();
                await home.ExecuteScriptAsync("window.receive("+result+")");
                return;
            }
        }catch{}
        if(school==page&&generation==token){busy=false;status.Text="读取失败，点击「我的课表」重试，或返回更换入口";}
    }
    void End(){
        generation++;busy=false;
        if(school!=null){var w=school;school=null;w.Dispose();}
        if(bar!=null){bar.Dispose();bar=null;}
        home.BringToFront();home.Focus();
    }
}
