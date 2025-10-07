import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

function themeColors(theme){
  switch(theme){
    case 'modern': return { primary: rgb(0/255, 122/255, 110/255), text: rgb(0,0,0) }
    case 'minimal': return { primary: rgb(120/255, 120/255, 120/255), text: rgb(0,0,0) }
    case 'compact': return { primary: rgb(59/255, 130/255, 246/255), text: rgb(0,0,0) }
    case 'corporate': return { primary: rgb(30/255, 41/255, 59/255), text: rgb(0,0,0) }
    case 'slate': return { primary: rgb(51/255, 65/255, 85/255), text: rgb(255,255,255) }
    case 'green': return { primary: rgb(22/255, 163/255, 74/255), text: rgb(0,0,0) }
    case 'mono': return { primary: rgb(0,0,0), text: rgb(0,0,0) }
    default: return { primary: rgb(37/255, 99/255, 235/255), text: rgb(0,0,0) }
  }
}

const observationColor = rgb(211/255, 47/255, 47/255)
const observationBg = rgb(1, 0.93, 0.94)
const suggestedColor = rgb(46/255, 125/255, 50/255)
const suggestedBg = rgb(0.91, 0.97, 0.91)

const headers = ['S.NO', 'PICTURE', 'LOCATION', 'OBSERVATION', 'SUGGESTED ACTION', 'INFORM TO']
const widthFractions = [0.05, 0.24, 0.16, 0.21, 0.21, 0.13]

function wrapText(text, font, size, maxWidth){
  const safeWidth = Math.max(1, maxWidth)
  const paragraphs = String(text ?? '').split(/\r?\n/)
  const lines = []

  for(let p = 0; p < paragraphs.length; p++){
    const paragraph = paragraphs[p]
    if(paragraph.trim().length === 0){
      lines.push('')
      continue
    }

    const words = paragraph.split(/\s+/)
    let currentLine = ''

    for(const word of words){
      const candidate = currentLine ? `${currentLine} ${word}` : word
      if(font.widthOfTextAtSize(candidate, size) <= safeWidth){
        currentLine = candidate
        continue
      }

      if(currentLine){
        lines.push(currentLine)
        currentLine = ''
      }

      if(font.widthOfTextAtSize(word, size) <= safeWidth){
        currentLine = word
        continue
      }

      let chunk = ''
      for(const char of word){
        const attempt = chunk + char
        if(font.widthOfTextAtSize(attempt, size) > safeWidth && chunk){
          lines.push(chunk)
          chunk = char
        } else {
          chunk = attempt
        }
      }

      currentLine = chunk
    }

    if(currentLine){
      lines.push(currentLine)
    }
    if(p < paragraphs.length - 1){
      lines.push('')
    }
  }

  return lines.length ? lines : ['']
}

export async function generatePdf(report, { theme='default', pageSettings } = {}){
  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const { primary, text } = themeColors(theme)

  const margin = 36 // 0.5in
  const pageWidth = 595.28 // A4 width in points
  const pageHeight = 841.89
  const availableWidth = pageWidth - margin * 2
  const widths = widthFractions.map(f => availableWidth * f)
  const tableWidth = widths.reduce((sum, width) => sum + width, 0)

  let page
  let y = pageHeight - margin

  const drawHeading = (t, size, color, f=bold) => {
    const baseline = y - size
    page.drawText(t, { x: margin, y: baseline, size, font: f, color })
    y = baseline - 6
  }

  const drawRule = () => {
    page.drawLine({ start:{x:margin, y}, end:{x:pageWidth-margin, y}, color: primary, thickness: 1.2 })
    y -= 10
  }

  const toBytes = async (dataUrl) => {
    const [meta, b64] = (dataUrl || '').split(',')
    if(!meta || !b64) return null
    const ext = meta.includes('png') ? 'png' : 'jpg'
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0))
    return { bytes, ext }
  }

  const measureRow = (cells, { isHeader=false, imageHeight } = {}) => {
    const textSize = isHeader ? 11 : 10
    const fontUsed = isHeader ? bold : font
    const paddingX = 6
    const paddingY = isHeader ? 6 : 10
    const lineHeight = textSize + 3
    let height = textSize + paddingY * 2

    const measuredCells = cells.map((cell, idx) => {
      if(!isHeader && idx === 1 && cell && cell.type === 'image'){
        const minHeight = (imageHeight ?? 180) + paddingY * 2
        height = Math.max(height, minHeight)
        return { kind: 'image', value: cell }
      }
      const lines = wrapText(cell ?? '', fontUsed, textSize, widths[idx] - paddingX * 2)
      const contentHeight = lines.length * lineHeight + paddingY * 2
      height = Math.max(height, contentHeight)
      return { kind: 'text', lines }
    })

    return { height, textSize, fontUsed, paddingX, paddingY, lineHeight, cells: measuredCells }
  }

  const paintRow = async (cells, metrics, { isHeader=false } = {}) => {
    const rowTop = y
    const rowBottom = y - metrics.height
    let cursorX = margin

    if(isHeader){
      page.drawRectangle({
        x: margin,
        y: rowBottom,
        width: tableWidth,
        height: metrics.height,
        color: primary,
      })
    }

    for(let i=0;i<cells.length;i++){
      const cellWidth = widths[i]
      const cellData = metrics.cells[i]
      const contentX = cursorX + metrics.paddingX

      if(!isHeader && (i === 3 || i === 4)){
        page.drawRectangle({
          x: cursorX,
          y: rowBottom,
          width: cellWidth,
          height: metrics.height,
          color: i === 3 ? observationBg : suggestedBg
        })
      }

      page.drawRectangle({
        x: cursorX,
        y: rowBottom,
        width: cellWidth,
        height: metrics.height,
        borderColor: primary,
        borderWidth: 0.75
      })

      if(cellData.kind === 'image'){
        const { bytes, ext } = cellData.value
        if(bytes){
          const image = ext === 'png' ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes)
          const availableWidthForImage = cellWidth - metrics.paddingX * 2
          const availableHeightForImage = metrics.height - metrics.paddingY * 2
          const scale = Math.min(availableWidthForImage / image.width, availableHeightForImage / image.height, 1)
          const drawWidth = image.width * scale
          const drawHeight = image.height * scale
          const imgX = cursorX + metrics.paddingX + (availableWidthForImage - drawWidth) / 2
          const imgY = rowBottom + metrics.paddingY + (availableHeightForImage - drawHeight) / 2
          page.drawImage(image, { x: imgX, y: imgY, width: drawWidth, height: drawHeight })
        }
      } else {
        const lines = cellData.lines
        const startY = rowTop - metrics.paddingY - metrics.textSize
        let lineY = startY
        const color = isHeader ? rgb(1,1,1) : (i === 3 ? observationColor : i === 4 ? suggestedColor : text)
        for(const line of lines){
          page.drawText(line, {
            x: contentX,
            y: lineY,
            size: metrics.textSize,
            font: isHeader ? bold : font,
            color
          })
          lineY -= metrics.lineHeight
        }
      }

      cursorX += cellWidth
    }

    y -= metrics.height
  }

  const renderMetaSection = () => {
    const metaLeft = [
      ['Inspected Area', report.inspectedArea || 'N/A'],
      ['Visited With', report.visitedWith || 'N/A'],
    ]
    const metaRight = [
      ['Date', report.date || 'N/A'],
      ['Shift', report.shift || 'N/A'],
    ]

    const metaRows = Math.max(metaLeft.length, metaRight.length)
    const metaLeftX = margin
    const metaRightX = pageWidth / 2

    for(let i=0;i<metaRows;i++){
      if(y - 18 < margin){
        page = pdfDoc.addPage([pageWidth, pageHeight])
        y = pageHeight - margin
      }
      const [labelL, valueL] = metaLeft[i] || ['','']
      const [labelR, valueR] = metaRight[i] || ['','']
      page.drawText(`${labelL}:`, { x: metaLeftX, y: y - 12, size: 11, font: bold, color: text })
      page.drawText(valueL, { x: metaLeftX + 110, y: y - 12, size: 11, font, color: text })
      page.drawText(`${labelR}:`, { x: metaRightX, y: y - 12, size: 11, font: bold, color: text })
      page.drawText(valueR, { x: metaRightX + 100, y: y - 12, size: 11, font, color: text })
      y -= 18
    }
  }

  const rowsPerPage = Math.max(1, pageSettings?.rowsPerPage ?? 6)
  const imageHeight = Math.max(100, pageSettings?.imageHeight ?? 180)
  let rowsOnPage = 0

  const startPage = async () => {
    page = pdfDoc.addPage([pageWidth, pageHeight])
    y = pageHeight - margin
    drawHeading('Inspection Report', 20, primary)
    drawRule()
    renderMetaSection()
    drawRule()
    const headerMetrics = measureRow(headers, { isHeader: true, imageHeight })
    await paintRow(headers, headerMetrics, { isHeader: true })
    rowsOnPage = 0
  }

  await startPage()

  for(let i=0;i<report.rows.length;i++){
    if(rowsOnPage >= rowsPerPage){
      await startPage()
    }

    const row = report.rows[i]
    const imageData = row.picture ? await toBytes(row.picture) : null
    const imgCell = imageData ? { type: 'image', ...imageData } : null
    const cells = [
      String(i + 1),
      imgCell,
      row.location || '',
      row.observation || '',
      row.action || '',
      row.informTo || ''
    ]

    let metrics = measureRow(cells, { imageHeight })
    if(y - metrics.height < margin){
      await startPage()
      metrics = measureRow(cells, { imageHeight })
    }
    await paintRow(cells, metrics)
    rowsOnPage += 1
  }

  const pdfBytes = await pdfDoc.save()
  return new Blob([pdfBytes], { type: 'application/pdf' })
}
