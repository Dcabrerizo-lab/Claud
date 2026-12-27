import CryptoKit
import Foundation
import Capacitor

/// Leeren amtlichen Vordruck beim Amt holen (Entscheidung David 25.12.2026). Gleiches Verhalten wie VordruckPlugin.java (dort ausführlich erklärt):
/// JavaScript nennt nur ein Kürzel, die Adressen stehen fest im Paket (public/daten/vordruck-adressen.json). Nur https, keine Weiterleitung, keine Cookies,
/// höchstens 12 MB, 60 Sekunden, Inhalt muss ein PDF sein. Behalten wird eine Datei erst auf Zuruf (Fassung erkannt), ohne iCloud-Sicherung.
@objc(VordruckPlugin)
public class VordruckPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VordruckPlugin"
    public let jsName = "Vordruck"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "hole", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "behalte", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "loeschen", returnType: CAPPluginReturnPromise)
    ]
    /// Zählt „Alles löschen“: Eine Antwort, die erst danach eintrifft, legt keine Datei mehr an (nur in warteschlange benutzen)
    private var geloescht = 0
    fileprivate static let max = 12 * 1024 * 1024
    private let warteschlange = DispatchQueue(label: "de.sozialleistungslotse.vordruck")
    private let adressen: [String: String] = {
        guard let u = Bundle.main.url(forResource: "vordruck-adressen", withExtension: "json", subdirectory: "public/daten"), let d = try? Data(contentsOf: u) else { return [:] }
        return ((try? JSONSerialization.jsonObject(with: d)) as? [String: String]) ?? [:]
    }()

    /// Sammelt eine Antwort ein: lehnt Weiterleitungen ab und bricht bei zu großen Dateien ab
    private class Lader: NSObject, URLSessionDataDelegate {
        private var daten = Data()
        private var zuGross = false
        private let fertig: (Data, HTTPURLResponse?, Error?, Bool) -> Void
        init(_ f: @escaping (Data, HTTPURLResponse?, Error?, Bool) -> Void) { fertig = f }

        func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
            completionHandler(nil)
        }
        func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
            daten.append(data)
            if daten.count > VordruckPlugin.max {
                zuGross = true
                dataTask.cancel()
            }
        }
        func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
            fertig(daten, task.response as? HTTPURLResponse, error, zuGross)
            session.finishTasksAndInvalidate()
        }
    }

    /// Kurzer Fingerabdruck statt Klartext: Dateinamen und gemerkte Adressen verraten nicht, um welches Formular es geht
    private func kurz(_ t: String) -> String {
        return SHA256.hash(data: Data(t.utf8)).prefix(10).map { String(format: "%02x", $0) }.joined()
    }

    private func adresse(_ id: String?) -> URL? {
        guard let id = id, id.range(of: "^[A-Za-z0-9_#-]{1,24}$", options: .regularExpression) != nil, let s = adressen[id], s.hasPrefix("https://") else { return nil }
        return URL(string: s)
    }

    private func ordner() -> URL? {
        guard let basis = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else { return nil }
        var o = basis.appendingPathComponent("SoLoVordrucke", isDirectory: true)
        guard (try? FileManager.default.createDirectory(at: o, withIntermediateDirectories: true, attributes: nil)) != nil else { return nil }
        var rv = URLResourceValues()
        rv.isExcludedFromBackup = true
        try? o.setResourceValues(rv)
        return o
    }

    private func datei(_ id: String, _ endung: String) -> URL? {
        return ordner()?.appendingPathComponent(kurz(id) + endung)
    }

    /// Fingerabdruck der Adresse und ETag der behaltenen Datei
    private func merkmal(_ id: String) -> [String] {
        guard let u = datei(id, ".txt"), let t = try? String(contentsOf: u, encoding: .utf8) else { return ["", ""] }
        let z = t.components(separatedBy: "\n")
        return [z[0], z.count > 1 ? z[1] : ""]
    }

    private func behalten(_ id: String, _ url: URL) -> Data? {
        guard merkmal(id)[0] == kurz(url.absoluteString), let u = datei(id, ".pdf") else { return nil }
        return try? Data(contentsOf: u)
    }

    @objc func hole(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let url = adresse(id) else {
            call.reject("Unbekannter Vordruck", "ID")
            return
        }
        warteschlange.async {
            let tag = self.merkmal(id)[1]
            let alt = self.behalten(id, url)
            let stand = self.geloescht
            let k = URLSessionConfiguration.ephemeral
            k.timeoutIntervalForRequest = 20
            k.timeoutIntervalForResource = 60
            k.httpCookieStorage = nil
            k.httpShouldSetCookies = false
            k.urlCache = nil
            var r = URLRequest(url: url)
            r.setValue("SoLo", forHTTPHeaderField: "User-Agent") // statt der Voreinstellung mit App- und iOS-Fassung
            r.setValue("application/pdf", forHTTPHeaderField: "Accept")
            r.setValue("de", forHTTPHeaderField: "Accept-Language")
            if alt != nil && !tag.isEmpty { r.setValue(tag, forHTTPHeaderField: "If-None-Match") }
            let lader = Lader { d, antwort, fehler, zuGross in
                self.warteschlange.async {
                    if zuGross {
                        call.reject("Das Amt liefert den Vordruck nicht: zu gross", "AMT")
                        return
                    }
                    guard fehler == nil, let a = antwort else {
                        if let x = alt { call.resolve(["data": x.base64EncodedString(), "von": "geraet"]) } else { call.reject("Keine Verbindung zum Amt", "NETZ") }
                        return
                    }
                    if a.statusCode == 304, let x = alt {
                        call.resolve(["data": x.base64EncodedString(), "von": "geraet"])
                        return
                    }
                    // Seite lehnt gerade ab oder ist überlastet: behaltene gute Datei nehmen. 404 und 410 nicht, dann gibt es wohl einen neuen Vordruck
                    if [401, 403, 429].contains(a.statusCode) || a.statusCode >= 500, let x = alt {
                        call.resolve(["data": x.base64EncodedString(), "von": "geraet"])
                        return
                    }
                    if a.statusCode != 200 || d.count < 1000 || Data(d.prefix(4)) != Data("%PDF".utf8) {
                        call.reject("Das Amt liefert den Vordruck nicht: Antwort \(a.statusCode)", "AMT")
                        return
                    }
                    if stand == self.geloescht, let neu = self.datei(id, ".neu"), let info = self.datei(id, ".neutxt") {
                        try? d.write(to: neu, options: .atomic)
                        try? (self.kurz(url.absoluteString) + "\n" + (a.value(forHTTPHeaderField: "ETag") ?? "")).write(to: info, atomically: true, encoding: .utf8)
                    }
                    call.resolve(["data": d.base64EncodedString(), "von": "netz"])
                }
            }
            URLSession(configuration: k, delegate: lader, delegateQueue: nil).dataTask(with: r).resume()
        }
    }

    @objc func behalte(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), adresse(id) != nil else {
            call.reject("Unbekannter Vordruck", "ID")
            return
        }
        warteschlange.async {
            let fm = FileManager.default
            if let neu = self.datei(id, ".neu"), let info = self.datei(id, ".neutxt"), let da = self.datei(id, ".pdf"), let daInfo = self.datei(id, ".txt"),
               fm.fileExists(atPath: neu.path), fm.fileExists(atPath: info.path) {
                try? fm.removeItem(at: daInfo)
                try? fm.removeItem(at: da)
                if (try? fm.moveItem(at: neu, to: da)) != nil { try? fm.moveItem(at: info, to: daInfo) }
            }
            call.resolve()
        }
    }

    @objc func loeschen(_ call: CAPPluginCall) {
        warteschlange.async {
            self.geloescht += 1
            if let o = self.ordner() { try? FileManager.default.removeItem(at: o) }
            call.resolve()
        }
    }
}
