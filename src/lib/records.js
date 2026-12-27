export function schoolDate(daysAgo = 0, now = Date.now()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' })
    .format(now - daysAgo * 86400000)
}

export function csvRow(row) {
  return row.map(cell => {
    const value = String(cell ?? '').replace(/^([\s]*[=+@-])/, "'$1")
    return '"' + value.replaceAll('"', '""') + '"'
  }).join(',')
}
