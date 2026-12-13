import { test,expect } from '@playwright/test'
test('page metadata follows public navigation and keeps private schedules out of search',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('mp.onboarded','1'))
 await page.goto('/')
 await expect(page).toHaveTitle('Sports schedules in your local time | Silbo Sports')
 await page.goto('/my-schedule')
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex, nofollow')
 await page.getByRole('banner').getByRole('link',{name:'Silbo Sports',exact:true}).click()
 await expect(page).toHaveTitle('Sports schedules in your local time | Silbo Sports')
 await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://silbosports.com/')
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/index, follow/)
})
