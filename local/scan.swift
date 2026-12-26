import Foundation
import ImageIO
import PDFKit
import Vision

// Local-only OCR worker. One JSON entry per argument, including failures.
private struct Scan: Encodable {
    var pages: [String] = []
    var error: String = ""
}

private let pixelLimit: CGFloat = 2000
private let pageLimit = 24
private var pagesLeft = 64
private var bytesLeft = 120 * 1024 * 1024

private struct Piece {
    let rect: CGRect
    let text: String
}

// Read the left and right cells of a table in a single line.
private func readingOrder(_ pieces: [Piece]) -> String {
    var rows: [[Piece]] = []
    for piece in pieces.sorted(by: { $0.rect.midY > $1.rect.midY }) {
        if let last = rows.last?.first, abs(last.rect.midY - piece.rect.midY) < 0.48 * max(last.rect.height, piece.rect.height) {
            rows[rows.count - 1].append(piece)
        } else {
            rows.append([piece])
        }
    }
    return rows.map { row in
        row.sorted(by: { $0.rect.minX < $1.rect.minX }).map { $0.text }.joined(separator: "  ")
    }.joined(separator: "\n")
}

private func recognize(_ image: CGImage) -> String {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.recognitionLanguages = ["zh-Hans", "en-US"]
    request.usesLanguageCorrection = true
    do {
        try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
    } catch {
        return ""
    }
    let pieces = (request.results ?? []).compactMap { observation -> Piece? in
        guard let top = observation.topCandidates(1).first else { return nil }
        return Piece(rect: observation.boundingBox, text: top.string)
    }
    return readingOrder(pieces)
}

private func pageImage(_ page: PDFPage) -> CGImage? {
    guard let ref = page.pageRef else { return nil }
    let bounds = ref.getBoxRect(.cropBox)
    let rotated = ref.rotationAngle % 180 != 0
    let w = rotated ? bounds.height : bounds.width
    let h = rotated ? bounds.width : bounds.height
    guard w.isFinite, h.isFinite, min(w, h) >= 1, max(w,h) <= 20_000,
          max(w,h) < min(w,h) * 20 else { return nil }
    // 144 dpi keeps short alphanumeric table cells legible without enlarging
    // already rasterized material until character recognition starts to drift.
    let scale = min(2, pixelLimit / max(w, h))
    let width = Int((w * scale).rounded()), height = Int((h * scale).rounded())
    guard let canvas = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
                                 bytesPerRow: width * 4, space: CGColorSpaceCreateDeviceRGB(),
                                 bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return nil }
    let rect = CGRect(x: 0, y: 0, width: width, height: height)
    canvas.setFillColor(gray: 1, alpha: 1)
    canvas.fill(rect)
    canvas.concatenate(ref.getDrawingTransform(.cropBox, rect: rect, rotate: 0, preserveAspectRatio: true))
    canvas.drawPDFPage(ref)
    return canvas.makeImage()
}

private func fromImage(_ source: CGImageSource, _ index: Int) -> String {
    guard let meta = CGImageSourceCopyPropertiesAtIndex(source, index, nil) as? [CFString: Any],
          let w = meta[kCGImagePropertyPixelWidth] as? Int, let h = meta[kCGImagePropertyPixelHeight] as? Int,
          (1...24_000).contains(w), (1...24_000).contains(h), w * h <= 90_000_000 else { return "" }
    let opts: [CFString: Any] = [
        kCGImageSourceCreateThumbnailFromImageAlways: true,
        kCGImageSourceThumbnailMaxPixelSize: Int(pixelLimit),
        kCGImageSourceCreateThumbnailWithTransform: true
    ]
    guard let image = CGImageSourceCreateThumbnailAtIndex(source, index, opts as CFDictionary) else { return "" }
    return recognize(image)
}

private func readPages(_ count: Int, using extract: (Int) -> String) -> Scan {
    guard count > 0 else { return Scan(error: "未找到可读页。") }
    guard count <= pageLimit, count <= pagesLeft else {
        return Scan(error: "单份最多 24 页，每次最多 64 页。请拆分材料。")
    }
    pagesLeft -= count
    var result = Scan()
    for index in 0..<count {
        let text = autoreleasepool { extract(index) }.trimmingCharacters(in: .whitespacesAndNewlines)
        if text.isEmpty { result.error = "有页面未读出文字，请检查原件或手动补充。" }
        if text.utf8.count > 128_000 {
            result.error = "单页内容过长，未提取该页。请拆分材料。"
            result.pages.append("")
        } else {
            result.pages.append(text)
        }
    }
    return result
}

private func scan(_ path: String) -> Scan {
    let url = URL(fileURLWithPath: path)
    guard let values = try? url.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey, .fileSizeKey]),
          values.isRegularFile == true, values.isSymbolicLink != true, let size = values.fileSize, size > 0
    else { return Scan(error: "文件为空或无法读取。") }
    guard size <= 32 * 1024 * 1024, size <= bytesLeft else {
        return Scan(error: "单份最多 32 MB，每次合计最多 120 MB。")
    }
    bytesLeft -= size
    guard let data = try? Data(contentsOf: url, options: .mappedIfSafe) else {
        return Scan(error: "无法打开文件。")
    }
    if data.prefix(1024).range(of: Data("%PDF-".utf8)) != nil {
        guard let doc = PDFDocument(data: data), !doc.isLocked else { return Scan(error: "PDF 已加密或损坏。") }
        return readPages(doc.pageCount) { index in
            guard let page = doc.page(at: index) else { return "" }
            let text = page.string?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
            if text.count >= 20 { return text }
            guard let image = pageImage(page) else { return text }
            let ocr = recognize(image)
            return ocr.isEmpty ? text : ocr
        }
    }
    guard let source = CGImageSourceCreateWithData(data as CFData, nil) else {
        return Scan(error: "无法解码图片，请提供清晰的 PDF、PNG 或 JPEG。")
    }
    return readPages(CGImageSourceGetCount(source)) { index in fromImage(source, index) }
}

private let results = CommandLine.arguments.dropFirst().map { path in autoreleasepool { scan(path) } }
if let json = try? JSONEncoder().encode(results) { FileHandle.standardOutput.write(json) }
