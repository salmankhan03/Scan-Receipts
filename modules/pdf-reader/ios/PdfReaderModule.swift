import CoreGraphics
import ExpoModulesCore
import PDFKit
import UIKit

// Pages are drawn at twice their printed size (144 dpi), which text recognition reads well. A very
// long page, like a till receipt, is drawn smaller so its image stays within maxImageSide pixels.
private let pageScale: CGFloat = 2
private let maxImageSide: CGFloat = 4096
private let jpegQuality: CGFloat = 0.9

/// A line of text printed on a page, with the box around it in points from the page's top-left corner.
struct PdfTextBox: Record {
  @Field var text: String = ""
  @Field var left: Double = 0
  @Field var top: Double = 0
  @Field var right: Double = 0
  @Field var bottom: Double = 0
}

internal final class PdfCannotBeOpenedException: Exception {
  override var reason: String {
    "The PDF couldn't be opened. It may be damaged or protected by a password."
  }
}

internal final class PageCannotBeDrawnException: Exception {
  override var reason: String {
    "A page of the PDF couldn't be drawn"
  }
}

/// Reads PDF files on the phone: draws their pages as images and reads the text stored in them.
public final class PdfReaderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PdfReader")

    AsyncFunction("renderPages") { (pdfUri: URL, folderUri: URL) -> [String] in
      let document = try openDocument(pdfUri)
      try FileManager.default.createDirectory(at: folderUri, withIntermediateDirectories: true)
      return try (0..<document.pageCount).map { index in
        guard let page = document.page(at: index)?.pageRef else {
          throw PageCannotBeDrawnException()
        }
        let image = folderUri.appendingPathComponent("page-\(index + 1).jpg")
        try drawPage(page).write(to: image)
        return image.absoluteString
      }
    }

    AsyncFunction("readTextBoxes") { (pdfUri: URL) -> [[PdfTextBox]] in
      let document = try openDocument(pdfUri)
      return (0..<document.pageCount).map { index in
        document.page(at: index).map(readTextBoxes) ?? []
      }
    }
  }
}

private func openDocument(_ url: URL) throws -> PDFDocument {
  guard let document = PDFDocument(url: url), !document.isLocked else {
    throw PdfCannotBeOpenedException()
  }
  return document
}

/// Draws the page upright on white paper, as a JPEG.
private func drawPage(_ page: CGPDFPage) throws -> Data {
  let box = page.getBoxRect(.cropBox)
  // A page turned on its side is shown turned, so its width and height swap.
  let isTurned = page.rotationAngle % 180 != 0
  let pageSize = isTurned ? CGSize(width: box.height, height: box.width) : box.size
  let scale = min(pageScale, maxImageSide / max(pageSize.width, pageSize.height))
  let imageSize = CGSize(
    width: max(1, (pageSize.width * scale).rounded()),
    height: max(1, (pageSize.height * scale).rounded())
  )
  let format = UIGraphicsImageRendererFormat()
  format.scale = 1
  format.opaque = true
  let image = UIGraphicsImageRenderer(size: imageSize, format: format).image { context in
    UIColor.white.setFill()
    context.fill(CGRect(origin: .zero, size: imageSize))
    let canvas = context.cgContext
    // PDF pages measure up from their bottom-left corner; images measure down from their top-left.
    canvas.translateBy(x: 0, y: imageSize.height)
    canvas.scaleBy(x: scale, y: -scale)
    // Turns the page upright and moves its crop box to the corner. The target is the page's own
    // size, so the transform doesn't resize it: getDrawingTransform never enlarges a page.
    canvas.concatenate(page.getDrawingTransform(
      .cropBox,
      rect: CGRect(origin: .zero, size: pageSize),
      rotate: 0,
      preserveAspectRatio: true
    ))
    canvas.drawPDFPage(page)
  }
  guard let data = image.jpegData(compressionQuality: jpegQuality) else {
    throw PageCannotBeDrawnException()
  }
  return data
}

/// Each line of text stored in the page, with the box around it measured from the page's top-left
/// corner. Empty for a page with no text, like a scanned page.
private func readTextBoxes(_ page: PDFPage) -> [PdfTextBox] {
  let pageBox = page.bounds(for: .cropBox)
  guard let selection = page.selection(for: pageBox) else {
    return []
  }
  return selection.selectionsByLine().compactMap { line -> PdfTextBox? in
    guard let text = line.string, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
      return nil
    }
    let lineBox = line.bounds(for: page)
    let textBox = PdfTextBox()
    textBox.text = text
    textBox.left = Double(lineBox.minX - pageBox.minX)
    textBox.top = Double(pageBox.maxY - lineBox.maxY)
    textBox.right = Double(lineBox.maxX - pageBox.minX)
    textBox.bottom = Double(pageBox.maxY - lineBox.minY)
    return textBox
  }
}
