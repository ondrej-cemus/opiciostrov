rep('quality = storedNumber("quality", 2, 1, 3, true)','quality = 3')
cut('      "Grafika<br>"','      btn(\n        silent')
cut(' quality:i=>',' invert:()=>')
rep('let shadowTick=0;', 'let shadowTick=0;')
rep('if(quality===2&&++shadowTick%3===0)','if(++shadowTick%2===0)')
rep('renderer.shadowMap.enabled=quality>=2;sun.shadow.autoUpdate=quality===3;','renderer.shadowMap.enabled=true;sun.shadow.autoUpdate=false;')
cut('      if (quality===2 && frames/sample<24','      frames = sample', '''      const fps=frames/sample;
      if(fps<30 && renderer.getPixelRatio()>.72){
        adaptiveLimit=min(1.5,max(.7,renderer.getPixelRatio()*.86));size();
      }else if(fps>51&&adaptiveLimit<1.6){adaptiveLimit=min(1.6,adaptiveLimit+.08);size()}
''')
rep('      backupControls() +\n      settings()', '      settings()')
rep('  if (title === "Nastavení") $("backupText").value = "";','')
rep('      (free?"":backupAnchor())+', '')
cut('      (playing||inspectSlot().data?backupAnchor()','      backupControls() +','''      cards +
      '<details id="transfer"><summary>Přenést hru do jiného zařízení</summary><p>Ulož si kopii rozehrané hry nebo otevři dřívější zálohu.</p>'+
      (playing||inspectSlot().data?backupAnchor():"")+
      '<input id="loadFile" type="file" accept=".txt,.json,.ostrov" hidden><button data-action="loadFile">Načíst ze souboru</button></details>'+
''')
rep('  if($("backupFile")&&!$("panel").hidden)bindBackup();','')
cut('function backupAnchor(){','function bindBackup()', '''function backupAnchor(){
 return '<div class="backupRow"><a id="backupFile" download>Uložit kopii do počítače</a><p role="status" id="fileStatus"></p></div>';
}
''')
rep('status=$("fileStatus"),box=$("jsonCopy")','status=$("fileStatus")')
rep('    box.value=raw;box.onclick=()=>box.select();','')
rep('    status.textContent=raw?"Použij textovou zálohu níže.":"Pozici nelze zálohovat. Zkontroluj uložené hry.";\n    $("fallbackSave").hidden=!raw;', '    status.textContent="Kopii nelze vytvořit. Zkus přenos přes kód.";')
rep('    link.onclick=()=>{status.textContent="Ve stažených souborech (Ctrl+J) hledej "+link.download;};','    link.onclick=()=>{status.textContent="Kopii hledej ve stažených souborech (Ctrl+J)."};')
rep('Záloha hry • export a import','Přenos přes kód')
rep('Export vytvoří kód uložené hry.', 'Kód přenese automaticky uloženou hru.')
rep('Neplatná záloha. Vyber soubor hry ve formátu TXT nebo JSON.', 'Neplatná záloha. Vyber uloženou pozici z Opičího ostrova.')
rep('Uložená pozice má poškozený formát JSON.', 'Soubor s uloženou hrou je poškozený.')
rep('Vyber soubor', 'Vyber soubor',s.count('Vyber soubor'))
rep('btoa(JSON.stringify(slot.data))','saveCode(slot.data)')
rep('btoa(\n      JSON.stringify(parseSave(readStored("opiceBeforeImport"))),\n    )','saveCode(parseSave(readStored("opiceBeforeImport")))')
before('function decodeInput(value)',r'''function saveCode(data){
 return btoa(JSON.stringify(data).replace(/[^\x00-\x7F]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0")));
}''')
before('function storeBackup(i)',file('rename.js'))
rep('      saveLabels[i] +\n      "</b>"', '      escapeText(slot.data?.backupName&&i>0&&i<4?slot.data.backupName:saveLabels[i]) +\n      "</b>"')
before('    cards +=\n      \'<article id="save\'','''    if(i>0&&i<4&&slot.data)actions+=btn("Přejmenovat","renameBackup:"+i);''')
rep(' selectBackup,storeBackup,',' renameBackup,selectBackup,storeBackup,')
rep('  previewSave(slot.data, saveLabels[i],','  previewSave(slot.data, slot.data.backupName||saveLabels[i],')
rep('      const problem = writeStored(key, raw);','''      const copy=JSON.parse(raw);
      copy.backupName=old.data?.backupName||saveLabels[i];
      const problem = writeStored(key, checkedSave(copy));''')
rep('  chronicle.validate(data, s, bad, flags);','  if(typeof data.backupName==="string")s.backupName=cleanName(data.backupName);\n  chronicle.validate(data, s, bad, flags);')
cut('    "Běžná hra se ukládá každé tři sekundy.', '    [\n      [','''    "Hra si postup pamatuje automaticky. V pauze otevři Uložené hry a zálohy. Zvol Uložit sem a zálohu si pojmenuj. Volný průzkum se neukládá.",
''')
rep('["Stáhnout soubor JSON", "Pauza → Stáhnout zálohu do PC"]','["Změnit název", "Uložené hry a zálohy → Přejmenovat"]')
rep('["Načíst soubor", "Vybrat soubor"]','["Přenést pozici", "Přenést hru → Načíst ze souboru"]')
rep('btn("Uložit v prohlížeči · U", "manualSave")','btn("Uložit hru · U", "manualSave")')
s=s.replace('→ Uložit v prohlížeči','→ Uložit hru').replace('Uloženo v tomto prohlížeči v ','Uloženo v ')
rep('  if (title === "Mapa") map(true);','  if (title === "Mapa") map(true);')
cut('  if(title==="Uložené hry a zálohy"&&location.protocol','\n}\nfunction pause()')
rep('    if (!i &&','    if (!i &&',s.count('    if (!i &&'))

