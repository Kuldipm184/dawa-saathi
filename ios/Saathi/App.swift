import UIKit
import WebKit
import UserNotifications

@main
class App: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var window: UIWindow?
    let screen = Screen()
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey:Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = screen
        window?.makeKeyAndVisible()
        return true
    }
    func applicationDidBecomeActive(_ application: UIApplication) {
        screen.web?.evaluateJavaScript("window.refresh && window.refresh()")
    }
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken token: Data) {
        screen.post(["type":"register","platform":"ios","token":token.map{String(format:"%02x",$0)}.joined()])
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent note: UNNotification,
                                withCompletionHandler completion: @escaping (UNNotificationPresentationOptions)->Void) {
        screen.record(note)
        completion([.banner,.sound,.list])
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completion: @escaping ()->Void) {
        screen.record(response.notification)
        completion()
    }
}
class Screen: UIViewController, WKScriptMessageHandler, WKNavigationDelegate {
    var web: WKWebView!
    var ready = false
    var buffered = [[String:Any]]()
    let center = UNUserNotificationCenter.current()
    override func loadView() {
        let config = WKWebViewConfiguration()
        config.userContentController.add(self,name:"saathi")
        web = WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate = self
        view = web
        guard let url = Bundle.main.url(forResource:"index",withExtension:"html",subdirectory:"Web") else {fatalError("Build shared assets first")}
        web.loadFileURL(url,allowingReadAccessTo:url.deletingLastPathComponent())
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy)->Void) {
        guard let url = action.request.url else {decisionHandler(.cancel);return}
        if url.isFileURL && url.lastPathComponent == "index.html" {decisionHandler(.allow);return}
        if url.scheme == "tel" || (url.scheme == "https" && url.host == "wa.me") {
            UIApplication.shared.open(url)
        }
        decisionHandler(.cancel)
    }
    func post(_ object: [String:Any]) {
        DispatchQueue.main.async {
            guard self.ready else {self.buffered.append(object);return}
            guard let data = try? JSONSerialization.data(withJSONObject:object),let text=String(data:data,encoding:.utf8) else {return}
            self.web.evaluateJavaScript("window.fromNative("+text+");void 0")
        }
    }
    func record(_ note: UNNotification) {
        let info = note.request.content.userInfo
        if let key = info["key"] as? String {
            post(["type":"fired","key":key,"when":Int(note.date.timeIntervalSince1970*1000)])
        }
        if let aid = info["aid"] as? String {post(["type":"receipt","aid":aid])}
    }
    func status() {
        ready = true
        let backlog = buffered
        buffered.removeAll()
        backlog.forEach {post($0)}
        let model = UIDevice.current.model, os = "iOS "+UIDevice.current.systemVersion
        center.getNotificationSettings { s in
            self.post(["type":"device","model":model,"os":os,"battery":true,"exact":true,"full":true,
                       "notifications":s.authorizationStatus == .authorized])
        }
        center.getDeliveredNotifications { notes in notes.forEach {self.record($0)} }
        UIApplication.shared.registerForRemoteNotifications()
    }
    func schedule(_ list: [[String:Any]]) {
        center.removeAllPendingNotificationRequests()
        for row in list.prefix(60) {
            guard let ms = row["at"] as? Double,let key = row["key"] as? String else {continue}
            let date = Date(timeIntervalSince1970:ms/1000)
            guard date > Date() else {continue}
            let content = UNMutableNotificationContent()
            content.title = "Dawa Saathi"
            content.body = row["hi"] as? Bool == true ? "दवा का समय हो गया है" : "Time for your reminder"
            content.userInfo = ["key":key]
            if row["silent"] as? Bool == true {content.interruptionLevel = .passive}
            else {content.sound = .default;content.interruptionLevel = .timeSensitive}
            let parts = Calendar(identifier:.gregorian).dateComponents(in:TimeZone(secondsFromGMT:0)!,from:date)
            var utc = DateComponents()
            utc.timeZone = TimeZone(secondsFromGMT:0)
            utc.year=parts.year;utc.month=parts.month;utc.day=parts.day
            utc.hour=parts.hour;utc.minute=parts.minute;utc.second=parts.second
            let trigger = UNCalendarNotificationTrigger(dateMatching:utc,repeats:false)
            center.add(UNNotificationRequest(identifier:key+"-"+String(Int(ms)),content:content,trigger:trigger)) { error in
                if error != nil { NSLog("Reminder scheduling failed") }
            }
        }
    }
    func userContentController(_ controller: WKUserContentController,didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,let obj=message.body as? [String:Any],let event=obj["type"] as? String else {return}
        switch event {
        case "status": status()
        case "test":
            let content = UNMutableNotificationContent()
            content.title = "Dawa Saathi"
            content.body = obj["hi"] as? Bool == true ? "यह केवल जाँच है" : "Practice only"
            content.sound = .default
            center.add(UNNotificationRequest(identifier:"practice",content:content,trigger:nil)) { _ in }
        case "permission":
            center.requestAuthorization(options:[.alert,.badge,.sound]) { _,_ in DispatchQueue.main.async { self.status() } }
        case "alarms": if let list=obj["list"] as? [[String:Any]] {schedule(list)}
        case "print":
            let job=UIPrintInteractionController.shared
            job.printFormatter=web.viewPrintFormatter()
            job.present(animated:true,completionHandler:nil)
        case "export":
            guard let text=obj["data"] as? String else {return}
            let url=FileManager.default.temporaryDirectory.appendingPathComponent("Dawa-Saathi.json")
            do {
                try Data(text.utf8).write(to:url,options:[.atomic,.completeFileProtection])
                let share=UIActivityViewController(activityItems:[url],applicationActivities:nil)
                share.popoverPresentationController?.sourceView=view
                share.completionWithItemsHandler={_,_,_,_ in try? FileManager.default.removeItem(at:url)}
                present(share,animated:true)
            } catch {NSLog("Export failed")}
        default: break
        }
    }
}
