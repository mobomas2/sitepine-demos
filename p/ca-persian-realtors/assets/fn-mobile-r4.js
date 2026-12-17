/* FarsiNest mobile round 4 — unified hamburger on every page. */
(function(){
document.documentElement.classList.add('fn-r4-js');
var lang=document.documentElement.lang||'fa';
var nav=document.querySelector('nav.main');
if(nav){
  var links=nav.querySelector('.links');
  var b=nav.querySelector('.burger');
  if(!b){b=document.createElement('button');b.className='burger';b.type='button';b.textContent='☰';nav.insertBefore(b,nav.firstChild);}
  b.setAttribute('aria-label',lang==='en'?'Menu':'منو');
  if(links&&!links.id)links.id='fn-nav-links';
  if(links)b.setAttribute('aria-controls',links.id);
  function setOpen(open){
    if(!links)return;
    links.classList.toggle('open',open);
    b.setAttribute('aria-expanded',open?'true':'false');
    document.body.style.overflow=open?'hidden':'';
  }
  b.setAttribute('aria-expanded',links&&links.classList.contains('open')?'true':'false');
  b.onclick=function(){setOpen(!(links&&links.classList.contains('open')));};
  if(links)links.addEventListener('click',function(e){if(e.target.closest('a'))setOpen(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')setOpen(false);});
  document.addEventListener('click',function(e){if(links&&links.classList.contains('open')&&!nav.contains(e.target))setOpen(false);});
  window.addEventListener('resize',function(){if(window.innerWidth>820)setOpen(false);},{passive:true});
}
/* image fallback: never leave a broken-image glyph on weak networks */
document.querySelectorAll('img').forEach(function(img){
  function fail(){img.classList.add('fn-img-failed');}
  if(img.complete&&img.naturalWidth===0&&img.src)fail();
  img.addEventListener('error',fail);
});
/* calculator result: make sure it is announced and findable */
var out=document.getElementById('calcOut');
if(out){out.setAttribute('aria-live','polite');out.setAttribute('tabindex','-1');}
})();
