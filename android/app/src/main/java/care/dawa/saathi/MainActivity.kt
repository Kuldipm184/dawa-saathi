package care.dawa.saathi

import android.annotation.SuppressLint
import android.app.*
import android.content.*
import android.net.Uri
import android.os.*
import android.print.*
import android.provider.Settings
import android.view.WindowManager
import android.webkit.*
import androidx.webkit.WebViewAssetLoader
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import org.json.*

class MainActivity: Activity(){
    private lateinit var web:WebView
    private var export:String?=null
    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state:Bundle?){
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        setTurnScreenOn(true)
        web=WebView(this)
        web.setOnApplyWindowInsetsListener { v,i ->
            v.setPadding(i.systemWindowInsetLeft,i.systemWindowInsetTop,i.systemWindowInsetRight,i.systemWindowInsetBottom)
            i
        }
        setContentView(web)
        val loader=WebViewAssetLoader.Builder().addPathHandler("/assets/",WebViewAssetLoader.AssetsPathHandler(this)).build()
        web.settings.javaScriptEnabled=true
        web.settings.domStorageEnabled=true
        web.settings.allowFileAccess=false
        web.settings.allowContentAccess=false
        web.webViewClient=object:WebViewClient(){
            override fun shouldInterceptRequest(view:WebView,request:WebResourceRequest)=loader.shouldInterceptRequest(request.url)
            override fun shouldOverrideUrlLoading(view:WebView,request:WebResourceRequest):Boolean{
                val url=request.url
                if(request.isForMainFrame && (url.scheme=="tel" || url.scheme=="https" && url.host=="wa.me"))
                    runCatching{startActivity(Intent(Intent.ACTION_VIEW,url))}
                return true
            }
        }
        web.addJavascriptInterface(Bridge(),"Saathi")
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }
    private fun reply(json:JSONObject){
        web.evaluateJavascript("window.fromNative && window.fromNative("+json.toString()+")",null)
    }
    override fun onResume(){
        super.onResume()
        if(::web.isInitialized){
            web.evaluateJavascript("window.refresh && window.refresh()",null)
            if(web.progress==100)status()
        }
    }
    private fun status(){
        val pm=getSystemService(POWER_SERVICE) as PowerManager
        reply(JSONObject().put("type","device").put("model",Build.MANUFACTURER+" "+Build.MODEL)
            .put("os","Android "+Build.VERSION.RELEASE).put("notifications",notices().areNotificationsEnabled())
            .put("battery",pm.isIgnoringBatteryOptimizations(packageName)).put("exact",exact()).put("full",full()))
        if(FirebaseApp.getApps(this).isNotEmpty())FirebaseMessaging.getInstance().token.addOnSuccessListener{
            reply(JSONObject().put("type","register").put("platform","android").put("token",it))
        }
        val queued=JSONArray(prefs().getString("events","[]") ?: "[]")
        for(i in 0 until queued.length())reply(queued.getJSONObject(i))
        prefs().edit().remove("events").apply()
    }
    inner class Bridge {
        @JavascriptInterface fun send(message:String){
            val m=JSONObject(message)
            runOnUiThread{
                runCatching{
                    when(m.getString("type")){
                        "status"->status()
                        "test"->notifyUser("practice","Dawa Saathi",if(m.optBoolean("hi")) "यह केवल जाँच है" else "Practice only",false,true)
                        "alarms"->replaceAlarms(m.getJSONArray("list"))
                        "permission"->if(Build.VERSION.SDK_INT>=33)requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS),1) else {
                            startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,packageName))
                        }
                        "alarmSettings"->if(Build.VERSION.SDK_INT>=31){
                            val action=if(exact() && Build.VERSION.SDK_INT>=34 && !full())Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT else Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM
                            startActivity(Intent(action,Uri.parse("package:"+packageName)))
                        }
                        "battery"->startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                        "print"->(getSystemService(PRINT_SERVICE) as PrintManager).print("Dawa Saathi",web.createPrintDocumentAdapter("Report"),null)
                        "export"->{
                            export=m.getString("data")
                            startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,"Dawa-Saathi.json"),2)
                        }
                        else->Unit
                    }
                    Unit
                }
            }
        }
    }
    override fun onActivityResult(request:Int,result:Int,intent:Intent?){
        super.onActivityResult(request,result,intent)
        if(request==2 && result==RESULT_OK)intent?.data?.let{uri->export?.let{data->contentResolver.openOutputStream(uri)?.use{it.write(data.toByteArray())}}}
        export=null
    }
}
