// Both cross-world flicks use relative URLs, including on GitHub Pages.
const url=new URL(location.href);
const from=url.searchParams.get('from');
if(from==='electric' || from==='pepperoni'){
  const ren=from==='pepperoni';
  const dialog=document.createElement('dialog');
  dialog.id=from+'-arrival';
  dialog.setAttribute('aria-labelledby','arrival-title');
  dialog.innerHTML='<span class="eyebrow"></span><h2 id="arrival-title">A very saucy landing!</h2><p></p><a class="primary"></a><button type="button" class="primary">Explore Spice World</button>';
  dialog.querySelector('.eyebrow').textContent=ren?'SPECIAL DELIVERY FROM REN':'SPECIAL DELIVERY FROM LIGHTY';
  dialog.querySelector('p').textContent=ren?
    'Ren’s pepperoni fingers flicked you all the way to Spice World! Head back to the pizza to try the spaghetti escape again.':
    'Lighty flicked you all the way to Spice World. Your electric prizes and sparks are waiting for you.';
  const link=dialog.querySelector('a');
  link.href=ren?'../pepperoni/?from=spice':'../electric/?from=spice';
  link.textContent=ren?'Back to Pepperoni Panic':'Back to Electric World';
  Object.assign(link.style,{display:'block',padding:'15px 20px',background:ren?'#9e2519':'#203455',color:'#fff5c8',borderRadius:'13px',textAlign:'center',textDecoration:'none',fontWeight:'700',fontSize:'14px'});
  if(ren)document.querySelector('.world-menu a[href="../pepperoni/"]').href=link.href;
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    dialog.remove();
    document.querySelector('#world')?.focus({preventScroll:true});
  });
  document.body.append(dialog);
  dialog.showModal();
  url.searchParams.delete('from');
  history.replaceState(null,'',url.pathname+url.search+url.hash);
}
