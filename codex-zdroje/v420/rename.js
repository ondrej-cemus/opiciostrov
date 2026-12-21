function cleanName(value){
 return Array.from(value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").trim().replace(/\s+/g," ")).slice(0,32).join("");
}
function renameBackup(i){
 if(![1,2,3].includes(i))return;
 const key=saveKeys[i],slot=inspectSlot(key);
 if(!slot.data)return library(slot.problem);
 confirmChoice("Přejmenovat zálohu",'<label class="saveName">Název zálohy<input maxlength="32" autocomplete="off" id="editName" placeholder="Třeba Výprava za perlami"></label>',"Uložit název",status=>{
  const name=cleanName($("editName").value);
  if(!name){status.textContent="Zadej název zálohy.";return}
  withSaveLock(()=>{
    if(!status.isConnected||$("panel").hidden)return;
    if(readStored(key)!==slot.raw){status.textContent="Záloha se změnila. Otevři ji znovu.";return}
    const problem=writeStored(key,checkedSave({...slot.data,backupName:name}));
    if(problem){status.textContent=problem;return}
    library("Nový název je uložený.");
  },error=>{status.textContent=error});
 });
 const input=$("editName");input.value=slot.data.backupName||saveLabels[i];
 input.focus();input.select();
 input.onkeydown=e=>{
   if(e.key==="Enter"||e.key==="Escape"){e.preventDefault();e.stopPropagation();$(e.key==="Enter"?"accept":"cancel").click()}
 };
}
