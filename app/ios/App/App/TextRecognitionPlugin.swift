import Foundation
import Capacitor
import UIKit
import Vision
import VisionKit

/// Texterkennung auf dem Gerät mit Apple Vision (kein Netz).
/// JavaScript: Capacitor.Plugins.TextRecognition.recognize({ path }) -> { lines: string[] }
/// path: Dateipfad oder file://-URL des Fotos (vom Camera-Plugin).
@objc(TextRecognitionPlugin)
public class TextRecognitionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TextRecognitionPlugin"
    public let jsName = "TextRecognition"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recognize", returnType: CAPPluginReturnPromise)
    ]

    @objc func recognize(_ call: CAPPluginCall) {
        guard let path = call.getString("path"), !path.isEmpty else {
            call.reject("path fehlt")
            return
        }
        let url = path.hasPrefix("file:") ? URL(string: path) : URL(fileURLWithPath: path)
        guard let fileURL = url, let image = UIImage(contentsOfFile: fileURL.path), let cgImage = image.cgImage else {
            call.reject("Bild nicht lesbar")
            return
        }

        let request = VNRecognizeTextRequest { request, error in
            if let error = error {
                call.reject("Texterkennung fehlgeschlagen", nil, error)
                return
            }
            let observations = (request.results as? [VNRecognizedTextObservation]) ?? []
            // Vision liefert keine feste Reihenfolge: von oben nach unten, dann von links nach rechts sortieren
            let sorted = observations.sorted { a, b in
                if abs(a.boundingBox.midY - b.boundingBox.midY) > 0.01 { return a.boundingBox.midY > b.boundingBox.midY }
                return a.boundingBox.minX < b.boundingBox.minX
            }
            let lines = sorted.compactMap { $0.topCandidates(1).first?.string }
            call.resolve(["lines": lines])
        }
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = true
        request.recognitionLanguages = ["de-DE", "en-US"]

        let orientation = CGImagePropertyOrientation(image.imageOrientation)
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                try VNImageRequestHandler(cgImage: cgImage, orientation: orientation, options: [:]).perform([request])
            } catch {
                call.reject("Texterkennung fehlgeschlagen", nil, error)
            }
        }
    }
}

extension CGImagePropertyOrientation {
    init(_ o: UIImage.Orientation) {
        switch o {
        case .up: self = .up
        case .down: self = .down
        case .left: self = .left
        case .right: self = .right
        case .upMirrored: self = .upMirrored
        case .downMirrored: self = .downMirrored
        case .leftMirrored: self = .leftMirrored
        case .rightMirrored: self = .rightMirrored
        @unknown default: self = .up
        }
    }
}

/// Dokument-Scanner vor der Texterkennung (Apple VisionKit, VNDocumentCameraViewController; docs/DOKUMENT-SCANNER.md).
/// Läuft ganz auf dem Gerät, ohne Netz; erkennt das Blatt, schneidet es aus, entzerrt es und nimmt mehrere Seiten nacheinander auf.
/// Steht in dieser Datei (wie SoloSchluesselPlugin in SoloSpeicherPlugin.swift), damit das Xcode-Projekt keine neue Datei braucht.
/// JavaScript: Capacitor.Plugins.DokumentScanner.scannen({ seiten }) -> { seiten: string[] } (file://-Adressen der Seiten als JPEG im
/// temporären Ordner der App; src/app.js liest jede Seite mit TextRecognition und löscht sie danach). Abbruch: „canceled“ (ABGEBROCHEN).
/// Gerät ohne Scanner (z. B. Simulator, isSupported false): NICHT_VERFUEGBAR, dann nimmt die App die bisherige Kamera.
@objc(DokumentScannerPlugin)
public class DokumentScannerPlugin: CAPPlugin, CAPBridgedPlugin, VNDocumentCameraViewControllerDelegate {
    public let identifier = "DokumentScannerPlugin"
    public let jsName = "DokumentScanner"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "scannen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pruefen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "aufraeumen", returnType: CAPPluginReturnPromise)
    ]
    private var offen: CAPPluginCall?
    private var maxSeiten = 20

    /// Eigener Ordner im temporären Speicher; wird vor jedem Scan geleert (Reste eines abgebrochenen Laufs).
    private var ordner: URL { FileManager.default.temporaryDirectory.appendingPathComponent("solo-scan", isDirectory: true) }

    /// Beim Start der App: Seiten eines Laufs, der vor dem Löschen abgebrochen ist (App beendet, Absturz), sofort wegräumen (Opus-Prüfung 13.12.2026).
    override public func load() {
        try? FileManager.default.removeItem(at: ordner)
    }

    /// Nach dem Lesen (src/app.js fotoText): alle Seiten des Scans löschen, zusätzlich zum Löschen jeder einzelnen Datei.
    @objc func aufraeumen(_ call: CAPPluginCall) {
        try? FileManager.default.removeItem(at: ordner)
        call.resolve()
    }

    @objc func pruefen(_ call: CAPPluginCall) {
        call.resolve(["verfuegbar": VNDocumentCameraViewController.isSupported])
    }

    @objc func scannen(_ call: CAPPluginCall) {
        guard VNDocumentCameraViewController.isSupported else {
            call.reject("Scanner nicht verfügbar", "NICHT_VERFUEGBAR")
            return
        }
        if offen != nil { call.reject("Scanner läuft schon", "BESETZT"); return }
        maxSeiten = max(1, min(20, call.getInt("seiten") ?? 20))
        offen = call
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { self.fertig(nil, "Scanner nicht verfügbar", "NICHT_VERFUEGBAR"); return }
            let scanner = VNDocumentCameraViewController()
            scanner.delegate = self
            vc.present(scanner, animated: true)
        }
    }

    public func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        controller.dismiss(animated: true)
        let fm = FileManager.default
        try? fm.removeItem(at: ordner)
        do {
            try fm.createDirectory(at: ordner, withIntermediateDirectories: true)
            var seiten: [String] = []
            let stamp = Int(Date().timeIntervalSince1970 * 1000)
            for i in 0..<min(scan.pageCount, maxSeiten) {
                guard let daten = scan.imageOfPage(at: i).jpegData(compressionQuality: 0.9) else { continue }
                let datei = ordner.appendingPathComponent("seite-\(stamp)-\(i + 1).jpg")
                try daten.write(to: datei, options: [.completeFileProtection])
                seiten.append(datei.absoluteString)
            }
            if seiten.isEmpty { fertig(nil, "Scanner ohne Ergebnis", "NICHT_VERFUEGBAR"); return }
            fertig(["seiten": seiten], nil, nil)
        } catch {
            try? fm.removeItem(at: ordner)
            fertig(nil, "Seiten nicht gespeichert", "FEHLER")
        }
    }

    public func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
        controller.dismiss(animated: true)
        fertig(nil, "canceled", "ABGEBROCHEN")
    }

    public func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
        controller.dismiss(animated: true)
        // z. B. keine Kamera-Erlaubnis: dann die bisherige Kamera (die fragt selbst und erklärt)
        fertig(nil, "Scanner fehlgeschlagen", "NICHT_VERFUEGBAR")
    }

    private func fertig(_ ok: [String: Any]?, _ fehler: String?, _ code: String?) {
        guard let c = offen else { return }
        offen = nil
        if let ok = ok { c.resolve(ok) } else { c.reject(fehler ?? "Fehler", code) }
    }
}
