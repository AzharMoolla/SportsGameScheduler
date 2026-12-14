import { expect, test } from '@playwright/test'

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const identity = { discord_user_id: '999900000000000001', display_name: 'Silbo QA' }
test.beforeEach(async ({ page }) => {
  await page.addInitScript(id => {
    localStorage.setItem('mp.onboarded','1')
    localStorage.setItem('sb-bgbkqxdsjnbsizwkslsr-auth-token',JSON.stringify({access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user:{id,email:'fan@example.test',aud:'authenticated',role:'authenticated'}}))
  }, id)
  await page.route('**/auth/v1/**',route => route.fulfill({json:{id,email:'fan@example.test'}}))
  await page.route('**/rest/v1/**',route => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1)
    return route.fulfill({json:name==='my_fan_access' ? true : name==='my_discord_link' ? null : name==='preview_discord_link' ? identity : []})
  })
})

test('requires an explicit approval and explains the Discord confirmation step', async ({page}) => {
  let approved = 0
  await page.route('**/rpc/request_discord_link',route => { approved++; return route.fulfill({status:204}) })
  await page.goto(`/account#discord=${'a'.repeat(48)}`)
  await expect(page.getByText('Silbo QA',{exact:true})).toBeVisible()
  expect(approved).toBe(0)
  await page.getByRole('button',{name:'Approve account link'}).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status').filter({hasText:'Return to Discord'})).toBeVisible()
  expect(approved).toBe(1)
  expect(new URL(page.url()).hash).toBe('#discord')
  await expect(page.getByRole('button',{name:'Disconnect Discord'})).toHaveCount(0)
})

test('expired challenges cannot be approved and a linked user can disconnect', async ({page}) => {
  await page.route('**/rpc/preview_discord_link',route=>route.fulfill({status:400,json:{message:'Expired'}}))
  await page.goto(`/account#discord=${'b'.repeat(48)}`)
  await expect(page.getByRole('alert').filter({hasText:'expired'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Approve account link'})).toHaveCount(0)
  await page.route('**/rpc/my_discord_link',route=>route.fulfill({json:identity}))
  await page.route('**/rpc/disconnect_my_discord',route=>route.fulfill({status:204}))
  await page.goto('/account#discord')
  await page.getByRole('button',{name:'Disconnect Discord'}).click()
  await expect(page.getByRole('status').filter({hasText:'subscription is unchanged'})).toBeVisible()
})

test('public Discord setup has a real installation link, account management and accurate feature limits', async ({page}) => {
  await page.goto('/discord')
  await expect(page.getByRole('heading',{name:'Your sports. In your Discord.'})).toBeVisible()
  const install = page.getByRole('link',{name:'Add to Discord',exact:true})
  await expect(install).toHaveAttribute('href','https://discord.com/oauth2/authorize?client_id=1581876025359601876')
  await expect(install).toHaveAttribute('rel','noopener noreferrer')
  await expect(page.getByRole('link',{name:'Manage your connection'})).toHaveAttribute('href','/account#discord')
  await page.getByText('Where are my settings?',{exact:true}).click()
  await expect(page.getByText(/Server Settings → Integrations/)).toBeVisible()
  await page.getByText('Can the bot read our conversations or post reminders?',{exact:true}).click()
  await expect(page.getByText(/Discord reminders and server-wide feeds are not available yet/)).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Footer navigation'}).getByRole('link',{name:'Silbo for Discord'})).toHaveAttribute('href','/discord')
})
