const MAP={elephant:0,"wild boar":1,boar:1,deer:2,nilgai:2,monkey:3,cow:4,buffalo:4,sheep:5,goat:5,dog:6,fox:6,cat:6,bird:7,person:8,car:8,truck:8,motorcycle:8};
const specie=n=>SP[MAP[n.toLowerCase()]]?{...SP[MAP[n.toLowerCase()]],n:n[0].toUpperCase()+n.slice(1)}:{n:n[0].toUpperCase()+n.slice(1),i:"🐾",h:1,s:6,d:"Siren and flood-light"};
let file=null,lastId=0;
$("file").addEventListener("change",e=>file=e.target.files[0],true);
function render(data,dist){
  bg();
  const k=img?Math.max(W/img.width,H/img.height):1,dx=img?(W-img.width*k)/2:0,dy=img?(H-img.height*k)/2:0,buf=+$("buf").value||0;
  const res=data.detections.map((d,j)=>{
    const s=specie(d.species),[x1,y1,x2,y2]=d.box,x=x1*k+dx,y=y1*k+dy,bw=(x2-x1)*k,bh=(y2-y1)*k;
    const m=dist!=null&&j===0?dist/100:F*s.h/bh;
    const [la,lo]=dest(NODE.lat,NODE.lon,NODE.head+((x+bw/2)-W/2)/W*HF,m),ins=inFence(la,lo,buf);
    cx.strokeStyle=ins?"#ff5a4a":"#3ecf7a";cx.lineWidth=3;cx.strokeRect(x,y,bw,bh);
    cx.fillStyle=cx.strokeStyle;cx.font="bold 14px system-ui";cx.fillText(`${s.n} ${d.conf.toFixed(2)}`,x+4,Math.max(14,y-5));
    return{s,conf:d.conf,id:j+1,dist:m,la,lo,ins}});
  show(res)}
window.runDetect=async()=>{
  if(!file){toast("Mundu image upload cheyandi");return}
  const fd=new FormData();fd.append("image",file);$("status").textContent="YOLOv8m processing…";
  try{const r=await fetch("/api/detect?conf="+$("thr").value,{method:"POST",headers:{"X-Token":$("tok").value},body:fd});
    if(!r.ok)throw new Error(r.status);render(await r.json(),null)}
  catch(e){$("status").textContent="Detection failed: "+e.message}};
window.ping=async()=>{try{await fetch("/api/latest");toast("Server online")}catch(e){toast("Server offline")}};
async function poll(){
  try{const {latest:l,sensor:s,cam,alarm}=await(await fetch("/api/latest")).json();
    hardware(s,cam,alarm);
    $("lat").textContent=s?(s.age<10?`PIR ${s.pir?"motion":"idle"} · ${s.distance_cm??"--"} cm`:"Node offline"):"No node";
    $("lat").previousElementSibling.textContent="Live sensor";
    if(l&&l.id!==lastId){const im=new Image();im.onload=()=>{img=im;file=null;lastId=l.id;render(l,l.distance_cm)};im.src="/api/frame.jpg?"+l.id}
  }catch(e){}
  setTimeout(poll,2000)}
window.refreshTel=()=>{};
poll();

function card(id,cls,text){const e=$(id);e.className="card hw "+cls;e.querySelector(".big").textContent=text}
function hardware(s,cam,alarm){
  const up=!!s&&s.age<10,cm=up?s.distance_cm:null;
  card("h-esp",up?"on":"",up?"Online":"Offline");
  card("h-cam",cam?"on":"",cam?"Online":"Offline");
  card("h-pir",up?(s.pir?"hit":"on"):"",up?(s.pir?"Motion!":"Clear"):"--");
  card("h-us",cm!=null?"on":"",cm!=null?cm+" cm":"--");
  $("h-us").querySelector(".bar i").style.width=cm!=null?Math.min(100,cm/4)+"%":"0";
  $("hwmsg").textContent=alarm?"🚨 Animal detected, buzzer ON":up?"System monitoring the field":"Power on the ESP32 boards to connect";
}
