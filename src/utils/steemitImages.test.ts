// Run: npx tsx src/utils/steemitImages.test.ts
import assert from 'node:assert/strict'
import { rewriteSteemitImagesUrl } from './steemitImages'
import { legacyIpfsImageProxyFn } from './ipfsImageProxy'
import { formatThumbnailUrl } from './thumbnail'
import { createHiveRenderer } from './safeHiveRenderer'

const PEAKD = 'https://files.peakd.com/file/peakd-hive/jlphotographyart/EoAbjVZoaZr4xz8WAqjd6ndbbLwe3ncYjS9sJd3Kmp5VXHupwmnAcJqu91GiVZ9bwoK.JPG'

// Size form and /p/ form: host swapped, path untouched.
assert.equal(rewriteSteemitImagesUrl(`https://steemitimages.com/128x256/${PEAKD}`), `https://images.hive.blog/128x256/${PEAKD}`)
assert.equal(rewriteSteemitImagesUrl('https://steemitimages.com/p/2FFvzA2zeq?format=match'), 'https://images.hive.blog/p/2FFvzA2zeq?format=match')
assert.equal(rewriteSteemitImagesUrl(`https://cdn.steemitimages.com/640x0/${PEAKD}`), `https://images.hive.blog/640x0/${PEAKD}`)
// Direct uploads still load from steemitimages: unchanged.
assert.equal(rewriteSteemitImagesUrl('https://cdn.steemitimages.com/DQmRrz/circle.png'), 'https://cdn.steemitimages.com/DQmRrz/circle.png')
assert.equal(rewriteSteemitImagesUrl('https://steemitimages.com/DQmRrz/circle.png'), 'https://steemitimages.com/DQmRrz/circle.png')
// <…> around the inner URL (raw or encoded) is dropped.
assert.equal(rewriteSteemitImagesUrl('https://steemitimages.com/128x256/<https://i.scdn.co/image/ab67>'), 'https://images.hive.blog/128x256/https://i.scdn.co/image/ab67')
assert.equal(rewriteSteemitImagesUrl('https://steemitimages.com/128x256/%3Chttps://i.scdn.co/image/ab67%3E'), 'https://images.hive.blog/128x256/https://i.scdn.co/image/ab67')
// Other hosts and junk unchanged.
assert.equal(rewriteSteemitImagesUrl(PEAKD), PEAKD)
assert.equal(rewriteSteemitImagesUrl('https://images.hive.blog/0x0/https://steemitimages.com/x.png'), 'https://images.hive.blog/0x0/https://steemitimages.com/x.png')
assert.equal(rewriteSteemitImagesUrl('not a url'), 'not a url')
assert.equal(rewriteSteemitImagesUrl(''), '')

// Wired into the renderer's image function and the thumbnail formatter.
assert.equal(legacyIpfsImageProxyFn(`https://steemitimages.com/128x256/${PEAKD}`), `https://images.hive.blog/128x256/${PEAKD}`)
assert.equal(formatThumbnailUrl(`https://steemitimages.com/128x256/${PEAKD}`), `https://images.hive.blog/128x256/${PEAKD}`)
const html = createHiveRenderer({ imageProxyFn: legacyIpfsImageProxyFn })(`<img src="https://steemitimages.com/128x256/${PEAKD}">\n\n![a](https://steemitimages.com/p/2FFvzA2zeq)`)
assert.ok(!html.includes('steemitimages.com'), html)
assert.ok(html.includes(`https://images.hive.blog/128x256/${PEAKD}`), html)
// Nested images.hive.blog inner URL (the renderer skips its image function for these).
const NESTED = 'https://steemitimages.com/128x256/https://images.hive.blog/DQmaMPvWpnYmJYXkNStPyRUqbf3JcujU5deHUK2A8n5uzxV/1000358118.png'
const nestedHtml = createHiveRenderer({ imageProxyFn: legacyIpfsImageProxyFn })(`<center><a href="https://peakd.com/@a/b"><img src="${NESTED}" /></a></center>\n\n![x](https://steemitimages.com/128x256/<https://i.scdn.co/image/ab67>)`)
assert.ok(!nestedHtml.includes('steemitimages.com'), nestedHtml)
assert.ok(nestedHtml.includes('https://images.hive.blog/128x256/https://images.hive.blog/DQmaMPvWpnYmJYXkNStPyRUqbf3JcujU5deHUK2A8n5uzxV/1000358118.png'), nestedHtml)
// Direct steemitimages uploads in text stay.
assert.ok(createHiveRenderer()('![a](https://cdn.steemitimages.com/DQmRrz/circle.png)').includes('cdn.steemitimages.com/DQmRrz/circle.png'))
console.log('steemitImages tests passed')
