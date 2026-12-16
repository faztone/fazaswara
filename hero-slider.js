const carousel=document.querySelector('.hero-carousel');
if(carousel){
  const slides=[...carousel.querySelectorAll('.hero-slide')];
  const tabs=[...carousel.querySelectorAll('[data-hero-to]')];
  const status=carousel.querySelector('[data-hero-status]');
  const controls=carousel.querySelector('.hero-controls');
  let current=0,start=null;
  function showHeroSlide(index){
    current=(index+slides.length)%slides.length;
    slides.forEach((slide,i)=>{slide.hidden=i!==current});
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===current)));
    status.textContent=slides[current].getAttribute('aria-label');
  }
  tabs.forEach((tab,i)=>tab.addEventListener('click',()=>showHeroSlide(i)));
  carousel.querySelector('[data-hero-prev]').addEventListener('click',()=>showHeroSlide(current-1));
  carousel.querySelector('[data-hero-next]').addEventListener('click',()=>showHeroSlide(current+1));
  controls.addEventListener('keydown',event=>{
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();showHeroSlide(current+(event.key==='ArrowRight'?1:-1));tabs[current].focus();
  });
  const track=carousel.querySelector('.hero-slides');
  track.addEventListener('touchstart',event=>{const t=event.changedTouches[0];start=[t.clientX,t.clientY]},{passive:true});
  track.addEventListener('touchend',event=>{
    if(!start)return;const t=event.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];start=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)showHeroSlide(current+(dx<0?1:-1));
  },{passive:true});
  track.addEventListener('touchcancel',()=>{start=null},{passive:true});
}
