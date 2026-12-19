// FarsiNest aggregate measurement: counts only, no personal or form data.
(function(){
var EP="https://farsinest-ai.irangamal.workers.dev/event";
function page(){var p=location.pathname.replace(/^.*ca-persian-realtors\/?/,"").replace(/\.html$/,"").replace(/\/$/,"");return p||"home";}
function send(e){try{var b=JSON.stringify({e:e,p:page()});if(navigator.sendBeacon){navigator.sendBeacon(EP,new Blob([b],{type:"text/plain"}));}else{fetch(EP,{method:"POST",headers:{"Content-Type":"text/plain"},body:b,keepalive:true});}}catch(_){}}
window.fnEvent=send;
send("page_view");
if(location.pathname.indexOf("/advisors/")>-1)send("profile_view");
var calcUsed=false;
document.addEventListener("input",function(ev){if(location.pathname.indexOf("calculator")>-1&&!calcUsed){calcUsed=true;send("calculator_use");}},true);
document.addEventListener("click",function(ev){
 var a=ev.target.closest("a,button");if(!a)return;
 var href=a.getAttribute&&a.getAttribute("href")||"";var txt=(a.textContent||"").trim();
 if(/wa\.me|tel:|mailto:/.test(href))send("contact_click");
 if(a.id==="fn-brief-cta"||/درخواست مشاوره فارسی|Request a consultation/.test(txt))send("brief_open");
 if(/کپی|Copy/.test(txt)&&document.getElementById("fn-brief"))send("brief_copy");
 if(/wa\.me/.test(href)&&document.getElementById("fn-brief")&&a.closest("#fn-brief"))send("brief_whatsapp");
 if(/مشاهده خلاصه|پیش‌نمایش|Preview|Show summary/.test(txt))send("brief_complete");
 if(/بپرسید|Ask/.test(txt)&&a.closest("#ai"))send("ai_use");
 if(location.pathname.indexOf("calculator")>-1&&/محاسبه|Calculate/.test(txt))send("calculator_complete");
},true);
var obs=new MutationObserver(function(){var r=document.querySelector("[data-calc-result],.calc-result,#result");if(r&&r.textContent.trim().length>3&&location.pathname.indexOf("calculator")>-1){send("calculator_complete");obs.disconnect();}});
obs.observe(document.documentElement,{childList:true,subtree:true});
})();
