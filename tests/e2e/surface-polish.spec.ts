import { expect, test } from '@playwright/test'

test('setup keeps all choices and actions reachable on a short phone', async ({page}) => {
  await page.setViewportSize({width:320,height:568})
  await page.goto('/')
  const modal = page.getByRole('dialog', {name:'Welcome to Silbo Sports'})
  await expect(modal).toBeVisible()
  const choice = modal.getByRole('button',{name:'American Football'})
  await choice.click()
  await expect(choice).toHaveAttribute('aria-pressed','true')
  await expect(modal.getByRole('button',{name:/Next/})).toBeInViewport()
  expect(await modal.locator('.setup-sports span:not(.programme-art)').evaluateAll(els => els.every(n => n.scrollWidth <= n.clientWidth + 1))).toBeTruthy()
  await page.keyboard.press('Escape')
  await expect(modal).toBeHidden()
})

test('club and league pages retain full names and calendar dates on narrow screens', async ({page}) => {
  const id = '22222222-2222-4222-8222-222222222222'
  const name = 'International Indoor Athletics Championship'
  const sports = {key:'athletics'}
  await page.setViewportSize({width:320,height:740})
  await page.addInitScript(()=>localStorage.setItem('mp.onboarded','1'))
  await page.route('**/rest/v1/**',route=>{
    const path = new URL(route.request().url()).pathname
    const entity = {id, name, sports, kind:'team', country:'Canada', is_public:true}
    const event = {id, title:'Indoor meeting · Qualifying session', starts_at:'2027-02-02T00:00:00Z', starts_at_tbd:true,
      status:'scheduled', sports, league_id:id, leagues:entity, metadata:{}, version:1}
    const rows = /\/(leagues|competitors)$/.test(path) ? [entity] : path.endsWith('/events') ? [event] :
      path.endsWith('/event_competitors') ? [{event_id:id}] : []
    return route.fulfill({json:rows})
  })
  for(const category of ['teams','leagues']){
    await page.goto('/'+category+'/'+id)
    await expect(page.getByRole('heading',{name,exact:true})).toBeVisible()
    await expect(page.locator('.entity-fixture').first()).toContainText('February 2, 2027')
    const follow = page.getByRole('button',{name:'Follow',exact:true})
    await follow.click()
    await expect(page.getByRole('button',{name:'Following',exact:true})).toHaveAttribute('aria-pressed','true')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
  }
})

test('empty state links keep a paper background and a single focus target', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('mp.onboarded','1'))
  await page.goto('/account')
  const action = page.getByRole('link',{name:'Export your schedule'})
  await expect(action).toHaveCSS('background-color','rgb(255, 242, 215)')
  await action.hover()
  await expect(action).toHaveCSS('color','rgb(18, 75, 55)')
  await expect(action).toHaveCSS('background-color','rgb(255, 242, 215)')
  await expect(action.locator('button')).toHaveCount(0)
})
