(() => {
  const el=id=>document.getElementById(id);
  const fields=['mode','unit','maxSpeed','warningSpeed','rawUnit','showFuel'];
  let current;
  function render(info) {
    current=info.settings;
    for(const id of fields) {
      if(id==='showFuel') el(id).checked=current[id];
      else if(document.activeElement!==el(id)) el(id).value=current[id];
    }
    el('maxUnit').textContent=el('warnUnit').textContent=current.unit;
    el('connectionText').textContent=info.status;
    el('connectionDot').classList.toggle('connected',info.status.startsWith('Live')||info.status==='Demo mode');
    el('vehicleHint').hidden=info.status!=='Live · no vehicle data';
    const box=el('addresses');
    if(box.dataset.key!==JSON.stringify(info.addresses)) {
      box.dataset.key=JSON.stringify(info.addresses);
      box.replaceChildren();
      for(const address of info.addresses) {
        const a=document.createElement('a'); a.href=address; a.textContent=address;
        a.target='_blank'; a.rel='noreferrer'; box.appendChild(a);
      }
      if(!info.addresses.length) box.textContent='No network address found.';
    }
  }
  async function change(values) { render(await window.companion.settings(values)); }
  if(!window.companion) return;
  window.companion.info().then(render);
  window.companion.onInfo(render);
  for(const id of fields) el(id).addEventListener('change',()=>{
    const value=id==='showFuel'?el(id).checked:['maxSpeed','warningSpeed'].includes(id)?Number(el(id).value):el(id).value;
    change({[id]:value});
  });
  el('reset').addEventListener('click',()=>change({maxSpeed:200,unit:'km/h',rawUnit:'m/s',warningSpeed:0,showFuel:true,mode:'demo'}));
  el('passphrase').addEventListener('change',()=>window.companion.gamePassphrase(el('passphrase').value));
  el('openDisplay').addEventListener('click',()=>window.companion.openDisplay());
})();
