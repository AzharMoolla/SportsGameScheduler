import { describe,it,expect,vi,afterEach } from 'vitest'
import gateway,{checkRecovery} from './recovery-gateway.mjs'
const env={UPLOAD_TOKEN:'upload-only',RESTORE_TOKEN:'restore-only',ALERT_TOKEN:'alert-only'}
afterEach(()=>vi.unstubAllGlobals())
describe('private recovery gateway',()=>{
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
