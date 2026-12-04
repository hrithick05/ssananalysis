const state = { learners: [], courses: [], enrollments: [], study: [], charts: {} };
const colors = ['#4f70d8','#5e96a8','#78a88a','#d9a441','#c75b68','#8796bc','#64b2a3','#a4aebb'];

async function loadCsv(name) {
  const response = await fetch(name);
  if (!response.ok) throw new Error(`Unable to load ${name}`);
  const text = await response.text();
  const lines = text.trim().split(/\r?\n/);
  const headers = parseCsvLine(lines.shift());
  return lines.filter(Boolean).map(line => Object.fromEntries(headers.map((h,i) => [h, parseCsvLine(line)[i] ?? ''])));
}
function parseCsvLine(line) {
  const values=[]; let value='', quoted=false;
  for(let i=0;i<line.length;i++){const c=line[i]; if(c=== '"' && line[i+1]==='"'){value+='"';i++} else if(c==='\"'){quoted=!quoted}else if(c===','&&!quoted){values.push(value);value=''}else value+=c}
  values.push(value); return values;
}
function number(value){const n=Number(value);return Number.isFinite(n)?n:0}
function parseDate(value){return value ? new Date(`${value}T00:00:00`) : null}
function formatHours(value){return `${value.toFixed(1)} h`}
function destroyChart(id){if(state.charts[id]){state.charts[id].destroy();delete state.charts[id]}}
function chart(id, config){destroyChart(id);state.charts[id]=new Chart(document.getElementById(id),config)}
function baseOptions(){return {responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{boxWidth:10,boxHeight:10,font:{family:'Inter',size:11}}}},scales:{x:{grid:{display:false},ticks:{font:{family:'Inter',size:10}}},y:{beginAtZero:true,border:{display:false},grid:{color:'#edf0f5'},ticks:{font:{family:'Inter',size:10}}}}}}

function filteredEnrollments(){
  const department=document.getElementById('department-filter').value;
  const year=document.getElementById('year-filter').value;
  const platform=document.getElementById('platform-filter').value;
  return state.enrollments.filter(e=>{
    const learner=state.learners.find(l=>l.LearnerID===e.LearnerID);
    const course=state.courses.find(c=>c.CourseID===e.CourseID);
    return (!department||learner?.Department===department)&&(!year||String(learner?.Year)===year)&&(!platform||course?.Platform===platform);
  });
}
function enrollmentContext(enrollments){
  const ids=new Set(enrollments.map(e=>e.EnrollmentID));
  return state.study.filter(s=>ids.has(s.EnrollmentID));
}
function groupBy(rows,keyFn){const m=new Map();rows.forEach(r=>{const k=keyFn(r);m.set(k,(m.get(k)||0)+1)});return m}
function sum(rows,key){return rows.reduce((sum,r)=>sum+number(r[key]),0)}
function learnerFor(e){return state.learners.find(l=>l.LearnerID===e.LearnerID)}
function courseFor(e){return state.courses.find(c=>c.CourseID===e.CourseID)}

function renderKpis(enrollments, study){
  const completed=enrollments.filter(e=>e.Status==='Completed').length;
  const certificates=enrollments.filter(e=>e.CertificateEarned==='Yes').length;
  const rated=enrollments.filter(e=>number(e.Rating)>0);
  const kpis=[
    ['Total enrollments',enrollments.length,'#4f70d8'],
    ['Completion rate',`${enrollments.length?completed/enrollments.length*100:0}%`.replace('%','%'),'#78a88a'],
    ['Certificates earned',certificates,'#d9a441'],
    ['Total study hours',`${sum(study,'HoursSpent').toFixed(1)} h`,'#5e96a8'],
    ['Average rating',rated.length?(sum(rated,'Rating')/rated.length).toFixed(1):'0.0','#c75b68']
  ];
  kpis[1][1]=`${(enrollments.length?completed/enrollments.length*100:0).toFixed(1)}%`;
  document.getElementById('kpi-grid').innerHTML=kpis.map(([label,value,accent])=>`<article class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-accent" style="background:${accent}"></div></article>`).join('');
}

function renderOverview(){
  const enrollments=filteredEnrollments(), study=enrollmentContext(enrollments);
  renderKpis(enrollments,study);
  const statusCounts=groupBy(enrollments,e=>e.Status);
  chart('status-chart',{type:'doughnut',data:{labels:[...statusCounts.keys()],datasets:[{data:[...statusCounts.values()],backgroundColor:['#78a88a','#4f70d8','#a4aebb','#c75b68'],borderWidth:0}]},options:{...baseOptions(),cutout:'68%',plugins:{legend:{position:'bottom',labels:{boxWidth:10,boxHeight:10}}}}});
  const categoryCounts=new Map();
  enrollments.forEach(e=>{const c=courseFor(e);const k=c?.Category||'Unknown';categoryCounts.set(k,(categoryCounts.get(k)||0)+1)});
  const entries=[...categoryCounts.entries()].sort((a,b)=>b[1]-a[1]);
  chart('category-chart',{type:'bar',data:{labels:entries.map(e=>e[0]),datasets:[{data:entries.map(e=>e[1]),backgroundColor:'#5e96a8',borderRadius:4}]},options:{...baseOptions(),indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{beginAtZero:true,border:{display:false},grid:{color:'#edf0f5'}},y:{grid:{display:false},border:{display:false}}}}});
}

function renderLearners(){
  const enrollments=filteredEnrollments(), study=enrollmentContext(enrollments);
  const relevantLearners=new Set(enrollments.map(e=>e.LearnerID));
  const rows=[...relevantLearners].map(id=>{
    const learner=state.learners.find(l=>l.LearnerID===id);
    const learnerEnrollments=enrollments.filter(e=>e.LearnerID===id);
    const learnerIds=new Set(learnerEnrollments.map(e=>e.EnrollmentID));
    const hours=sum(study.filter(s=>learnerIds.has(s.EnrollmentID)),'HoursSpent');
    const completed=learnerEnrollments.filter(e=>e.Status==='Completed').length;
    const avg=learnerEnrollments.length?sum(learnerEnrollments,'CompletionPct')/learnerEnrollments.length:0;
    return {learner,completed,hours,avg};
  }).filter(r=>r.learner).sort((a,b)=>b.hours-a.hours);
  const top=rows.slice(0,10);
  chart('learner-hours-chart',{type:'bar',data:{labels:top.map(r=>r.learner.LearnerName),datasets:[{data:top.map(r=>r.hours),backgroundColor:'#4f70d8',borderRadius:4}]},options:{...baseOptions(),indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{beginAtZero:true,border:{display:false},grid:{color:'#edf0f5'}},y:{grid:{display:false},border:{display:false}}}}});
  const departments=new Map();
  for(const dep of new Set(state.learners.map(l=>l.Department))){
    const es=enrollments.filter(e=>learnerFor(e)?.Department===dep); if(!es.length)continue;
    departments.set(dep,es.filter(e=>e.Status==='Completed').length/es.length*100);
  }
  chart('department-chart',{type:'bar',data:{labels:[...departments.keys()],datasets:[{data:[...departments.values()],backgroundColor:'#78a88a',borderRadius:4}]},options:{...baseOptions(),plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,max:100,ticks:{callback:v=>`${v}%`}}}}});
  document.getElementById('learner-count').textContent=`${rows.length} learners`;
  document.getElementById('learner-table').innerHTML=rows.slice(0,50).map(r=>`<tr><td><strong>${r.learner.LearnerName}</strong></td><td>${r.learner.Department}</td><td>${r.learner.Year}</td><td>${r.completed}</td><td>${r.hours.toFixed(1)}</td><td><div class="progress"><i style="width:${r.avg}%"></i></div>&nbsp; ${r.avg.toFixed(0)}%</td></tr>`).join('');
}

function renderCourses(){
  const enrollments=filteredEnrollments();
  const platformMap=new Map();
  for(const platform of new Set(state.courses.map(c=>c.Platform))){
    const es=enrollments.filter(e=>courseFor(e)?.Platform===platform);if(!es.length)continue;
    platformMap.set(platform,es.filter(e=>e.Status==='Completed').length/es.length*100);
  }
  chart('platform-chart',{type:'bar',data:{labels:[...platformMap.keys()],datasets:[{data:[...platformMap.values()],backgroundColor:'#4f70d8',borderRadius:4}]},options:{...baseOptions(),plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,max:100,ticks:{callback:v=>`${v}%`}}}}});
  const ratedCourses=new Map();
  enrollments.forEach(e=>{const c=courseFor(e);if(!c||number(e.Rating)<=0)return;const cur=ratedCourses.get(c.CourseName)||[];cur.push(number(e.Rating));ratedCourses.set(c.CourseName,cur)});
  const ratings=[...ratedCourses].map(([name,vals])=>[name,vals.reduce((a,b)=>a+b,0)/vals.length]).sort((a,b)=>b[1]-a[1]).slice(0,10);
  chart('rating-chart',{type:'bar',data:{labels:ratings.map(r=>r[0]),datasets:[{data:ratings.map(r=>r[1]),backgroundColor:'#d9a441',borderRadius:4}]},options:{...baseOptions(),indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{beginAtZero:true,max:5,border:{display:false},grid:{color:'#edf0f5'}},y:{grid:{display:false},border:{display:false}}}}});
  const free=enrollments.filter(e=>courseFor(e)?.IsFree==='Yes').length, paid=enrollments.length-free;
  chart('free-chart',{type:'doughnut',data:{labels:['Free','Paid'],datasets:[{data:[free,paid],backgroundColor:['#78a88a','#8796bc'],borderWidth:0}]},options:{...baseOptions(),cutout:'68%',plugins:{legend:{position:'bottom'}}}});
  const scatter=state.courses.map(c=>{
    const es=enrollments.filter(e=>e.CourseID===c.CourseID);if(!es.length)return null;
    return {x:number(c.TotalHours),y:es.filter(e=>e.Status==='Dropped').length/es.length*100,r:6};
  }).filter(Boolean);
  chart('scatter-chart',{type:'bubble',data:{datasets:[{label:'Courses',data:scatter,backgroundColor:'rgba(79,112,216,.72)',borderColor:'#4f70d8'}]},options:{...baseOptions(),plugins:{legend:{display:false}},scales:{x:{title:{display:true,text:'Total course hours'},beginAtZero:true,border:{display:false}},y:{title:{display:true,text:'Dropout rate'},beginAtZero:true,ticks:{callback:v=>`${v}%`},border:{display:false}}}}});
}

function renderHabits(){
  const enrollments=filteredEnrollments(), study=enrollmentContext(enrollments);
  const monthMap=new Map();
  study.forEach(s=>{const d=parseDate(s.LogDate);if(d){const k=d.toLocaleString('en',{month:'short'});monthMap.set(k,(monthMap.get(k)||0)+number(s.HoursSpent))}});
  const monthOrder=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const months=monthOrder.filter(m=>monthMap.has(m));
  const monthValues=months.map(m=>monthMap.get(m));
  const completed=enrollments.filter(e=>e.Status==='Completed');
  const days=completed.length?completed.reduce((sum,e)=>{const a=parseDate(e.EnrollDate),b=parseDate(e.CompletedDate);return sum+(a&&b?(b-a)/86400000:0)},0)/completed.length:0;
  document.getElementById('habit-kpis').innerHTML=[
    ['Study hours',sum(study,'HoursSpent').toFixed(1)+' h','#5e96a8'],
    ['Active learners',new Set(enrollments.map(e=>e.LearnerID)).size,'#4f70d8'],
    ['Avg. days to complete',days.toFixed(1)+' days','#78a88a'],
    ['Study logs',study.length,'#d9a441'],
    ['Average session',(study.length?sum(study,'HoursSpent')/study.length:0).toFixed(2)+' h','#c75b68']
  ].map(([label,value,accent])=>`<article class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-accent" style="background:${accent}"></div></article>`).join('');
  chart('month-chart',{type:'line',data:{labels:months,datasets:[{label:'Hours',data:monthValues,borderColor:'#4f70d8',backgroundColor:'rgba(79,112,216,.10)',fill:true,tension:.35,pointRadius:3}]},options:{...baseOptions(),plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{callback:v=>`${v} h`}}}}});
  const depHours=new Map();
  study.forEach(s=>{const e=state.enrollments.find(x=>x.EnrollmentID===s.EnrollmentID);const l=e&&learnerFor(e);if(l)depHours.set(l.Department,(depHours.get(l.Department)||0)+number(s.HoursSpent))});
  chart('hours-department-chart',{type:'bar',data:{labels:[...depHours.keys()],datasets:[{data:[...depHours.values()],backgroundColor:'#5e96a8',borderRadius:4}]},options:{...baseOptions(),plugins:{legend:{display:false}}}});
  const categoryDays=new Map();
  for(const category of new Set(state.courses.map(c=>c.Category))){
    const es=completed.filter(e=>courseFor(e)?.Category===category);
    if(!es.length)continue;
    const avg=es.reduce((sum,e)=>{const a=parseDate(e.EnrollDate),b=parseDate(e.CompletedDate);return sum+(a&&b?(b-a)/86400000:0)},0)/es.length;
    categoryDays.set(category,avg);
  }
  chart('category-days-chart',{type:'bar',data:{labels:[...categoryDays.keys()],datasets:[{data:[...categoryDays.values()],backgroundColor:'#d9a441',borderRadius:4}]},options:{...baseOptions(),plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{callback:v=>`${v} days`}}}}});
}

function renderAll(){renderOverview();renderLearners();renderCourses();renderHabits()}
function fillFilters(){
  const departments=[...new Set(state.learners.map(l=>l.Department))].sort();
  const years=[...new Set(state.learners.map(l=>String(l.Year)))].sort();
  const platforms=[...new Set(state.courses.map(c=>c.Platform))].sort();
  document.getElementById('department-filter').insertAdjacentHTML('beforeend',departments.map(v=>`<option>${v}</option>`).join(''));
  document.getElementById('year-filter').insertAdjacentHTML('beforeend',years.map(v=>`<option>${v}</option>`).join(''));
  document.getElementById('platform-filter').insertAdjacentHTML('beforeend',platforms.map(v=>`<option>${v}</option>`).join(''));
}
document.querySelectorAll('.nav-item').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));button.classList.add('active');
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));document.getElementById(button.dataset.page).classList.add('active');
  const titles={overview:['Executive dashboard','Overview'],learners:['Individual performance','Learner Progress'],courses:['Catalog effectiveness','Course Analysis'],habits:['Time and consistency','Study Habits']};
  document.getElementById('page-eyebrow').textContent=titles[button.dataset.page][0];document.getElementById('page-title').textContent=titles[button.dataset.page][1];
  setTimeout(renderAll,20);
}));
document.querySelectorAll('.filters select').forEach(select=>select.addEventListener('change',renderAll));

Promise.all([loadCsv('Learners.csv'),loadCsv('Courses.csv'),loadCsv('Enrollments.csv'),loadCsv('StudyLog.csv')]).then(([learners,courses,enrollments,study])=>{
  Object.assign(state,{learners,courses,enrollments,study});fillFilters();renderAll();
}).catch(error=>{document.body.insertAdjacentHTML('afterbegin',`<div style="position:fixed;z-index:99;inset:20px auto auto 230px;background:#fff0f0;color:#9b1c2c;padding:12px;border-radius:8px">${error.message}</div>`)});
