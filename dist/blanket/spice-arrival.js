// Squeeze's flick lands on the same relative route in local previews and GitHub Pages.
const url=new URL(location.href);
if(url.searchParams.get('from')==='spice'){
 const dialog=document.createElement('dialog');dialog.id='spice-arrival';dialog.setAttribute('aria-labelledby','spice-arrival-title');
 dialog.innerHTML='<span class="eyebrow">SPECIAL DELIVERY FROM SQUEEZE</span><h2 id="spice-arrival-title">A very cozy landing!</h2><p>Squeeze flicked you all the way to Blanket World! Soft quilts, little Snoozes, and a snuggle blanket are waiting.</p><p>Your Spice World prizes, sauce, and Mini Squeezes are saved for your return.</p><a class="primary" href="../spice/?from=blanket">Back to Spice World</a><button type="button" class="primary">Explore Blanket World</button>';
 Object.assign(dialog.querySelector('a').style,{display:'block',padding:'15px 20px',background:'#66577e',color:'#fff8f1',borderRadius:'13px',textAlign:'center',textDecoration:'none',fontWeight:'700',fontSize:'14px'});
 dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dialog.remove();document.querySelector('#world')?.focus({preventScroll:true});});document.body.append(dialog);dialog.showModal();
 // Keep the return route available after exploring, including in the compact menu.
 const spiceLink=document.querySelector('.world-menu a[href="../spice/"]');if(spiceLink)spiceLink.href='../spice/?from=blanket';
 url.searchParams.delete('from');history.replaceState(null,'',url.pathname+url.search+url.hash);
}
