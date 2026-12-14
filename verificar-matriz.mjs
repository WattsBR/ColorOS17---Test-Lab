import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const literal = html.split('const tests=')[1].split('</script>')[0].trim().replace(/;$/, '')
const casos = JSON.parse(literal)
assert.equal(casos.length, 39)
assert.equal(new Set(casos.map(c => c[0])).size, 39)
assert.equal(createHash('sha256').update(literal).digest('hex'), '3f4b1b63a6d2700981ab7ee0cc4613141cd53b3fbc1fd747d98db7a9ce48b0b5')
console.log('39 casos idênticos à matriz do ZIP de referência')
