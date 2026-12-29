import Capacitor
import Foundation
import ImageIO
import Vision

@objc(MedicineBoxRecognizerPlugin)
public class MedicineBoxRecognizerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MedicineBoxRecognizerPlugin"
    public let jsName = "MedicineBoxRecognizer"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recognize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "discard", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelActiveRecognition", returnType: CAPPluginReturnPromise),
    ]

    private static let maxImageBytes: Int64 = 12 * 1024 * 1024
    private static let maxImageDimensionPx = 4096

    private let stateLock = NSLock()
    private let recognitionQueue = DispatchQueue(label: "plus.pauta.app.medicine-box-recognizer")
    private var recognitionInFlight = false
    private var recognitionCancelled = false
    private var activeRequests: [VNRequest] = []

    private enum ImageGate {
        case tooLarge
        case unreadable
        case ready(CGImageSource, CGImagePropertyOrientation)
    }

    @objc func recognize(_ call: CAPPluginCall) {
        guard let path = call.getString("path"), !path.isEmpty else {
            call.reject("Missing image path")
            return
        }

        switch imageGate(for: fileUrl(from: path)) {
        case .unreadable:
            call.reject("Could not read the image")
        case .tooLarge:
            call.reject("Image too large")
        case .ready(let source, let orientation):
            guard beginRecognition() else {
                call.reject("Recognition already in progress")
                return
            }
            recognitionQueue.async { [weak self] in
                guard let self else {
                    call.reject("Recognition failed")
                    return
                }
                self.performRecognition(call: call, source: source, orientation: orientation)
            }
        }
    }

    @objc func discard(_ call: CAPPluginCall) {
        if let path = call.getString("path") {
            deleteIfTemporary(fileUrl(from: path))
        }
        call.resolve()
    }

    @objc func cancelActiveRecognition(_ call: CAPPluginCall) {
        stateLock.lock()
        recognitionCancelled = true
        let requests = activeRequests
        stateLock.unlock()
        requests.forEach { $0.cancel() }
        call.resolve()
    }

    private func performRecognition(
        call: CAPPluginCall,
        source: CGImageSource,
        orientation: CGImagePropertyOrientation,
    ) {
        defer { endRecognition() }

        if isCancelled() {
            call.reject("Recognition cancelled")
            return
        }

        guard let cgImage = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
            call.reject("Could not read the image")
            return
        }

        let handler = VNImageRequestHandler(cgImage: cgImage, orientation: orientation, options: [:])
        let textRequest = VNRecognizeTextRequest()
        textRequest.recognitionLevel = .accurate
        textRequest.usesLanguageCorrection = false
        let barcodeRequest = VNDetectBarcodesRequest()
        barcodeRequest.symbologies = [.ean13, .dataMatrix]
        track([textRequest, barcodeRequest])

        if isCancelled() {
            call.reject("Recognition cancelled")
            return
        }

        var textError: Error?
        do {
            try handler.perform([textRequest])
        } catch {
            textError = error
        }
        if isCancellation(textError) {
            call.reject("Recognition cancelled")
            return
        }

        var barcodeError: Error?
        do {
            try handler.perform([barcodeRequest])
        } catch {
            barcodeError = error
        }
        if isCancellation(barcodeError) {
            call.reject("Recognition cancelled")
            return
        }

        let barcodes = barcodePayloads(barcodeRequest.results ?? [])
        if textError != nil && barcodes.items.isEmpty {
            call.reject("Recognition failed")
            return
        }

        let rawText = textError == nil ? joinedText(textRequest.results ?? []) : ""
        call.resolve([
            "rawText": rawText,
            "barcodes": barcodes.items,
            "barcodeDiag": [
                "fullFrameDataMatrix": barcodes.dataMatrixCount > 0,
                "regionCropAttempted": false,
                "regionCropDataMatrix": false,
                "ean13Count": barcodes.ean13Count,
                "dataMatrixCount": barcodes.dataMatrixCount,
                "regionScansFailed": 0,
            ],
        ])
    }

    private func imageGate(for url: URL) -> ImageGate {
        var isDirectory: ObjCBool = false
        guard FileManager.default.fileExists(atPath: url.path, isDirectory: &isDirectory), !isDirectory.boolValue else {
            return .unreadable
        }

        let byteCount = (try? url.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0
        if byteCount <= 0 || Int64(byteCount) > Self.maxImageBytes {
            return .tooLarge
        }

        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
              let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [AnyHashable: Any],
              let width = pixelCount(properties[kCGImagePropertyPixelWidth]),
              let height = pixelCount(properties[kCGImagePropertyPixelHeight]),
              width > 0,
              height > 0
        else {
            return .tooLarge
        }

        if width > Self.maxImageDimensionPx || height > Self.maxImageDimensionPx {
            return .tooLarge
        }

        let orientationRaw = pixelCount(properties[kCGImagePropertyOrientation]) ?? 1
        let orientation = CGImagePropertyOrientation(rawValue: UInt32(orientationRaw)) ?? .up
        return .ready(source, orientation)
    }

    private func barcodePayloads(
        _ observations: [VNBarcodeObservation],
    ) -> (items: [[String: Any]], ean13Count: Int, dataMatrixCount: Int) {
        var items: [[String: Any]] = []
        var ean13Count = 0
        var dataMatrixCount = 0
        for observation in observations {
            let format: String
            switch observation.symbology {
            case .ean13:
                format = "ean_13"
                ean13Count += 1
            case .dataMatrix:
                format = "data_matrix"
                dataMatrixCount += 1
            default:
                continue
            }
            guard let rawValue = observation.payloadStringValue, !rawValue.isEmpty else {
                continue
            }
            items.append(["format": format, "rawValue": rawValue])
        }
        return (items, ean13Count, dataMatrixCount)
    }

    private func joinedText(_ observations: [VNRecognizedTextObservation]) -> String {
        let sorted = observations.sorted { left, right in
            let delta = left.boundingBox.midY - right.boundingBox.midY
            if abs(delta) > 0.015 {
                return left.boundingBox.midY > right.boundingBox.midY
            }
            return left.boundingBox.minX < right.boundingBox.minX
        }
        return sorted
            .compactMap { $0.topCandidates(1).first?.string.trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty }
            .joined(separator: "\n")
    }

    private func fileUrl(from path: String) -> URL {
        if path.hasPrefix("file://") {
            if let url = URL(string: path), url.isFileURL {
                return url
            }
            return URL(fileURLWithPath: String(path.dropFirst("file://".count)))
        }
        return URL(fileURLWithPath: path)
    }

    private func deleteIfTemporary(_ url: URL) {
        let fileURL = url.resolvingSymlinksInPath().standardizedFileURL
        guard isFileInsideTemporaryRoot(fileURL.path) else {
            return
        }
        try? FileManager.default.removeItem(at: fileURL)
    }

    /// Solo un fichero estrictamente dentro de tmp o caches. No borra el directorio
    /// raíz, un subdirectorio ni una foto original fuera de esa caché (galería limitada).
    private func isFileInsideTemporaryRoot(_ path: String) -> Bool {
        guard !path.isEmpty, path != "/" else {
            return false
        }
        var isDirectory: ObjCBool = false
        guard FileManager.default.fileExists(atPath: path, isDirectory: &isDirectory), !isDirectory.boolValue else {
            return false
        }
        let roots = [
            URL(fileURLWithPath: NSTemporaryDirectory()).resolvingSymlinksInPath().standardizedFileURL.path,
            FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first?
                .resolvingSymlinksInPath()
                .standardizedFileURL.path,
        ].compactMap { $0 }
        return roots.contains { root in !root.isEmpty && path.hasPrefix(root + "/") }
    }

    private func pixelCount(_ value: Any?) -> Int? {
        if let number = value as? Int {
            return number
        }
        if let number = value as? NSNumber {
            return number.intValue
        }
        return nil
    }

    private func beginRecognition() -> Bool {
        stateLock.lock()
        defer { stateLock.unlock() }
        if recognitionInFlight {
            return false
        }
        recognitionInFlight = true
        recognitionCancelled = false
        activeRequests = []
        return true
    }

    private func endRecognition() {
        stateLock.lock()
        recognitionInFlight = false
        activeRequests = []
        stateLock.unlock()
    }

    private func track(_ requests: [VNRequest]) {
        stateLock.lock()
        activeRequests = requests
        let shouldCancel = recognitionCancelled
        stateLock.unlock()
        if shouldCancel {
            requests.forEach { $0.cancel() }
        }
    }

    private func isCancelled() -> Bool {
        stateLock.lock()
        defer { stateLock.unlock() }
        return recognitionCancelled
    }

    private func isCancellation(_ error: Error?) -> Bool {
        if isCancelled() {
            return true
        }
        guard let error else {
            return false
        }
        let nsError = error as NSError
        return nsError.domain == VNError.errorDomain && nsError.code == VNError.Code.requestCancelled.rawValue
    }
}
