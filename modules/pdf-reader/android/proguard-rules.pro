# PdfBox-Android decodes JPEG 2000 images only when the optional jp2-android library is added,
# which this app doesn't: let release builds leave those classes out.
-dontwarn com.gemalto.jp2.**
