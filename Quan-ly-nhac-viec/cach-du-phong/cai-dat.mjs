// Đưa thư mục dua-len-netlify lên Netlify bằng công cụ dòng lệnh chính thức. Chạy lại để cập nhật.
import {existsSync,readFileSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url)),web=join(dir,'..','dua-len-netlify'),node=process.execPath,win=process.platform==='win32',VER='27.33.0';
const stop=m=>{console.log('\n'+m+'\nHãy chụp màn hình này và gửi lại để được giúp.');process.exit(1)};
if(!existsSync(join(web,'netlify.toml')))stop('Không thấy thư mục dua-len-netlify bên cạnh thư mục này.');
const cli=process.env.NV_NETLIFY||join(dir,'cong-cu','node_modules','netlify-cli','bin','run.js');
if(!existsSync(cli)){console.log('Bước 1/3: tải công cụ Netlify (có thể mất vài phút)...');const npm=join(dirname(node),'node_modules','npm','bin','npm-cli.js'),a=['install','--prefix',join(dir,'cong-cu'),'--no-audit','--no-fund','--loglevel=error','netlify-cli@'+VER];
 const r=existsSync(npm)?spawnSync(node,[npm,...a],{stdio:'inherit'}):spawnSync('npm',a,{stdio:'inherit',shell:win});if(r.status!==0||!existsSync(cli))stop('Chưa tải được công cụ. Hãy kiểm tra mạng Internet.')}
const nl=a=>spawnSync(node,[cli,...a],{stdio:'inherit',cwd:web}).status===0;
console.log('\nBước 2/3: đăng nhập Netlify. Trình duyệt sẽ mở ra, hãy bấm Authorize.');if(!nl(['login']))stop('Chưa đăng nhập được Netlify.');
console.log('\nBước 3/3: đưa trang lên mạng...');const linked=()=>{try{return !!JSON.parse(readFileSync(join(web,'.netlify','state.json'),'utf8')).siteId}catch{return false}};
const name='nhacviec-'+Array.from({length:7},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random()*31)]).join('');
if(!nl(['deploy','--prod',...(linked()?[]:['--site-name',name])]))stop('Chưa đưa được trang lên mạng.');
console.log('\n=== XONG ===\nĐịa chỉ trang nằm ở dòng Production URL phía trên. Làm tiếp bước 2 trong tệp HUONG-DAN.txt.\n');
