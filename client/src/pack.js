// A4 pages with selectable text above a canvas for images and non-Latin scripts. Byte offsets include image data, not just PDF text.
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
  const kids = pages.map((_, i) => `${5 + 3 * i} 0 R`).join(' ')
  object(`/Type /Pages /Count ${pages.length} /Kids [${kids}]`)
  object('/Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding')
  object('/Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding')
  for (const { page, commands } of pages) {
    const id = offsets.length
    object(`/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Sheet ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R`)
    object('', new Blob(['q 595 0 0 842 0 0 cm /Sheet Do Q\n', commands]))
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
  let y, commands, heading
  // Standard PDF fonts accept WinAnsi. Preserve other scripts using the browser's text renderer.
  function draw(line, size = 22, bold = false) {
    const punctuation = { '—': 151, '–': 150, '’': 146, '‘': 145, '“': 147, '”': 148, '•': 149, '…': 133 }
    const codes = Array.from(line, ch => punctuation[ch] ?? ch.codePointAt(0))
    if (codes.some(code => code > 255 || code < 32)) {
      ctx.fillText(line, 80, y)
      return
    }
    const hex = codes.map(code => code.toString(16).padStart(2, '0')).join('')
    commands += 'BT /' + (bold ? 'F2' : 'F1') + ' ' + size / 2 + ' Tf 40 ' + (842 - y / 2) + ' Td <' + hex + '> Tj ET\n'
  }
  function begin(title, continued = false) {
    heading = title
    commands = '0.04 0.10 0.20 rg\n'
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#114fe4'
    ctx.fillRect(80, 124, 1030, 3)
    ctx.fillStyle = '#071734'
    y = 96
    draw(title + (continued ? ' (continued)' : ''), 34, true)
    y = 1616
    draw('ClaimKit    /    ' + (pages.length + 1), 19)
    y = 174
  }
  async function finish() {
    const page = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95))
    if (!page) throw Error('Page encoding failed')
    pages.push({ page, commands })
  }
  async function write(text) {
    for (const line of text.replaceAll('\r', '').split('\n')) {
      if (!line.trim()) { y += 16; continue }
      const bold = /^(Transaction details|Timeline|Requested resolution|Supporting records|Evidence index|Response dates|Subject:)/.test(line)
      ctx.font = (bold ? 'bold ' : '') + '22px Arial, sans-serif'
      const rows = []
      let row = ''
      for (const word of line.trim().split(/\s+/)) {
        const next = row ? row + ' ' + word : word
        if (ctx.measureText(next).width <= 1010) { row = next; continue }
        if (row) rows.push(row)
        row = word
        if (ctx.measureText(word).width > 1010) {
          row = ''
          for (const ch of word) {
            if (ctx.measureText(row + ch).width > 1010) { rows.push(row); row = '' }
            row += ch
          }
        }
      }
      rows.push(row)
      const reserve = 32 * (rows.length - 1 + Number(bold))
      if (y > 174 && y + reserve > 1540 && reserve <= 1366) {
        await finish()
        begin(heading, true)
      }
      for (const textRow of rows) {
        if (y > 1540) { await finish(); begin(heading, true) }
        draw(textRow, 22, bold)
        y += 32
      }
    }
  }
  begin('Complaint letter')
  if (recipient) await write('To: ' + recipient)
  await write('Subject: ' + draft.subject + '\n\n' + draft.emailDraft)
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
    if (y > 1340) { await finish(); begin('Evidence', true) }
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
