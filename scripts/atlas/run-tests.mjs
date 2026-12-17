import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
const files=readdirSync(import.meta.dirname).filter(file=>file.endsWith('.node-test.mjs')).sort().map(file=>resolve(import.meta.dirname,file))
if(!files.length)throw Error('No Atlas node tests found')
const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'})
if(result.error)throw result.error
process.exitCode=result.status??1
