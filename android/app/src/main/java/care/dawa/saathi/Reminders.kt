package care.dawa.saathi

import android.annotation.SuppressLint
import android.app.*
import android.content.*
import android.media.*
import android.net.Uri
import android.os.*
import android.speech.tts.TextToSpeech
import com.google.firebase.messaging.*
import org.json.*
import java.util.Locale

fun Context.prefs() = getSharedPreferences("schedule", Context.MODE_PRIVATE)
fun Context.alarms() = getSystemService(Context.ALARM_SERVICE) as AlarmManager
fun Context.notices() = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
fun Context.exact() = Build.VERSION.SDK_INT < 31 || alarms().canScheduleExactAlarms()
fun Context.full() = Build.VERSION.SDK_INT < 34 || notices().canUseFullScreenIntent()
fun Context.list() = JSONArray(prefs().getString("list","[]") ?: "[]")
private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

private fun Context.intentFor(row:JSONObject): PendingIntent {
    val intent = Intent(this,Ring::class.java)
    intent.data = Uri.Builder().scheme("saathi").authority("local")
        .appendPath(row.getString("key")).appendPath(row.getLong("at").toString()).build()
    intent.putExtra("row",row.toString())
    return PendingIntent.getBroadcast(this,0,intent,FLAGS)
}
@SuppressLint("ScheduleExactAlarm")
fun Context.replaceAlarms(rows:JSONArray){
    val old = list()
    val am = alarms()
    val current = mutableSetOf<String>()
    for(i in 0 until rows.length()) current.add(rows.getJSONObject(i).getString("key"))
    for(i in 0 until old.length()){
        val row = old.getJSONObject(i)
        am.cancel(intentFor(row))
        if(row.getString("key") !in current) notices().cancel(row.getString("key").hashCode())
    }
    prefs().edit().putString("list",rows.toString()).apply()
    for(i in 0 until rows.length()){
        val row=rows.getJSONObject(i)
        val at=row.getLong("at")
        if(at <= System.currentTimeMillis())continue
        val pi=intentFor(row)
        try {
            if(exact()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi)
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi)
        }catch(e: SecurityException){am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi)}
    }
}
fun Context.record(event:JSONObject){
    val log=JSONArray(prefs().getString("events","[]") ?: "[]")
    log.put(event)
    prefs().edit().putString("events",log.toString()).apply()
}
@SuppressLint("MissingPermission")
fun Context.notifyUser(key:String,title:String,body:String,silent:Boolean,alarm:Boolean){
    val channel=if(silent)"silent" else if(alarm)"dose" else "family"
    val config=NotificationChannel(channel,channel,if(silent)NotificationManager.IMPORTANCE_LOW else NotificationManager.IMPORTANCE_HIGH)
    if(silent) config.setSound(null,null)
    else {
        config.enableVibration(true)
        if(alarm)config.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM),
            AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
    }
    notices().createNotificationChannel(config)
    val intent=Intent(this,MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
    val open=PendingIntent.getActivity(this,key.hashCode(),intent,FLAGS)
    val builder=Notification.Builder(this,channel)
        .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
        .setContentTitle(title).setContentText(body).setContentIntent(open)
        .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true)
        .setCategory(if(alarm) Notification.CATEGORY_ALARM else Notification.CATEGORY_REMINDER)
    if(alarm && !silent && full())builder.setFullScreenIntent(open,true)
    if(notices().areNotificationsEnabled()) notices().notify(key.hashCode(),builder.build())
}
class Restore: BroadcastReceiver(){
    override fun onReceive(c:Context,i:Intent){ c.replaceAlarms(c.list()) }
}
class Ring: BroadcastReceiver(){
    override fun onReceive(c:Context,i:Intent){
        val row=JSONObject(i.getStringExtra("row") ?: return)
        val key=row.getString("key")
        val silent=row.optBoolean("silent")
        val text=if(row.optBoolean("hi"))"दवा का समय हो गया है" else "Time for your reminder"
        c.notifyUser(key,"Dawa Saathi",text,silent,true)
        if(c.notices().areNotificationsEnabled())c.record(JSONObject().put("type","fired").put("key",key).put("when",System.currentTimeMillis()))
        if(row.optBoolean("voice") && !silent){
            val pending=goAsync()
            var speech:TextToSpeech?=null
            speech=TextToSpeech(c.applicationContext){ status ->
                if(status==TextToSpeech.SUCCESS){
                    speech?.language=Locale.forLanguageTag("hi-IN")
                    speech?.speak("आपकी दवा का समय हो गया है",TextToSpeech.QUEUE_FLUSH,null,key)
                }
            }
            Handler(Looper.getMainLooper()).postDelayed({speech?.shutdown();pending.finish()},8000)
        }
    }
}
class Messages: FirebaseMessagingService(){
    override fun onMessageReceived(m:RemoteMessage){
        val aid=m.data["aid"] ?: return
        notifyUser(aid,"Dawa Saathi",m.data["body"] ?: "Check in",false,false)
        record(JSONObject().put("type","receipt").put("aid",aid))
    }
}
