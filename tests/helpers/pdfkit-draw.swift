// Draws a PDF with Apple's engine (PDFKit, as Preview and iOS do) into a new PDF, so that what it shows can be read back.
// Usage: pdfkit-draw <in.pdf> <out.pdf>
import PDFKit

let args = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: args[1]))!
var box = doc.page(at: 0)!.bounds(for: .mediaBox)
let ctx = CGContext(URL(fileURLWithPath: args[2]) as CFURL, mediaBox: &box, nil)!
for i in 0..<doc.pageCount {
  ctx.beginPDFPage(nil)
  doc.page(at: i)!.draw(with: .mediaBox, to: ctx)
  ctx.endPDFPage()
}
ctx.closePDF()
