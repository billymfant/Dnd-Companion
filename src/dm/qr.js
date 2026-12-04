// QR code modules as a plain matrix, so the drawing stays in React and the encoding can be tested.
import qrcode from 'qrcode-generator'

export function qrMatrix(text) {
  const code = qrcode(0, 'M')
  code.addData(String(text))
  code.make()
  const size = code.getModuleCount()
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => code.isDark(row, col)))
}
