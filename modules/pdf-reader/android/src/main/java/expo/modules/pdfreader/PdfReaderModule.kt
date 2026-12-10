package expo.modules.pdfreader

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import com.tom_roush.pdfbox.text.TextPosition
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.URI
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// Pages are drawn at twice their printed size (144 dpi), which text recognition reads well. A very
// long page, like a till receipt, is drawn smaller so its image stays within MAX_IMAGE_SIDE pixels.
private const val PAGE_SCALE = 2f
private const val MAX_IMAGE_SIDE = 4096f
private const val JPEG_QUALITY = 90

// A word whose font reports no height still needs a box to be placed in its row.
private const val MIN_TEXT_HEIGHT = 1f

/** A word printed on a page, with the box around it in points from the page's top-left corner. */
data class PdfTextBox(
  @Field val text: String,
  @Field val left: Float,
  @Field val top: Float,
  @Field val right: Float,
  @Field val bottom: Float
) : Record

class PdfCannotBeOpenedException(cause: Throwable) :
  CodedException("The PDF couldn't be opened. It may be damaged or protected by a password.", cause)

/** Reads PDF files on the phone: draws their pages as images and reads the text stored in them. */
class PdfReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PdfReader")

    AsyncFunction("renderPages") { pdfUri: URI, folderUri: URI ->
      renderPages(File(pdfUri), File(folderUri))
    }

    AsyncFunction("readTextBoxes") { pdfUri: URI ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      PDFBoxResourceLoader.init(context.applicationContext)
      readTextBoxes(File(pdfUri))
    }
  }
}

/** Draws every page as a JPEG in the folder and returns the images' URIs, in page order. */
private fun renderPages(pdf: File, folder: File): List<String> {
  folder.mkdirs()
  return openRenderer(pdf).use { renderer ->
    (0 until renderer.pageCount).map { index ->
      renderer.openPage(index).use { page ->
        val image = File(folder, "page-${index + 1}.jpg")
        renderPage(page, image)
        Uri.fromFile(image).toString()
      }
    }
  }
}

private fun openRenderer(pdf: File): PdfRenderer {
  val descriptor = ParcelFileDescriptor.open(pdf, ParcelFileDescriptor.MODE_READ_ONLY)
  return try {
    // The renderer closes the descriptor when it is closed.
    PdfRenderer(descriptor)
  } catch (error: IOException) {
    descriptor.close()
    throw PdfCannotBeOpenedException(error)
  } catch (error: SecurityException) {
    descriptor.close()
    throw PdfCannotBeOpenedException(error)
  }
}

private fun renderPage(page: PdfRenderer.Page, image: File) {
  val scale = min(PAGE_SCALE, MAX_IMAGE_SIDE / max(page.width, page.height))
  val bitmap = Bitmap.createBitmap(
    max(1, (page.width * scale).roundToInt()),
    max(1, (page.height * scale).roundToInt()),
    Bitmap.Config.ARGB_8888
  )
  try {
    // The page is drawn over the bitmap's transparent pixels: start from white paper.
    bitmap.eraseColor(Color.WHITE)
    page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
    FileOutputStream(image).use { bitmap.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, it) }
  } finally {
    bitmap.recycle()
  }
}

/** The text stored in every page, in page order: empty for a page with none, like a scanned page. */
private fun readTextBoxes(pdf: File): List<List<PdfTextBox>> {
  val document = try {
    PDDocument.load(pdf)
  } catch (error: IOException) {
    throw PdfCannotBeOpenedException(error)
  }
  return document.use {
    (1..document.numberOfPages).map { pageNumber ->
      val collector = TextBoxCollector()
      collector.sortByPosition = true
      collector.startPage = pageNumber
      collector.endPage = pageNumber
      collector.getText(document)
      collector.boxes
    }
  }
}

// PDFBox hands over each line's words in turn. This keeps each word with the box around its
// letters, measured from the top-left corner of the page as it is shown, turned upright.
private class TextBoxCollector : PDFTextStripper() {
  val boxes = mutableListOf<PdfTextBox>()

  override fun writeString(text: String, textPositions: MutableList<TextPosition>) {
    if (text.isBlank() || textPositions.isEmpty()) {
      return
    }
    boxes += PdfTextBox(
      text = text,
      left = textPositions.minOf { it.xDirAdj },
      top = textPositions.minOf { it.yDirAdj - max(it.heightDir, MIN_TEXT_HEIGHT) },
      right = textPositions.maxOf { it.xDirAdj + it.widthDirAdj },
      bottom = textPositions.maxOf { it.yDirAdj }
    )
  }
}
