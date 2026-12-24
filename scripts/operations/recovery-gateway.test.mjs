import { describe,it,expect,vi,afterEach } from 'vitest'
import gateway,{checkRecovery,latestDailyArchive} from './recovery-gateway.mjs'
const env={UPLOAD_TOKEN:'upload-only',RESTORE_TOKEN:'restore-only',ALERT_TOKEN:'alert-only'}
afterEach(()=>vi.unstubAllGlobals())
describe('private recovery gateway',()=>{
 it('repairs an interrupted Monday archive set by copying ciphertext without overwriting',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-21T12:00:00Z'))
  try{
   const put=vi.fn().mockResolvedValue({size:100})
   const bucket={head:vi.fn().mockResolvedValueOnce({size:100}).mockResolvedValueOnce(null),
    get:vi.fn().mockResolvedValue({size:100,body:'ciphertext',customMetadata:{sha256:'a'.repeat(64)}}),put}
   const request=new Request('https://test/repair-set',{method:'POST',headers:{Authorization:'Bearer upload-only'}})
   expect((await gateway.fetch(request,{...env,RECOVERY:bucket})).status).toBe(200)
   expect(put.mock.calls[0][0]).toBe('weekly/2026-12-21.slb')
   expect(put.mock.calls[0][2].onlyIf).toEqual({etagDoesNotMatch:'*'})
  }finally{vi.useRealTimers()}
 })
 it('checks every listing page before deciding that backups are overdue',async()=>{
  const now=new Date(),old=new Date(now.getTime()-48*3600000)
  const list=vi.fn().mockResolvedValueOnce({objects:[{key:'daily/old.slb',uploaded:old}],truncated:true,cursor:'next'})
    .mockResolvedValueOnce({objects:[{key:'daily/new.slb',uploaded:now}],truncated:false})
  expect((await latestDailyArchive({list})).uploaded).toEqual(now)
  expect(list.mock.calls[1][0].cursor).toBe('next')
 })
 it('fails a broken listing instead of reporting a false stale archive',async()=>{
  await expect(latestDailyArchive({list:async()=>({objects:[],truncated:true})})).rejects.toThrow('cursor')
 })
 it('rejects unauthenticated reads and upload-token downloads',async()=>{
  expect((await gateway.fetch(new Request('https://test/daily/2026-12-13.slb'),env)).status).toBe(401)
  expect((await gateway.fetch(new Request('https://test/daily/2026-12-13.slb',{headers:{Authorization:'Bearer upload-only'}}),env)).status).toBe(405)
 })
 it('does not allow deletion or restore-token uploads',async()=>{
  expect((await gateway.fetch(new Request('https://test/daily/2026-12-13.slb',{method:'DELETE',headers:{Authorization:'Bearer upload-only'}}),env)).status).toBe(405)
  expect((await gateway.fetch(new Request('https://test/daily/2026-12-13.slb',{method:'PUT',headers:{Authorization:'Bearer restore-only'}}),env)).status).toBe(405)
 })
 it('requires bounded archives with a checksum before writing',async()=>{
  const put=vi.fn(),bindings={...env,RECOVERY:{put}}
  const r=await gateway.fetch(new Request('https://test/daily/2026-12-13.slb',{method:'PUT',headers:{Authorization:'Bearer upload-only','Content-Length':String(65*1024*1024),'X-Archive-SHA256':'a'.repeat(64)}}),bindings)
  expect(r.status).toBe(400);expect(put).not.toHaveBeenCalled()
 })
 it('treats archives older than 26 hours as overdue',async()=>{
  const now=Date.UTC(2026,11,13,12),fetch=vi.fn().mockResolvedValue(Response.json({sent:true}))
  vi.stubGlobal('fetch',fetch)
  const result=await checkRecovery({...env,RECOVERY:{list:async()=>({objects:[{key:'daily/2026-12-12.slb',uploaded:new Date(now-27*3600000)}]})}},now)
  expect(result.healthy).toBe(false);expect(JSON.parse(fetch.mock.calls[0][1].body).reason).toBe('backup_stale')
 })
 it('reports an empty bucket as overdue and a recent archive as recovered',async()=>{
  const fetch=vi.fn().mockImplementation(async()=>Response.json({sent:false,suppressed:true}))
  vi.stubGlobal('fetch',fetch)
  expect((await checkRecovery({...env,RECOVERY:{list:async()=>({objects:[]})}})).healthy).toBe(false)
  expect((await checkRecovery({...env,RECOVERY:{list:async()=>({objects:[{key:'daily/today.slb',uploaded:new Date()}]})}})).healthy).toBe(true)
  expect(JSON.parse(fetch.mock.calls[1][1].body).reason).toBe('backup_recovered')
 })
})
