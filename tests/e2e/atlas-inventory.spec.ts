import { test } from '@playwright/test'
import assert from 'node:assert/strict'
import { extractWikiEntries, groupOccurrences, matchLabels } from '../../scripts/atlas/wiki-inventory.mjs'

test('inventory retains table sports, nested variants and inline aliases without navigation',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false})
  try {
    const page=await context.newPage()
    await page.route('**/*',r=>r.abort())
    await page.setContent(`<div class="mw-parser-output"><h2>Ball games</h2>
      <table class="sidebar"><tr><td><ul><li>Navigation</li></ul></td></tr></table>
      <h3>Bat-and-ball</h3><table><tr><td><ul>
      <li><a title="Cricket" href="https://en.wikipedia.org/wiki/Cricket">Cricket</a><ul><li>Short format</li></ul></li>
      <li><a title="Baseball" href="/wiki/Baseball">Baseball</a></li></ul></td></tr></table>
      <h2>Other</h2><ul><li><a title="Cricket" href="./Cricket">Cricket</a></li>
      <li><a title="Dragon dance" href="/wiki/Dragon_dance">Dragon dance</a> and <a title="Lion dance" href="/wiki/Lion_dance">Lion dance</a></li></ul>
      <h2>See also</h2><ul><li>Outside scope</li></ul></div>`)
    const out=await page.evaluate(extractWikiEntries)
    assert.equal(out.occurrences.length,5)
    assert.deepEqual(out.occurrences[1].listParents,['Cricket'])
    assert.deepEqual(out.occurrences[2].sectionPath,['Ball games','Bat-and-ball'])
    assert.equal(out.occurrences[4].links.length,2)
    const grouped=groupOccurrences(out.occurrences)
    assert.equal(grouped.length,4)
    assert.equal(grouped.find(c=>c.articleTitle==='Cricket').occurrences.length,2)
    assert.equal(matchLabels([{label:'Lion dance'}],grouped)[0].wikiCandidateIds.length,1)
    assert.ok(grouped.every(c=>c.canonicalSportId===null&&!c.importEligible))
  }finally{await context.close()}
})
