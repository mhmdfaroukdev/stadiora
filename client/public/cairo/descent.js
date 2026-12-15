let enter;export const approach=new Promise(resolve=>enter=resolve)
const cover=document.createElement('div')
cover.id='descent'
cover.innerHTML=`<style>
#descent{position:fixed;inset:0;background:#040406;color:white;z-index:99999;display:grid;place-items:center;overflow:hidden;direction:ltr;font:600 12px Arial;letter-spacing:4px}
#descent video{position:absolute;width:100%;height:100%;object-fit:cover}
#descent:after{content:"";position:absolute;inset:0;background:linear-gradient(#01071777,transparent 22%,transparent 66%,#00091bec);pointer-events:none}
#descent footer{position:absolute;bottom:8%;z-index:2;text-align:center;text-shadow:0 2px 12px #000}
#descent strong{display:block;font:500 clamp(24px,4vw,48px) Georgia;letter-spacing:6px;margin:10px 0}
#descent small{color:#ffdf9e;font-size:10px;letter-spacing:3px}
#descent i{display:block;width:200px;background:#ffffff36;margin:17px auto;height:2px}
#descent b{display:block;height:100%;background:#ffd895;box-shadow:0 0 9px #ffa134;transform-origin:left;transform:scaleX(0)}
#descent aside{position:absolute;border:1px solid white;border-radius:50%;width:38px;height:38px;display:grid;place-items:center;box-shadow:0 0 20px #0004;background:#0003}
#descent aside[hidden]{display:none}
#descent aside:before{content:'';border:2px solid white;background:#ffb334;border-radius:50%;width:6px;height:6px}
#descent aside:after{content:'';position:absolute;inset:0;border:1px solid white;border-radius:50%;animation:ping360 .85s infinite}
@keyframes ping360{to{transform:scale(2.4);opacity:0}}
@media(max-aspect-ratio:1/1){#descent video{height:116vw;mask-image:linear-gradient(transparent,#000 13%,#000 87%,transparent)}}
</style><video muted playsinline poster="orbit.webp"></video><aside hidden></aside><footer><small>STADIUM 360 • LIVE</small><strong>EARTH</strong><span>ORBIT</span><i><b></b></i></footer>`
document.body.append(cover)
const video=cover.querySelector('video'),pin=cover.querySelector('aside'),title=cover.querySelector('strong'),info=cover.querySelector('span')
const loader=document.getElementById('loading')
let landed=false,ready=false,finished=false
function finish(){
 if(finished||!landed||!ready)return
 finished=true
 observer.disconnect()
 const duration=660
 cover.animate([{transform:'scale(1)'},{transform:'scale(1.85) rotate(-4deg)',opacity:.95,filter:'brightness(1.55) blur(5px)',offset:.43},{transform:'scale(3)',opacity:0}],{duration,fill:'forwards'}).finished.then(()=>cover.remove())
 document.querySelector('#stage').animate([{transform:'scale(.79) rotate(6deg)',filter:'blur(7px)'},{transform:'scale(1.09)',offset:.68},{transform:'scale(1)',filter:'blur(0px)'}],{duration:860,easing:'ease-out'})
}
const observer=new MutationObserver(()=>{ready=loader.classList.contains('is-done');finish()})
observer.observe(loader,{attributes:true,attributeFilter:['class']})
function track(){
 const t=video.currentTime
 cover.querySelector('b').style.transform='scaleX('+Math.min(1,t/3.6)+')'
 if(t>=1.92){
 const city=t>=3.07
 title.textContent=city?'CAIRO':'EGYPT'
 info.textContent=city?'30.069° N  ·  31.304° E':'مصر'
 pin.hidden=t<3.46
 if(innerWidth<innerHeight)video.style.transform='scale('+(1+Math.min(1,(t-1.92)/1.5)*Math.max(0,innerHeight/innerWidth-.86))+')'
 }
 if(!landed)requestAnimationFrame(track)
}
function arrived(){
 if(landed)return
 landed=true
 enter()
 title.textContent='CAIRO';info.textContent='استاد القاهرة الدولي'
 video.animate([{transform:getComputedStyle(video).transform},{transform:(video.style.transform||"")+" scale(1.35)"}],{duration:12000,fill:"forwards"})
 finish()
}
video.muted=true
video.onended=video.onerror=arrived
video.src='orbit.mp4'
video.play().catch(arrived)
requestAnimationFrame(track)
setTimeout(arrived,6500)
