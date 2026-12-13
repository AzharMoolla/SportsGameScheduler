// Preparation only: emits reviewed DML, never connects or publishes by itself.
import {readFileSync} from 'node:fs'
const files=[['calendar-download-or-subscribe.md',null],['race-weekend-local-times.md','motorsport'],['fight-card-start-times.md','combat_sports']]
const literal=value=>value===null?'null':"'"+value.replaceAll("'","''")+"'"
const rows=files.map(([file,sport])=>{
 const source=readFileSync(`marketing/evergreen-guides/${file}`,'utf8')
 const match=source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
 if(!match)throw Error('Guide frontmatter missing')
 const meta=Object.fromEntries([...match[1].matchAll(/^([a-z_]+): (.*)$/gm)].map(m=>[m[1],m[2].trim()]))
 if(!/^[a-z0-9-]+$/.test(meta.slug)||meta.status!=='draft')throw Error('Expected reviewed draft')
 let body=match[2].trim().replace('Select individual sessions or add the weekend, then review the result','Select the individual sessions you want to follow, then review the result')
 if(!sport)body+='\n\n## Calendar app instructions\n\nFor app-specific setup, read [Google Calendar: subscribe from a URL](https://support.google.com/calendar/answer/37100) or [Apple Calendar: subscribe and choose auto-refresh](https://support.apple.com/en-ca/guide/calendar/icl1022/mac). Refresh controls and timing depend on the calendar app.'
 return `(${[meta.slug,meta.title,meta.seo_description,body,sport,meta.seo_description].map(literal).join(',')},'Silbo Sports','published',now())`
})
process.stdout.write(`begin; insert into public.blog_posts(slug,title,dek,body_markdown,sport_key,seo_description,author,status,published_at) values ${rows.join(',\n')} on conflict(slug) do nothing; select slug,title,status,published_at from public.blog_posts where slug in ('sports-calendar-download-or-subscribe','race-weekend-local-times','fight-card-start-versus-main-event'); commit;`)
