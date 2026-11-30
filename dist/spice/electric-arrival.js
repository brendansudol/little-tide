// Lighty's cross-world flick uses an ordinary relative URL, including on GitHub Pages.
const url=new URL(location.href);
if(url.searchParams.get('from')==='electric'){
 const dialog=document.createElement('dialog');dialog.id='electric-arrival';dialog.setAttribute('aria-labelledby','arrival-title');
 dialog.innerHTML='<span class="eyebrow">SPECIAL DELIVERY FROM LIGHTY</span><h2 id="arrival-title">A very saucy landing!</h2><p>Lighty flicked you all the way to Spice World. Your electric prizes and sparks are waiting for you.</p><a class="primary" href="../electric/?from=spice">Back to Electric World</a><button type="button" class="primary">Explore Spice World</button>';
 const link=dialog.querySelector('a');Object.assign(link.style,{display:'block',padding:'15px 20px',background:'#203455',color:'#fff5c8',borderRadius:'13px',textAlign:'center',textDecoration:'none',fontWeight:'700',fontSize:'14px'});
 dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dialog.remove();document.querySelector('#world')?.focus({preventScroll:true});});document.body.append(dialog);dialog.showModal();
 url.searchParams.delete('from');history.replaceState(null,'',url.pathname+url.search+url.hash);
}
