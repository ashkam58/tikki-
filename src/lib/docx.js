import { Document, Packer, Paragraph, Table, TableRow, TableCell, WidthType, TextRun, AlignmentType, HeadingLevel, Media } from 'docx'

function cell(text, opts={}){
  const { bold=false, width=2000 } = opts
  return new TableCell({
    children: [ new Paragraph({ children: [ new TextRun({ text, bold }) ] }) ],
    width: { size: width, type: WidthType.DXA }
  })
}

export async function generateDocx(report, { theme='default', pageSettings } = {}){
  const imageHeightPx = Math.max(96, pageSettings?.imageHeight ?? 180)
  const imageWidthPx = Math.round(imageHeightPx * 0.75)

  const doc = new Document()
  const rows = []

  const title = new Paragraph({
    text: 'Inspection Report',
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.LEFT
  })

  const meta = new Table({
    rows: [
      new TableRow({
        children: [
          cell('Inspected Area', { width: 2500, bold: true }),
          cell(report.inspectedArea || '--', { width: 5000 }),
          cell('Date', { width: 2000, bold: true }),
          cell(report.date || '--', { width: 2500 }),
        ]
      }),
      new TableRow({
        children: [
          cell('Visited With', { width: 2500, bold: true }),
          cell(report.visitedWith || '--', { width: 5000 }),
          cell('Shift', { width: 2000, bold: true }),
          cell(report.shift || '--', { width: 2500 }),
        ]
      })
    ],
    width: { size: 100, type: WidthType.PERCENTAGE }
  })

  rows.push(new TableRow({
    children: [
      cell('S.NO', { bold: true, width: 600 }),
      cell('PICTURE', { bold: true, width: 1800 }),
      cell('LOCATION', { bold: true, width: 2200 }),
      cell('OBSERVATION', { bold: true, width: 4200 }),
      cell('SUGGESTED ACTION', { bold: true, width: 4200 }),
      cell('INFORM TO', { bold: true, width: 2200 }),
    ]
  }))

  const dataUrlToBytes = (dataUrl='') => {
    const [, b64=''] = dataUrl.split(',')
    return Uint8Array.from(atob(b64), c => c.charCodeAt(0))
  }

  for(let i=0;i<report.rows.length;i++){
    const r = report.rows[i]
    let picCell
    if(r.picture){
      const bytes = dataUrlToBytes(r.picture)
      const image = Media.addImage(doc, bytes, imageWidthPx, imageHeightPx)
      picCell = new TableCell({ children: [new Paragraph({ children: [image] })] })
    } else {
      picCell = cell('--')
    }

    rows.push(new TableRow({
      children: [
        cell(String(i+1), { width: 600 }),
        picCell,
        cell(r.location || '', { width: 2200 }),
        cell(r.observation || '', { width: 4200 }),
        cell(r.action || '', { width: 4200 }),
        cell(r.informTo || '', { width: 2200 }),
      ]
    }))
  }

  const table = new Table({
    rows,
    width: { size: 100, type: WidthType.PERCENTAGE }
  })

  doc.addSection({
    properties: {},
    children: [
      title,
      new Paragraph(' '),
      meta,
      new Paragraph(' '),
      table
    ]
  })

  const blob = await Packer.toBlob(doc)
  return blob
}
