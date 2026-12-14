import {useEffect,useRef} from 'react'
function Lights(){
 const group=useRef<SVGGElement>(null)
 useEffect(()=>{
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const lamps=Array.from(group.current!.children)
 function blink(){
 if(motion.matches||document.hidden)return
 const lamp=lamps[Math.floor(Math.random()*lamps.length)]
 if(!lamp.getAnimations().length)lamp.animate([{opacity:0},{opacity:1},{opacity:0}],{duration:2700+Math.random()*1600,easing:'ease-in-out'})
 }
 blink()
 const timer=setInterval(blink,1150)
 return ()=>clearInterval(timer)
 },[])
 return <g ref={group}>{seq(42).map(i=><g key={i} opacity="0" transform={'translate('+(51+68*Math.floor(i/14)+8*(i%2))+' '+(23+16*Math.floor(i%14/2))+')'}>
 <circle r="6" fill={i%2?'#38bdf8':'#4ade80'} opacity=".32"/><circle r="3" fill="#ecffff"/></g>)}</g>
}
const seq=(n:number)=>Array.from({length:n},(_,i)=>i)
export function Landscape(){
 return <svg className="scene" viewBox="0 0 1440 500" role="img" aria-label="Windräder und Solarmodule versorgen einen Server vor Ort über eine grüne Leitung. Eine blaue Leitung transportiert die Daten nach rechts.">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stopColor="var(--bg)"/><stop offset=".68" stopColor="var(--sky)"/></linearGradient>
 <linearGradient id="field"><stop stopColor="#23684e"/><stop offset=".55" stopColor="#124038"/><stop offset="1" stopColor="#124354"/></linearGradient>
 <linearGradient id="metal"><stop stopColor="#85aeb4"/><stop offset=".5" stopColor="#c9e6db"/><stop offset=".51" stopColor="#f4fff8"/></linearGradient>
 <g id="fir"><path d="M0 0V-18" stroke="currentColor" strokeWidth="4"/><path stroke="#6ba68b" strokeOpacity=".55" strokeWidth="1.35" strokeLinejoin="round" fill="currentColor" d="M0 -63L-13 -32H-9L-17 -19H-11L-21 -6H21L11 -19H17L9 -32H13Z"/></g>
 <g id="panel"><path stroke="#789d98" strokeWidth="5" d="M16 0V24M90 0V24"/>
 <g transform="skewX(-22)"><rect y="-49" width="109" height="49" fill="#103653" stroke="#abd3dc" strokeWidth="3"/>
 <path stroke="#699bb1" strokeWidth="1.5" d="M0 -16H109M0 -32H109M18 -49V0M36 -49V0M54 -49V0M72 -49V0M90 -49V0"/>
 <path d="M8 -49H53L21 0H0V-28Z" fill="#91dcff" opacity=".14"/></g></g>
 <g id="rack"><rect width="66" height="123" rx="4" fill="#08191f" stroke="#6694a2" strokeWidth="2"/>
 {seq(7).map(i=><g key={i} transform={'translate(6 '+(7+i*16)+')'}><rect width="54" height="12" rx="2" fill="#214457"/><path d="M5 6H29" stroke="#081d29" strokeWidth="4"/><circle cx="40" cy="6" r="2" fill="#4ade80"/><circle cx="48" cy="6" r="2" fill="#38bdf8"/></g>)}</g>
 </defs>
 <path fill="url(#sky)" d="M0 0H1440V500H0Z"/>
 <g className="stars" fill="#d3fff6">{seq(76).filter(i=>Math.abs((i*397)%1440-720)>310).map(i=><circle key={i} cx={(i*397)%1440} cy={30+(i*i*31)%230} r={i%4===0?1.6:.85}/>)}</g>
 <circle cx="1231" cy="137" r="46" fill="var(--orb)"/><circle cx="1231" cy="137" r="61" fill="var(--orb)" opacity=".09"/>
 <g fill="var(--cloud)"><path d="M967 182q12 -15 39 -12a33 33 0 0163 -5q30 -2 41 17Z M1168 166q12 -12 32 -10q20 -31 48 -9q31 -1 44 19Z M399 207q10 -16 29 -15q22 -39 54 -4q24 0 40 19Z"/></g>
 <path fill="var(--far)" d="M0 202L98 235L234 204L413 280L562 240L710 282L898 211L968 238L1098 193L1170 223L1376 154L1440 168V500H0Z"/>
 <path fill="var(--mid)" d="M0 243Q166 191 398 265T758 301T1085 246T1440 213V500H0Z"/>
 {[[458,239,.39,63,26],[323,189,.68,-14,31],[157,135,1.03,20,37]].map(([x,y,size,angle,speed])=>
  <g key={x} transform={'translate('+x+' '+y+') scale('+size+')'} opacity={size<.4?.78:1}>
 <path d="M-3 0L-8 193H8L3 0Z" fill="var(--mast,url(#metal))"/>
 <g className="rotor" style={{animationDuration:speed+'s'}}>{[0,120,240].map(a=><path key={a} transform={'rotate('+(a+angle)+')'} fill="var(--blade,#e1f4eb)" stroke="var(--blade,#e1f4eb)" strokeWidth="1.5" d="M-3 0L-6 -26Q-5 -56 1 -117Q5 -114 5 -19L3 0Z"/>)}
 </g><circle r="8" fill="#91bfc2"/><circle r="5" fill="#fff"/></g>
 )}
 <path fill="url(#field)" d="M0 315Q263 283 545 342T999 336T1440 275V500H0Z"/>
 {seq(46).map(i=><use key={i} href="#fir" color={i%3?'#062523':'#092d29'} transform={'translate('+(i*79%1460)+' '+(350+Math.sin(i*79%1460/300-1)*35)+') scale('+(.21+(i%6)*.09)+')'}/>)}
 <path d="M0 366Q249 328 566 375Q777 401 982 352T1440 326V500H0Z" fill="#0e302d"/>
 {[0,1,2].map(i=><use key={i} href="#panel" transform={'translate('+(180+123*i)+' 372)'}/>)}
 <g transform="translate(839 238)">
 <path d="M-13 142H254V151H-13Z" fill="#53757b"/>
 <path fill="#28505f" stroke="#769da9" strokeWidth="2" d="M0 0H211L242 18V142H0Z"/>
 <path fill="#102c38" d="M211 0L242 18V142H211Z"/>
 {[0,1,2].map(i=><use key={i} href="#rack" x={5+i*68} y="10"/>)}
 <Lights/><path d="M217 36L235 45M217 43L235 52M217 50L235 59M217 57L235 66" stroke="#456579" strokeWidth="3"/>
 </g>
 {[[39,407,1.9],[95,406,1.22],[134,402,.72],[1280,405,1.15],[1347,400,2.25],[1407,396,1.46],[782,389,.94],[740,390,.54],[1155,390,1.04],[1200,390,.65],[577,394,.72]].map(([x,y,s])=><use key={x} href="#fir" transform={'translate('+x+' '+y+') scale('+s+')'} color="#081e20"/>)}
 <path fill="var(--bg)" d="M0 392Q280 378 511 400T908 399T1440 380V500H0Z"/>
 <g fill="none" stroke="var(--green)" strokeWidth="3"><path id="wire" d="M363 390v26q0 26 26 26h505q26 0 26 -26v-15"/><use href="#wire" strokeWidth="12" opacity=".09"/>
 {[363,920].map((x,i)=><circle key={x} cx={x} cy={i?401:390} r="5" fill="#09231b"/>)}</g>
 <g fill="none" stroke="var(--blue)" strokeWidth="3">
 <path id="dataWire" d="M1000 401v15q0 26 26 26h430"/><use href="#dataWire" opacity=".12" strokeWidth="12"/>
 <circle cx="1000" cy="401" r="5" fill="#06253c"/>
 <use href="#dataWire" className="pulse bits" stroke="#c6f4ff" strokeWidth="5" strokeDasharray="22 9 8 255"/>
 </g>
 <use href="#wire" className="pulse" fill="none" stroke="#adffcb" strokeWidth="5" strokeDasharray="32 850"/>
 </svg>
}

