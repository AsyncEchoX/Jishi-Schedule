package app.jishi.schedule;
import android.app.Activity;
import android.os.*;
import android.net.Uri;
import android.graphics.Color;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class MainActivity extends Activity {
    static final String LOCAL="https://appassets.androidplatform.net/index.html";
    static final String DIRECT="https://iedu.jlu.edu.cn/jwapp/sys/wdkb/*default/index.do";
    static final String PORTAL="https://cas.jlu.edu.cn/tpass/login?service=https%3A%2F%2Fjwcidentity.jlu.edu.cn%2Fiplat-pass-jlu%2FthirdLogin%2Fjlu%2Flogin";
    LinearLayout root,bar;
    TextView status;
    WebView home,school;
    int generation;
    boolean busy;
    String semester;

    public final class LocalData {
        @JavascriptInterface public String read(){return getSharedPreferences("local",MODE_PRIVATE).getString("table","");}
        @JavascriptInterface public boolean save(String value){
            return value!=null&&value.length()<3000000&&getSharedPreferences("local",MODE_PRIVATE).edit().putString("table",value).commit();
        }
    }
    int dp(int v){return (int)(v*getResources().getDisplayMetrics().density+.5);}
    WebView browser(boolean remote){
        WebView w=new WebView(this);
        w.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings settings=w.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(remote);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        if(remote){
            settings.setUseWideViewPort(true);
            settings.setLoadWithOverviewMode(true);
            settings.setBuiltInZoomControls(true);
            settings.setDisplayZoomControls(false);
            CookieManager.getInstance().setAcceptThirdPartyCookies(w,false);
        }else{
            // This view serves only packaged resources using shouldInterceptRequest.
            settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
            w.addJavascriptInterface(new LocalData(),"Device");
        }
        root.addView(w,new LinearLayout.LayoutParams(-1,0,1));
        return w;
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.WHITE);
        setContentView(root);
        if(Build.VERSION.SDK_INT>=35){
            root.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets p=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(p.left,p.top,p.right,p.bottom);
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
        home=browser(false);
        home.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
                Uri u=req.getUrl();
                if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getAuthority())){
                    String path=u.getPath();
                    String mime="/index.html".equals(path)?"text/html":"/style.css".equals(path)?"text/css":"/main.js".equals(path)?"application/javascript":null;
                    if(mime!=null){
                        try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(path.substring(1)));}
                        catch(IOException e){return new WebResourceResponse("text/plain","UTF-8",null);}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){
                String url=req.getUrl().toString();
                if(req.isForMainFrame()&&LOCAL.equals(w.getUrl())&&url.matches("jishi://(direct|portal)/(auto|[0-9]{4}-[0-9]{4}-[123])")&&school==null){
                    Uri u=req.getUrl();
                    w.post(()->open(u.getHost(),u.getLastPathSegment()));
                }
                return true;
            }
        });
        home.loadUrl(LOCAL);
    }
    private boolean allowed(Uri u){
        String h=u.getHost();
        return "https".equals(u.getScheme())&&h!=null&&h.toLowerCase(Locale.ROOT).endsWith(".jlu.edu.cn")&&u.getUserInfo()==null&&(u.getPort()==-1||u.getPort()==443);
    }
    boolean timetable(String url){return url!=null&&url.startsWith("https://iedu.jlu.edu.cn/jwapp/sys/wdkb/");}
    void button(String txt,View.OnClickListener fn){
        Button b=new Button(this);b.setText(txt);b.setTextColor(Color.WHITE);b.setTextSize(14);
        b.setBackgroundColor(Color.rgb(8,121,109));b.setPadding(dp(10),0,dp(10),0);b.setMinWidth(0);b.setMinimumWidth(0);
        b.setOnClickListener(fn);bar.addView(b,new LinearLayout.LayoutParams(-2,dp(42)));
    }
    void open(String kind,String term){
        if(school!=null)return;
        semester="auto".equals(term)?"":term;
        home.setVisibility(View.GONE);
        bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(dp(6),dp(5),dp(6),dp(5));root.addView(bar);
        button("返回",v->end());
        status=new TextView(this);status.setTextSize(12);status.setGravity(Gravity.CENTER);status.setText("打开吉大教务…");
        bar.addView(status,new LinearLayout.LayoutParams(0,-2,1));
        button("我的课表",v->{if(school!=null)school.loadUrl(DIRECT);});
        WebView page=school=browser(true);
        page.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){
                return !allowed(req.getUrl());
            }
            @Override public void onPageStarted(WebView w,String url,android.graphics.Bitmap icon){
                if(w!=school)return;
                generation++;busy=false;
                if(!allowed(Uri.parse(url))){w.stopLoading();status.setText("仅允许吉大 HTTPS 页面");return;}
                status.setText(Uri.parse(url).getHost());
            }
            @Override public void onReceivedError(WebView w,WebResourceRequest req,WebResourceError e){
                if(req.isForMainFrame()&&w==school)status.setText("加载失败，请检查网络后重试");
            }
            @Override public void onPageFinished(WebView w,String url){
                if(w!=school||!timetable(url)||!timetable(w.getUrl())||busy)return;
                busy=true;
                status.setText("正在读取教务课表…");
                int token=generation;
                try(InputStream in=getAssets().open("read.js");ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
                    byte[] buf=new byte[4096];int n;
                    while((n=in.read(buf))!=-1)bytes.write(buf,0,n);
                    String js=new String(bytes.toByteArray(),StandardCharsets.UTF_8).replace("__TERM__",semester);
                    w.evaluateJavascript(js,res->{
                        if("true".equals(res))poll(w,token,0);else fail(w,token);
                    });
                }catch(IOException e){fail(w,token);}
            }
        });
        WebStorage.getInstance().deleteAllData();
        CookieManager.getInstance().removeAllCookies(ok->{if(page==school)page.loadUrl("portal".equals(kind)?PORTAL:DIRECT);});
    }
    void fail(WebView w,int token){
        if(w==school&&token==generation){busy=false;status.setText("读取失败，点「我的课表」重试");}
    }
    void poll(WebView w,int token,int step){
        w.postDelayed(()->{
            if(w!=school||generation!=token||!timetable(w.getUrl()))return;
            if(step>=200){fail(w,token);return;}
            w.evaluateJavascript("window.__jishiResult||null",result->{
                if(w!=school||generation!=token)return;
                if(result==null||"null".equals(result)){poll(w,token,step+1);return;}
                if(result.length()>3000000||!result.matches("\"[A-Za-z0-9+/]+=*\"")){fail(w,token);return;}
                w.post(()->{
                    if(w!=school||generation!=token)return;
                    end();home.evaluateJavascript("window.receive("+result+")",null);
                });
            });
        },300);
    }
    void end(){
        generation++;busy=false;
        if(school!=null){
            WebView w=school;school=null;w.stopLoading();w.clearCache(true);
            root.removeView(w);w.destroy();root.removeView(bar);
            CookieManager.getInstance().removeAllCookies(null);
            WebStorage.getInstance().deleteAllData();
        }
        home.setVisibility(View.VISIBLE);
    }
    @Override public void onBackPressed(){
        if(school!=null)end();
        else home.evaluateJavascript("window.back()",v->{if(!"true".equals(v))finish();});
    }
    @Override protected void onDestroy(){end();root.removeView(home);home.destroy();super.onDestroy();}
}
