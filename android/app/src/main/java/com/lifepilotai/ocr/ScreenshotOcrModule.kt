package com.lifepilotai.ocr

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.io.File

class ScreenshotOcrModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "ScreenshotOcrModule"

  @ReactMethod
  fun extractTextFromBase64(base64: String, promise: Promise) {
    try {
      val bytes = Base64.decode(base64, Base64.DEFAULT)
      val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
      if (bitmap == null) {
        promise.reject("DECODE_ERROR", "Could not decode image")
        return
      }
      recognize(bitmap, promise)
    } catch (e: Exception) {
      promise.reject("OCR_ERROR", e)
    }
  }

  @ReactMethod
  fun extractTextFromUri(uriString: String, promise: Promise) {
    try {
      val uri = Uri.parse(uriString)
      val stream = reactContext.contentResolver.openInputStream(uri)
      val bitmap = BitmapFactory.decodeStream(stream)
      stream?.close()
      if (bitmap == null) {
        promise.reject("DECODE_ERROR", "Could not load image from uri")
        return
      }
      recognize(bitmap, promise)
    } catch (e: Exception) {
      promise.reject("OCR_ERROR", e)
    }
  }

  @ReactMethod
  fun extractTextFromFile(path: String, promise: Promise) {
    try {
      val file = File(path)
      if (!file.exists()) {
        promise.reject("FILE_NOT_FOUND", path)
        return
      }
      val bitmap = BitmapFactory.decodeFile(path)
      if (bitmap == null) {
        promise.reject("DECODE_ERROR", "Could not decode file")
        return
      }
      recognize(bitmap, promise)
    } catch (e: Exception) {
      promise.reject("OCR_ERROR", e)
    }
  }

  private fun recognize(bitmap: Bitmap, promise: Promise) {
    val image = InputImage.fromBitmap(bitmap, 0)
    val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    recognizer.process(image)
      .addOnSuccessListener { visionText ->
        promise.resolve(visionText.text)
      }
      .addOnFailureListener { e ->
        promise.reject("OCR_FAILED", e)
      }
  }
}
