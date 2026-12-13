using System;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
class Tests {
    public static void Start(Form form,WebView2 page){
        bool started=false;
        page.CoreWebView2.NavigationCompleted+=async (s,e)=>{
            if(started)return;started=true;
            try{
                await Task.Delay(550);
                await page.ExecuteScriptAsync("document.querySelector('[data-day=\"3\"]').click();document.getElementById('weekly').click()");
                await Task.Delay(350);
                var z=page.CoreWebView2;
                foreach(var test in new[]{"document.title","document.querySelectorAll('.lesson').length","document.querySelector('#foot').innerText","[innerWidth,innerHeight]"}){
                    File.AppendAllText("smoke.log",await page.ExecuteScriptAsync(test)+"\n");
                }
                using(var file=File.Create("desktop.png"))await z.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
                page.Dock=DockStyle.None;
                page.Size=new System.Drawing.Size(491,950);
                await Task.Delay(800);
                await page.ExecuteScriptAsync("document.getElementById('daily').click();document.querySelector('[data-day=\"3\"]').click()");
                await Task.Delay(350);
                using(var file=File.Create("mobile.png"))await z.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
                await page.ExecuteScriptAsync("document.getElementById('weekly').click()");
                await Task.Delay(250);
                using(var file=File.Create("week.png"))await z.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
                page.Dock=DockStyle.Fill;
                await page.ExecuteScriptAsync("document.getElementById('import').click();document.getElementById('direct').click()");
                await Task.Delay(4500);
                foreach(Control view in form.Controls){
                    var w=view as WebView2;
                    if(w!=null&&w!=page)File.AppendAllText("smoke.log","Login host: "+w.Source.Host+"\n");
                }
                foreach(Control view in form.Controls)if(view is Panel){
                    foreach(Control b in view.Controls)if(b.Text=="返回"){((Button)b).PerformClick();break;}
                    break;
                }
                File.AppendAllText("smoke.log",await page.ExecuteScriptAsync(File.ReadAllText("ui-test.js"))+"\n");
            }catch(Exception ex){File.WriteAllText("failure.txt",ex.ToString());}
            form.Close();
        };
    }
}
