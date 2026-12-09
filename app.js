(() => {
  const KEY = "talmiris-library-v1";
  const categories = [
    ["История","⌛","Эпохи, события и летоисчисления"],
    ["Расы","♧","Народы, происхождение и культуры"],
    ["Государства","♜","Королевства, земли и правители"],
    ["Божества","✧","Боги, сущности и пантеон"],
    ["Магия","☄","Системы, школы и заклинания"],
    ["География","⌂","Континенты, острова и города"],
    ["Персонажи","♙","Герои, семьи и генеалогии"],
    ["Организации","⌖","Академии, ордена и учреждения"]
  ];
  const clone = x => JSON.parse(JSON.stringify(x));
  let base = clone(window.TALMIRIS_DATA || []);
  let items = load();
  let activeSearch = "";
  let activeCategory = "all";
  const $ = id => document.getElementById(id);
  function load(){ try { const raw=localStorage.getItem(KEY); return raw?JSON.parse(raw):clone(base); } catch { return clone(base); } }
  function save(){ localStorage.setItem(KEY,JSON.stringify(items)); render(); toast("Изменения сохранены в этом браузере."); }
  function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function toast(msg){const el=document.createElement("div");el.className="status-toast";el.textContent=msg;document.body.append(el);setTimeout(()=>el.remove(),2600);}
  function renderCategories(){
    $("categoryGrid").innerHTML=categories.map(([name,icon,desc])=>`<button class="category-card" data-category="${esc(name)}"><span class="category-arrow">↗</span><span class="category-icon">${icon}</span><h3>${esc(name)}</h3><p>${esc(desc)}</p></button>`).join("");
    $("categoryFilter").innerHTML='<option value="all">Все разделы</option>'+categories.map(c=>`<option>${esc(c[0])}</option>`).join("");
  }
  function matches(item){
    const q=activeSearch.toLocaleLowerCase("ru");
    const text=[item.title,item.category,item.summary,item.content,item.status].join(" ").toLocaleLowerCase("ru");
    return (!q||text.includes(q))&&(activeCategory==="all"||item.category===activeCategory);
  }
  function render(){
    let shown=items.filter(matches);
    if($("sortFilter")?.value==="az") shown.sort((a,b)=>a.title.localeCompare(b.title,"ru"));
    else shown.sort((a,b)=>(b.featured?1:0)-(a.featured?1:0)||a.title.localeCompare(b.title,"ru"));
    $("articleGrid").innerHTML=shown.map(item=>`<article class="article-card" data-open="${esc(item.id)}">
      <div class="card-image" ${item.image?`style="background-image:linear-gradient(0deg,rgba(20,15,10,.2),rgba(20,15,10,.05)),url('${esc(item.image)}')"`:""}>${item.image?"":esc(item.icon||"✧")}</div>
      <div class="card-body"><div class="card-meta">${esc(item.category)} · ${esc(item.status||"Материал")}</div><h3>${esc(item.title)}</h3><p>${esc(item.summary||"Описание пока не добавлено.")}</p><span class="read-more">ЧИТАТЬ СТАТЬЮ →</span></div>
    </article>`).join("");
    $("resultCount").textContent=`Найдено материалов: ${shown.length}`;
    $("emptyState").hidden=shown.length!==0;
    $("catalogTitle").textContent=activeSearch?`Результаты поиска`:"Материалы энциклопедии";
  }
  function openArticle(id){
    const item=items.find(x=>x.id===id); if(!item)return;
    $("articleDetail").innerHTML=`<div class="detail-category">${esc(item.category)} · ${esc(item.status||"Материал")}</div><h2 class="detail-title">${esc(item.title)}</h2><p style="color:var(--muted)">${esc(item.summary||"")}</p>${item.image?`<img class="detail-image" src="${esc(item.image)}" alt="${esc(item.title)}">`:""}<div class="detail-content">${esc(item.content||"Описание пока не добавлено.")}</div>`;
    $("articleModal").hidden=false;document.body.style.overflow="hidden";
  }
  function closeModal(id){$(id).hidden=true;document.body.style.overflow="";}
  function setCategory(cat){activeCategory=cat;$("categoryFilter").value=cat;render();$("catalog").scrollIntoView({behavior:"smooth"});}
  function formMarkup(item={},isNew=false){
    return `<form id="materialForm"><div class="form-grid">
      <div class="field"><label>НАЗВАНИЕ</label><input name="title" required value="${esc(item.title||"")}"></div>
      <div class="field"><label>РАЗДЕЛ</label><select name="category">${categories.map(c=>`<option ${item.category===c[0]?"selected":""}>${esc(c[0])}</option>`).join("")}</select></div>
      <div class="field"><label>ЗНАЧОК (ЭМОДЗИ / СИМВОЛ)</label><input name="icon" value="${esc(item.icon||"✧")}"></div>
      <div class="field"><label>СТАТУС СВЕДЕНИЙ</label><input name="status" value="${esc(item.status||"Канон")}"></div>
      <div class="field full"><label>КОРОТКОЕ ОПИСАНИЕ</label><input name="summary" value="${esc(item.summary||"")}"></div>
      <div class="field full"><label>ССЫЛКА НА ИЗОБРАЖЕНИЕ</label><input name="image" placeholder="https://..." value="${esc(item.image||"")}"></div>
      <div class="field full"><label>ТЕКСТ СТАТЬИ</label><textarea name="content">${esc(item.content||"")}</textarea></div>
      <div class="field"><label><input type="checkbox" name="featured" ${item.featured?"checked":""}> Показывать среди важных</label></div>
    </div><div class="form-actions"><button class="gold-button" type="submit">${isNew?"Добавить материал":"Сохранить изменения"}</button><button class="subtle-button" type="button" id="cancelEdit">Отмена</button></div></form>`;
  }
  function openAdmin(tab="edit"){
    $("adminModal").hidden=false;document.body.style.overflow="hidden";switchTab(tab);renderAdminList();
  }
  function switchTab(tab){
    document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
    ["edit","new","backup"].forEach(t=>$("admin"+t[0].toUpperCase()+t.slice(1)).hidden=t!==tab);
    if(tab==="new"){ $("adminNew").innerHTML=formMarkup({},true);bindForm(null,true); }
  }
  function renderAdminList(){
    $("adminList").innerHTML=items.map(x=>`<div class="admin-item"><div><strong>${esc(x.title)}</strong><small>${esc(x.category)} · ${esc(x.status||"")}</small></div><div><button data-edit="${esc(x.id)}">Изменить</button> <button data-delete="${esc(x.id)}">Удалить</button></div></div>`).join("");
  }
  function bindForm(id,isNew){
    const form=$("materialForm"); if(!form)return;
    form.addEventListener("submit",e=>{
      e.preventDefault();const d=new FormData(form);const obj={id:id||slug(d.get("title")),title:d.get("title").trim(),category:d.get("category"),icon:d.get("icon")||"✧",status:d.get("status")||"Канон",summary:d.get("summary")||"",image:d.get("image")||"",content:d.get("content")||"",featured:d.get("featured")==="on"};
      if(isNew){if(items.some(x=>x.id===obj.id))obj.id=obj.id+"-"+Date.now();items.push(obj);}else{items=items.map(x=>x.id===id?obj:x);}
      save();renderAdminList();if(isNew){switchTab("edit");}else{$("editForm").hidden=true;}
    });
    $("cancelEdit").addEventListener("click",()=>{$("editForm").hidden=true;});
  }
  function slug(s){return String(s).toLowerCase().replace(/[^a-zа-яё0-9]+/gi,"-").replace(/^-|-$/g,"")||"material";}
  function exportJSON(){
    const blob=new Blob([JSON.stringify(items,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="talmiris-data.json";a.click();URL.revokeObjectURL(a.href);
  }
  $("searchInput").addEventListener("input",e=>{activeSearch=e.target.value;render();});
  $("categoryFilter").addEventListener("change",e=>{activeCategory=e.target.value;render();});
  $("sortFilter").addEventListener("change",render);
  $("categoryGrid").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(b)setCategory(b.dataset.category);});
  $("articleGrid").addEventListener("click",e=>{const card=e.target.closest("[data-open]");if(card)openArticle(card.dataset.open);});
  $("adminOpen").addEventListener("click",()=>openAdmin());
  $("adminModal").addEventListener("click",e=>{
    if(e.target.matches("[data-close]"))closeModal(e.target.dataset.close);
    const tab=e.target.closest("[data-tab]");if(tab)switchTab(tab.dataset.tab);
    const edit=e.target.closest("[data-edit]");if(edit){const item=items.find(x=>x.id===edit.dataset.edit);$("editForm").hidden=false;$("editForm").innerHTML=formMarkup(item,false);bindForm(item.id,false);}
    const del=e.target.closest("[data-delete]");if(del&&confirm("Удалить материал из локальной библиотеки?")){items=items.filter(x=>x.id!==del.dataset.delete);save();renderAdminList();}
  });
  $("articleModal").addEventListener("click",e=>{if(e.target.matches("[data-close]")||e.target.id==="articleModal")closeModal("articleModal");});
  $("exportBtn").addEventListener("click",exportJSON);
  $("importInput").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!Array.isArray(parsed))throw Error();items=parsed;save();renderAdminList();toast("Библиотека импортирована.");}catch{alert("Не удалось прочитать JSON. Проверьте файл.");}e.target.value="";});
  $("resetBtn").addEventListener("click",()=>{if(confirm("Вернуть исходные материалы и удалить локальные изменения?")){items=clone(base);localStorage.removeItem(KEY);render();renderAdminList();toast("Исходная библиотека восстановлена.");}});
  $("menuToggle").addEventListener("click",()=>$("mainNav").classList.toggle("open"));
  document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("mainNav").classList.remove("open")));
  document.querySelectorAll("[data-category-link]").forEach(a=>a.addEventListener("click",()=>setCategory(a.dataset.categoryLink)));
  renderCategories();render();
})();