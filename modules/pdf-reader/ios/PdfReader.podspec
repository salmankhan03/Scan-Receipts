Pod::Spec.new do |s|
  s.name           = 'PdfReader'
  s.version        = '1.0.0'
  s.summary        = 'Draws the pages of PDF files and reads the text stored in them'
  s.description    = 'Draws the pages of PDF files as images and reads the text stored in them'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'PDFKit'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }
end
