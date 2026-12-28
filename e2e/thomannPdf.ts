// Vymyslené doklady v rozložení, ktoré import číta. Tovar, kódy, ceny aj čísla sú vymyslené.

type Line = { code: string; name: string; quantity: number; price: number }
type Document = { number: string; date: string; lines: Line[]; discount?: number; creditFor?: string }

const amount = (value: number) => value.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d),)/g, '.')

function documentLines({ number, date, lines, discount = 0, creditFor }: Document) {
  const goods = lines.reduce((sum, line) => sum + line.quantity * line.price, 0)
  return [
    `${creditFor ? 'Credit Note' : 'Invoice'} Nr.: ${number}`,
    'Thomann GmbH, Vzorova 1',
    `Date: ${date.split('-').reverse().join('.')}`,
    'Pos. Article Amount Unit Unit Price Total Price',
    ...lines.flatMap((line, index) => [
      `${String(index + 1).padStart(3, '0')}.00 ${line.code} ${line.quantity} piece ${amount(line.price)} EUR ${amount(line.quantity * line.price)} EUR`,
      line.name,
    ]),
    ...(creditFor ? [`You will receive a credit note for the returned item from invoice ${creditFor} .`] : []),
    `Value of goods: ${amount(goods)} EUR`,
    ...(discount ? [`Value of goods for discount: ${amount(goods)} EUR`, `2,00 % Discount: - ${amount(discount)} EUR`, `Sub-total: ${amount(goods - discount)} EUR`] : []),
    'Method of payment:',
    `Open invoice ${amount(goods - discount)} EUR`,
  ]
}

/** Najjednoduchšie PDF: jedna strana, každý riadok textu na svojom mieste. */
export function thomannPdf(document: Document): Buffer {
  const escape = (text: string) => text.replace(/[\\()]/g, '\\$&')
  const text = documentLines(document).map((line, index) => `BT /F1 10 Tf 40 ${800 - index * 16} Td (${escape(line)}) Tj ET`).join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((body, index) => {
    const offset = pdf.length
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`
    return String(offset).padStart(10, '0')
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${offset} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}
