"use strict";

const operations = "/api/admin/operations";
const reportNames = {rescue:"救助统计",adoption:"领养转化",consumption:"物资消耗",donation:"捐赠汇总",volunteer:"志愿者工时"};

function serviceDuration(minutes) {
  const h = Math.floor(minutes/60), m = minutes%60;
  return [h && h+" 小时", (m || !h) && m+" 分钟"].filter(Boolean).join(" ");
}

async function operationsCards(host) {
  const value = await api(operations+"/overview");
  const fields = [
    ["在救动物",value.in_care],["本月新增救助",value.monthly],["累计救助",value.rescued],
    ["累计领养动物",value.adopted],["领养转化率",value.rate == null ? "—" : value.rate+"%"],
    ["启用物资品种",value.materials],["低库存品种",value.low_stock],
    ["志愿服务累计",serviceDuration(value.service_minutes)],["实际到账善款",Number(value.funds).toFixed(2)+" 元"]
  ];
  const section = v2Section("运营指标",host);
  section.classList.add("ops-metrics");
  if (page==="operations") section.firstChild.className="sr-only";
  const grid = text("div",null,"ops-grid");
  for (const [label,amount] of fields) {
    if (String(amount).length>10) grid.classList.add("ops-long");
    const card = text("div");
    const number = text("strong",amount,"v2-metric");
    if (label==="低库存品种" && Number(amount)>0) number.classList.add("ops-warning");
    card.append(text("span",label),number);
    grid.append(card);
  }
  section.append(grid);
  if (page==="admin") section.append(link("查看趋势与下载报表","/operations.html","button secondary"));
  return value;
}

function monthlyTable(series) {
  const box=text("div",null,"ops-table");
  const grid=text("table");
  grid.setAttribute("aria-label","月度运营趋势");
  const head=grid.createTHead().insertRow(), body=grid.createTBody();
  for (const name of ["月份","新增救助","首次领养","批次转化率","志愿服务","到账善款（元）"]) {
    head.append(Object.assign(text("th",name),{scope:"col"}));
  }
  const peak=Math.max(1,...series.flatMap(row=>row.slice(1,3)));
  for (const [month,rescue,adopt,rate,minutes,amount] of series) {
    const row=body.insertRow();
    row.append(Object.assign(text("th",month),{scope:"row"}));
    for (const value of [rescue,adopt]) {
      const cell=row.insertCell();
      cell.textContent=value;
      cell.style.setProperty("--share",100*value/peak+"%");
    }
    row.append(text("td",rate==null?"—":rate+"%"),text("td",serviceDuration(minutes)),text("td",amount.toFixed(2)));
  }
  box.append(grid);
  return box;
}

function statusOverview(value) {
  const box=text("section",null,"ops-box");
  const bar=text("div",null,"ops-bar"), list=text("div",null,"ops-states");
  for (const [name,n,color] of [["救助救治中",value.treating,"#b97628"],["待领养",value.available,"#679a91"],
      ["已领养",value.adopted_state,"#285b46"],["离世",value.deceased,"#939f9a"]]) {
    const part=text("span"), item=text("div");
    part.style.flex=n; part.style.background=color;
    item.style.setProperty("--dot",color);
    item.append(text("span",name),text("strong",n));
    bar.append(part); list.append(item);
  }
  box.append(text("h3","当前动物状态"),bar,list);
  return box;
}

async function operationsPage() {
  const host=find("#v2-content"), header=text("div",null,"ops-heading");
  const overview=text("div"), tabs=buttons();
  host.prepend(header);
  header.append(find("h1",host),tabs);
  host.append(overview);
  const value = await operationsCards(overview);
  const trend = v2Section("运营趋势",overview);
  trend.classList.add("ops-trend");
  trend.firstChild.className="sr-only";
  const charts = text("div",null,"ops-content");
  const today = v2Today();
  const previous = new Date(today+"T12:00:00Z");
  previous.setUTCDate(1);
  previous.setUTCMonth(previous.getUTCMonth()-5);
  const dateSpec = [{name:"from",label:"开始日期",type:"date",required:true},{name:"through",label:"结束日期",type:"date",required:true}];
  const trendFilter = v2Filter(trend,dateSpec,{from:previous.toISOString().slice(0,10),through:today},loadTrends);
  const trendLoader=v2Loader(charts);
  function quickDates(form,load) {
    const controls=buttons();
    for (const [label,count] of [["本月",1],["近三个月",3],["近半年",6]]) controls.append(action(label,() => {
      const start=new Date(v2Today()+"T12:00:00Z"); start.setUTCDate(1); start.setUTCMonth(start.getUTCMonth()-count+1);
      form.elements.namedItem("from").value=start.toISOString().slice(0,10);
      form.elements.namedItem("through").value=v2Today();
      return load();
    }));
    if (form===trendFilter) form.append(controls); else form.after(controls);
  }
  quickDates(trendFilter,loadTrends);
  trend.append(charts);
  async function loadTrends() {
    const dates=Object.fromEntries(new FormData(trendFilter));
    const query = param(dates);
    const monthly=(rows,field) => v2Months(rows,field,dates.from,dates.through);
    return trendLoader(() => Promise.all([
      api(operations+"/reports/rescue?"+query),api(operations+"/adoption-trend?"+query),
      api(operations+"/reports/adoption?"+query),api(operations+"/reports/consumption?"+query),
      api(operations+"/reports/donation?"+query),api(operations+"/reports/volunteer?"+query)
    ]),([rescue,adoption,conversion,stock,donation,volunteer]) => {
      const byMonth=(rows,key)=>new Map(monthly(rows,key));
      const first=byMonth(adoption,"first_adoptions"), rescued=byMonth(conversion.rows,"rescued");
      const adopted=byMonth(conversion.rows,"adopted"), funds=byMonth(donation.rows,"amount");
      const minutes=byMonth(volunteer.rows,"quantity");
      const series=monthly(rescue.rows,"quantity").map(([month,n])=>[
        month,n,first.get(month),rescued.get(month) ? Math.round(adopted.get(month)*10000/rescued.get(month))/100 : null,
        minutes.get(month),funds.get(month)
      ]);
      const left=text("section",null,"ops-box");
      left.append(text("h3","月度运营趋势"),monthlyTable(series),
        text("p","批次转化率按当月救助的动物统计，截止到所选结束日。无救助样本时显示 —。","v2-muted"));
      const side=text("div",null,"ops-side"), stockBox=text("section",null,"ops-box");
      const title=text("h3","物资消耗");
      title.append(link("当前低库存 "+value.low_stock+" 种 →","/stock-admin.html"));
      const consumed=new Map(), list=text("div",null,"ops-stock");
      for (const row of stock.rows) {
        const key=row.dimension+"（"+row.unit+"）";
        consumed.set(key,(consumed.get(key) ?? 0)+Number(row.quantity));
      }
      if (!consumed.size) list.append(text("p","所选期间暂无领用。","v2-muted"));
      for (const [name,n] of [...consumed].sort((a,b)=>b[1]-a[1])) {
        const item=text("div");
        item.append(text("span",name),text("strong",Math.round(n*1000)/1000));
        list.append(item);
      }
      stockBox.append(title,list);
      side.append(statusOverview(value),stockBox);
      charts.replaceChildren(left,side);
    });
  }

  const reports = v2Section("五类统计报表");
  function switchView(detail) {
    reports.hidden=!detail;
    overview.hidden=detail;
    tabs.firstChild.setAttribute("aria-pressed",!detail);
    tabs.lastChild.setAttribute("aria-pressed",detail);
  }
  tabs.append(action("运营总览",()=>switchView(false)),action("明细报表",()=>switchView(true)));
  switchView(false);
  const filters = v2Filter(reports,[
    {name:"report",label:"报表",options:Object.entries(reportNames)},...dateSpec,
    {name:"dimension",label:"动物种类",options:[["","全部"]]},
    {name:"material",label:"物资",lookup:v2MaterialChoices},
    {name:"role",label:"岗位名称"}
  ],{from:today.slice(0,7)+"-01",through:today},loadReport);
  const result = text("div");
  const reportLoader=v2Loader(result);
  reports.append(result);
  reports.append(text("p","领养转化按所选救助日期内的动物计算，截至结束日曾领养的动物按ID去重；退养仍保留成功历史。","v2-muted"));
  quickDates(filters,loadReport);
  const reportType = find("select[name=report]",filters);
  const dimension = find("select[name=dimension]",filters);
  const material = find("select[name=material]",filters);
  const role = find("input[name=role]",filters);
  let dimensionRequest=0;
  async function dimensions() {
    const version=++dimensionRequest;
    const kind = reportType.value;
    dimension.parentElement.hidden = kind === "volunteer";
    dimension.parentElement.firstChild.textContent = {consumption:"物资分类",donation:"捐赠类型"}[kind] ?? "动物种类";
    dimension.replaceChildren(Object.assign(text("option","全部"),{value:""}));
    material.parentElement.hidden = kind !== "consumption";
    material.value = "";
    role.parentElement.hidden = kind !== "volunteer";
    role.value = "";
    dimension.disabled=true;
    try {
      const choices=kind==="volunteer" ? [] : kind==="donation" ? [{id:1,label:"善款"},{id:2,label:"物资"}]
        : await api(kind==="consumption" ? "/api/inventory/dictionaries/MATERIAL_CATEGORY" : "/api/public/animals/species");
      if (version!==dimensionRequest) return;
      for (const row of choices) dimension.append(Object.assign(text("option",row.label),{value:row.id}));
    } catch (error) { if (version===dimensionRequest) message("筛选选项加载失败，可先查询全部数据："+error.message,true); }
    finally { if (version===dimensionRequest) dimension.disabled=false; }
  }
  reportType.addEventListener("change",() => { void dimensions(); void reportLoader(async()=>null,()=>result.replaceChildren(text("p","请查询所选报表。","v2-muted"))); });
  filters.addEventListener("reset-filters",()=>{void dimensions();});
  await dimensions();
  async function loadReport() {
    const {report,...values} = Object.fromEntries(new FormData(filters));
    const query = param(values);
    const base = operations+"/reports/"+report;
    return reportLoader(() => api(base+"?"+query),({title,from,through,columns,rows}) => {
    const footer = text("div");
    result.replaceChildren(text("h3",title+" · "+from+" 至 "+through),
      text("p","共 "+rows.length+" 行。导出包含全部查询结果，适用于汇总公示。"),
      link("下载 Excel",base+"/xlsx?"+query,"button secondary"),footer);
    function show(number) {
      const start = (number-1)*50;
      v2Page(footer,rows.slice(start,start+51),columns.map(column => column.label),
        row => columns.map(column => row[column.key]),number,show);
    }
    show(1);
    });
  }
  await Promise.all([loadTrends(),loadReport()]);
}

if (page === "operations") {
  navigation().then(operationsPage).catch(error => message(error.message,true));
}
