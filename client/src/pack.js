// One JPEG per A4 page. Byte offsets include image data, not just PDF text.
async function pdf(pages) {
  const chunks = []
  const offsets = [0]
  let size = 0
  function append(part) {
    const blob = new Blob([part])
    chunks.push(blob)
    size += blob.size
  }
  function object(body, stream) {
    offsets.push(size)
    append(`${offsets.length - 1} 0 obj\n<< ${body}`)
    if (stream) {
      append(` /Length ${stream.size} >>\nstream\n`)
      append(stream)
      append('\nendstream')
    } else append(' >>')
    append('\nendobj\n')
  }
  append('%PDF-1.4\n')
  object('/Type /Catalog /Pages 2 0 R')
  const kids = pages.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')
  object(`/Type /Pages /Count ${pages.length} /Kids [${kids}]`)
  for (const page of pages) {
    const id = offsets.length
    object(`/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Sheet ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R`)
    object('', new Blob(['q 595 0 0 842 0 0 cm /Sheet Do Q']))
    object('/Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', page)
  }
  const start = size
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, '0') + ' 00000 n \n')
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  return new Blob(chunks, { type: 'application/pdf' })
}

export async function downloadPack(draft, documents, timeline, company, issue, recipient) {
  const pages = []
  const canvas = document.createElement('canvas')
  canvas.width = 1190
  canvas.height = 1684
  const ctx = canvas.getContext('2d')
  let y
  function begin(title) {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = 'black'
    ctx.font = 'bold 32px sans-serif'
    ctx.fillText(title, 80, 100)
    ctx.font = '22px monospace'
    ctx.fillText('ClaimKit   /   ' + (pages.length + 1), 80, 1620)
    y = 172
  }
  async function finish() {
    const page = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95))
    if (!page) throw Error('Page encoding failed')
    pages.push(page)
  }
  async function write(text) {
    for (const line of text.split('\n')) {
      let row = ''
      for (const char of [...line, '\n']) {
        if (char === '\n' || ctx.measureText(row + char).width > 1030) {
          if (y > 1540) {
            await finish()
            begin('Continued')
          }
          ctx.fillText(row, 80, y)
          y += 34
          row = ''
        }
        row += char
      }
    }
  }
  begin('Complaint letter')
  if (recipient) await write('To: ' + recipient)
  await write(draft.subject + '\n\n' + draft.emailDraft)
  await finish()
  begin('Case summary and timeline')
  await write(company + ' / ' + issue + '\n')
  for (const event of timeline) {
    const doc = documents.find(item => item.id === event.sourceDocId)
    await write(doc && event.verified ? event.date + '   ' + event.label + ' [' + doc.filename + ']'
      : 'Unverified event — user confirmation required')
  }
  if (!timeline.length) await write('No confirmed dates.')
  await write('\nEvidence index')
  const index = documents.map((doc, i) => {
    let label = ''
    for (let n = i + 1; n; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(65 + (n - 1) % 26) + label
    return 'Annexure ' + label + ' — ' + doc.filename
  })
  for (const entry of index) await write(entry)
  await finish()
  for (const [i, doc] of documents.entries()) {
    const image = new Image()
    image.src = doc.previewUrl
    await image.decode()
    begin('Evidence')
    await write(index[i])
    const scale = Math.min(1030 / image.width, (1540 - y) / image.height)
    ctx.drawImage(image, 80, y, image.width * scale, image.height * scale)
    await finish()
  }
  const link = document.createElement('a')
  link.download = 'ClaimKit-case.pdf'
  link.href = URL.createObjectURL(await pdf(pages))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
