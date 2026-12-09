// Vẽ biểu tượng "Vừa Đủ": nền xanh lá, cái bát trắng, chiếc lá non. Không cần thư viện.
const fs=require('fs'),zlib=require('zlib'),path=require('path');
function crc32(b){let t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}let x=0xFFFFFFFF;for(const v of b)x=t[(x^v)&255]^(x>>>8);return (x^0xFFFFFFFF)>>>0;}
function chunk(type,data){const l=Buffer.alloc(4);l.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type),data]);const c=Buffer.alloc(4);c.writeUInt32BE(crc32(td));return Buffer.concat([l,td,c]);}
function shade(u,v,round){ // u,v in 0..100
  const G1=[0x1d,0xb9,0x5f],G2=[0x0e,0x8a,0x44],W=[255,255,255],L=[0xb8,0xf0,0xc9];
  if(round && Math.hypot(u-50,v-50)>48) return null;
  const t=v/100; let col=G1.map((c,i)=>Math.round(c*(1-t)+G2[i]*t));
  // bát: nửa hình elip dưới, miệng bát ở y=52
  if(v>=52 && v<=78 && ((u-50)/30)**2+((v-52)/26)**2<=1) col=W;
  if(v>=50 && v<=54 && u>=17 && u<=83) col=W;
  if(v>78 && v<=82 && u>=40 && u<=60) col=W; // đế
  // lá: hình hạt đậu nghiêng phía trên bát
  const cx=55.5,cy=32.5,a=0.62, x=(u-cx)*Math.cos(a)-(v-cy)*Math.sin(a), y=(u-cx)*Math.sin(a)+(v-cy)*Math.cos(a);
  if((x/14)**2+(y/7)**2<=1) col=L;
  if(Math.abs(y)<0.6 && x>-12 && x<10) col=[0x7d,0xd6,0x9b];
  if(u>=43.5 && u<=46 && v>=39 && v<=51) col=L; // cuống
  return col;
}
function png(N,file,round,rgb){
  const raw=Buffer.alloc(N*(N*4+1)), SS=3;
  for(let y=0;y<N;y++){raw[y*(N*4+1)]=0;for(let x=0;x<N;x++){let r=0,g=0,b=0,a=0;
    for(let sy=0;sy<SS;sy++)for(let sx=0;sx<SS;sx++){const c=shade((x+(sx+.5)/SS)/N*100,(y+(sy+.5)/SS)/N*100,round);if(c){r+=c[0];g+=c[1];b+=c[2];a++;}}
    const o=y*(N*4+1)+1+x*4; if(a){raw[o]=r/a;raw[o+1]=g/a;raw[o+2]=b/a;} raw[o+3]=Math.round(a/(SS*SS)*255);}}
  let out=raw; if(rgb){ out=Buffer.alloc(N*(N*3+1)); for(let y=0;y<N;y++){ out[y*(N*3+1)]=0; for(let x=0;x<N;x++) for(let k=0;k<3;k++) out[y*(N*3+1)+1+x*3+k]=raw[y*(N*4+1)+1+x*4+k]; } }
  const h=Buffer.alloc(13);h.writeUInt32BE(N,0);h.writeUInt32BE(N,4);h[8]=8;h[9]=rgb?2:6;
  fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(out)),chunk('IEND',Buffer.alloc(0))]));
}
const d=process.argv[2];
png(180,path.join(d,'docs/apple-touch-icon.png'),false); png(192,path.join(d,'docs/icon-192.png'),true);
png(512,path.join(d,'docs/icon-512.png'),true); png(512,path.join(d,'docs/icon-maskable.png'),false);
fs.mkdirSync(path.join(d,'ios/App/Assets.xcassets/AppIcon.appiconset'),{recursive:true});
png(1024,path.join(d,'ios/App/Assets.xcassets/AppIcon.appiconset/icon-1024.png'),false,true);
for(const [n,s] of [['mdpi',48],['hdpi',72],['xhdpi',96],['xxhdpi',144],['xxxhdpi',192]]){ fs.mkdirSync(path.join(d,'android/res/mipmap-'+n),{recursive:true}); png(s,path.join(d,'android/res/mipmap-'+n+'/ic_launcher.png'),true); }
