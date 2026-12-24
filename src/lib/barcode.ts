import bwipjs from 'bwip-js'

export const buatBarcodePng = (teks: string) =>
  bwipjs.toBuffer({ bcid: 'ean13', text: teks.slice(0, 12), includetext: true, scale: 3, height: 12 })
