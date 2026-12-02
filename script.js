const R=['NA_Sales','EU_Sales','JP_Sales','Other_Sales'],
L={NA_Sales:'North America',EU_Sales:'Europe',JP_Sales:'Japan',Other_Sales:'Rest of world'},
C={NA_Sales:'#2f5bea',EU_Sales:'#e8a800',JP_Sales:'#e5383b',Other_Sales:'#8a97a6'};
const dur=matchMedia('(prefers-reduced-motion:reduce)').matches?0:700;
const tip=d3.select('#tip');
const showTip=(e,t)=>tip.html(t).style('left',e.clientX+12+'px').style('top',e.clientY+12+'px').style('opacity',1);
const hideTip=()=>tip.style('opacity',0);

d3.csv('vgsales.csv',d=>({n:d.Name,p:d.Platform,y:+d.Year,g:d.Genre,pub:d.Publisher,
 ...Object.fromEntries([...R,'Global_Sales'].map(k=>[k,+d[k]]))})).then(raw=>{
 const data=raw.filter(d=>d.y>=1980&&d.y<=2016);
 const genres=[...new Set(data.map(d=>d.g))];
 const years=d3.range(1980,2017);
 const byY=years.map(y=>{const o={y},rows=data.filter(d=>d.y===y);R.forEach(k=>o[k]=d3.sum(rows,d=>d[k]));o.tot=d3.sum(R,k=>o[k]);return o});
 const peak=d3.greatest(byY,d=>d.tot), y15=byY.find(d=>d.y===2015);
 const svg=d3.select('#chart'),base=svg.append('g'),ann=svg.append('g');
 let curView=null;

 function drawArea(){
  const m={l:60,r:20,t:30,b:40},x=d3.scaleLinear([1980,2016],[m.l,780]),
  y=d3.scaleLinear([0,d3.max(byY,d=>d.tot)*1.05],[480,m.t]);
  const st=d3.stack().keys(R)(byY),
  ar=d3.area().x(d=>x(d.data.y)).y0(d=>y(d[0])).y1(d=>y(d[1])).curve(d3.curveMonotoneX);
  base.append('g').attr('transform','translate(0,480)').call(d3.axisBottom(x).tickFormat(d3.format('d')).ticks(8));
  base.append('g').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6));
  base.append('text').attr('x',m.l).attr('y',16).text('Copies sold per year (millions)').attr('font-size',13);
  base.selectAll('.l').data(st).join('path').attr('d',ar).attr('fill',d=>C[d.key]).attr('opacity',0)
   .on('mousemove',(e,d)=>showTip(e,L[d.key])).on('mouseleave',hideTip)
   .transition().duration(dur).attr('opacity',.92);
  base.selectAll('.lg').data(R).join('text').attr('x',(d,i)=>m.l+10+i*150).attr('y',505).attr('font-size',12).text(d=>'■ '+L[d]).style('fill',d=>C[d]);
  base.__x=x;base.__y=y;
 }
 function drawShare(){
  const m={l:130,r:20,t:30,b:20},rows=genres.map(g=>{const rs=data.filter(d=>d.g===g),t=R.map(k=>d3.sum(rs,d=>d[k])),s=d3.sum(t);
   return{g,s,parts:R.map((k,i)=>({k,v:t[i]/s,raw:t[i]}))}}).sort((a,b)=>b.parts[2].v-a.parts[2].v);
  const x=d3.scaleLinear([0,1],[m.l,780]),y=d3.scaleBand(rows.map(d=>d.g),[m.t,490]).padding(.18);
  base.append('text').attr('x',m.l).attr('y',16).attr('font-size',13).text('Share of each genre\u2019s copies sold, by region');
  const row=base.selectAll('.r').data(rows).join('g').attr('class','r').attr('data-g',d=>d.g);
  row.append('text').attr('x',m.l-8).attr('y',d=>y(d.g)+y.bandwidth()/2+4).attr('text-anchor','end').attr('font-size',13).text(d=>d.g);
  row.each(function(d){let c=0;d3.select(this).selectAll('rect').data(d.parts.map(p=>({...p,c:(c+=p.v)-p.v,g:d.g}))).join('rect')
   .attr('y',y(d.g)).attr('height',y.bandwidth()).attr('x',x(0)).attr('width',0).attr('fill',p=>C[p.k])
   .on('mousemove',(e,p)=>showTip(e,`${p.g}: ${(p.v*100).toFixed(0)}% sold in ${L[p.k]} (${p.raw.toFixed(0)}M)`)).on('mouseleave',hideTip)
   .transition().duration(dur).attr('x',p=>x(p.c)).attr('width',p=>x(p.v)-x(0))})
  row.each(function(d){const j=d.parts[2];if(j.v>.12)d3.select(this).append('text').attr('x',x(d.parts[0].v+d.parts[1].v)+6).attr('y',y(d.g)+y.bandwidth()/2+4).attr('font-size',12).style('fill','#fff').text((j.v*100).toFixed(0)+'%')});
  base.selectAll('.lg').data(R).join('text').attr('x',(d,i)=>m.l+i*150).attr('y',512).attr('font-size',12).text(d=>'■ '+L[d]).style('fill',d=>C[d]);
  base.__rows=rows;
 }


 const w=raw.find(d=>d.n==='Wii Sports'&&d.p==='Wii'),hx=d3.scaleLinear([0,w.NA_Sales],[110,560]),hs=d3.select('#hero');
 R.forEach((k,i)=>{hs.append('text').attr('x',100).attr('y',25+i*34).attr('text-anchor','end').attr('font-size',14).text(L[k]);
  hs.append('rect').attr('x',110).attr('y',8+i*34).attr('height',24).attr('fill',C[k]).attr('width',0).transition().delay(dur?600+i*350:0).duration(dur*1.6).attr('width',hx(w[k])-110);
  hs.append('text').attr('x',hx(w[k])+6).attr('y',25+i*34).attr('font-size',14).attr('font-weight',800).attr('opacity',0).text(w[k].toFixed(1)+'M').transition().delay(dur?1800+i*350:0).attr('opacity',1)});
 function drawPub(){
  const tops=d3.rollups(data.filter(d=>d.pub&&d.pub!=='N/A'),v=>d3.sum(v,d=>d.Global_Sales),d=>d.pub).sort((a,b)=>b[1]-a[1]).slice(0,10).map(d=>d[0]);
  const gs=[...genres].sort(),x=d3.scaleBand(gs,[170,780]).padding(.06),y=d3.scaleBand(tops,[100,490]).padding(.06),col=d3.scaleSequential(d3.interpolateBlues).domain([0,.6]);
  base.append('text').attr('x',20).attr('y',20).attr('font-size',13).text('Where each top-10 publisher makes its money (share of its copies, by genre)');
  gs.forEach(g=>base.append('text').attr('transform',`translate(${x(g)+x.bandwidth()/2-6},94) rotate(-40)`).attr('font-size',12).text(g));
  const rows=tops.map(p=>{const r=data.filter(d=>d.pub===p),t=d3.sum(r,d=>d.Global_Sales);return{p,cells:gs.map(g=>({p,g,v:d3.sum(r.filter(d=>d.g===g),d=>d.Global_Sales)/t}))}});
  const row=base.selectAll('.pr').data(rows).join('g').attr('class','pr').attr('data-p',d=>d.p);
  row.append('text').attr('x',162).attr('y',d=>y(d.p)+y.bandwidth()/2+4).attr('text-anchor','end').attr('font-size',12).text(d=>d.p.replace(' Entertainment','').replace(' Computer','').slice(0,24));
  row.selectAll('rect').data(d=>d.cells).join('rect').attr('x',d=>x(d.g)).attr('y',d=>y(d.p)).attr('width',x.bandwidth()).attr('height',y.bandwidth()).attr('fill',d=>col(d.v)).attr('opacity',0)
   .on('mousemove',(e,d)=>showTip(e,`${d.p}: ${(d.v*100).toFixed(0)}% ${d.g}`)).on('mouseleave',hideTip).transition().duration(dur).delay((d,i)=>dur?i*3:0).attr('opacity',1);
  row.selectAll('.cv').data(d=>d.cells.filter(c=>c.v>.2)).join('text').attr('x',d=>x(d.g)+x.bandwidth()/2).attr('y',d=>y(d.p)+y.bandwidth()/2+4).attr('text-anchor','middle').attr('font-size',11).style('fill',d=>d.v>.3?'#fff':'#1b2433').style('pointer-events','none').text(d=>(d.v*100).toFixed(0)+'%');
  base.__pr=rows;
 }
 let gsel=null;
 function drawStream(){
  const tops=d3.rollups(data,v=>d3.sum(v,d=>d.Global_Sales),d=>d.p).sort((a,b)=>b[1]-a[1]).slice(0,10).map(d=>d[0]);
  const tbl=years.map(y=>{const o={y};tops.forEach(p=>o[p]=d3.sum(data.filter(d=>d.y===y&&d.p===p),d=>d.Global_Sales));return o});
  const st=d3.stack().keys(tops).offset(d3.stackOffsetWiggle).order(d3.stackOrderInsideOut)(tbl);
  const x=d3.scaleLinear([1980,2016],[40,780]),y=d3.scaleLinear([d3.min(st,s=>d3.min(s,d=>d[0])),d3.max(st,s=>d3.max(s,d=>d[1]))],[470,50]),col=d3.scaleOrdinal(tops,d3.schemeTableau10);
  base.append('g').attr('transform','translate(0,490)').call(d3.axisBottom(x).tickFormat(d3.format('d')).ticks(8));
  base.append('text').attr('x',40).attr('y',20).attr('font-size',13).text('Copies sold per year by platform (top 10 platforms, hover a stream)');
  const ar=d3.area().x(d=>x(d.data.y)).y0(d=>y(d[0])).y1(d=>y(d[1])).curve(d3.curveBasis);
  base.selectAll('.s').data(st).join('path').attr('class','s').attr('d',ar).attr('fill',d=>col(d.key)).attr('opacity',0)
   .on('mousemove',(e,d)=>showTip(e,`${d.key}: ${d3.sum(d,p=>p[1]-p[0]).toFixed(0)}M copies`)).on('mouseleave',hideTip)
   .transition().duration(dur).attr('opacity',.95);
  st.forEach(l=>{const i=d3.maxIndex(l,p=>p[1]-p[0]);if(l[i][1]-l[i][0]>40)base.append('text').attr('class','sl').attr('data-k',l.key).attr('x',x(l[i].data.y)).attr('y',y((l[i][0]+l[i][1])/2)+4).attr('text-anchor','middle').attr('font-size',12).attr('font-weight',800).style('fill','#fff').style('pointer-events','none').text(l.key)});
  base.__st=st;
 }
 function drawScatter(){
  const pts=data.filter(d=>d.Global_Sales>=1).map(d=>({...d,jp:d.JP_Sales/(d.NA_Sales+d.EU_Sales+d.JP_Sales||1)}));
  const x=d3.scaleLinear([0,1],[60,780]),y=d3.scaleLog([1,90],[460,40]),col=d3.scaleOrdinal(genres,[...d3.schemeTableau10,'#999','#333']);
  base.append('g').attr('transform','translate(0,470)').call(d3.axisBottom(x).tickFormat(d3.format('.0%')));
  base.append('g').attr('transform','translate(60,0)').call(d3.axisLeft(y).tickValues([1,3,10,30,80]).tickFormat(d3.format('~s')));
  base.append('text').attr('x',420).attr('y',496).attr('text-anchor','middle').attr('font-size',13).text('Japan\u2019s share of NA+EU+JP sales');
  base.append('text').attr('x',60).attr('y',496).attr('font-size',12).text('\u2190 sold in the West');base.append('text').attr('x',780).attr('y',496).attr('text-anchor','end').attr('font-size',12).text('sold in Japan \u2192');
  base.append('text').attr('x',60).attr('y',20).attr('font-size',13).text('Each dot is a game with 1M+ copies (global sales, millions, log scale). Click a genre to isolate it.');
  const up=()=>base.selectAll('circle').attr('opacity',d=>!gsel?.65:d.g===gsel?.95:.04).attr('r',d=>gsel&&d.g===gsel?5:4);
  base.selectAll('circle').data(pts).join('circle').attr('cx',d=>x(d.jp)).attr('cy',d=>y(d.Global_Sales)).attr('r',0).attr('fill',d=>col(d.g)).attr('opacity',.65)
   .on('mousemove',(e,d)=>showTip(e,`<b>${d.n}</b> (${d.p}, ${d.y})<br>${d.g}: ${d.Global_Sales}M, Japan ${(d.jp*100).toFixed(0)}%`)).on('mouseleave',hideTip)
   .transition().duration(dur).delay((d,i)=>dur?i*.25:0).attr('r',4);
  base.selectAll('.gl').data(genres).join('text').attr('class','gl').attr('x',(d,i)=>60+(i%6)*125).attr('y',(d,i)=>530+Math.floor(i/6)*16).attr('font-size',12).style('cursor','pointer').style('fill',d=>col(d)).text(d=>'\u25cf '+d)
   .on('click',(e,d)=>{gsel=gsel===d?null:d;up()});
  base.__pts=pts;base.__x=x;base.__y=y;
 }
 function annotate(view,a){
  ann.selectAll('*').remove();
  if(view==='area'&&a==='peak'){const x=base.__x,y=base.__y;
   ann.append('line').attr('x1',x(peak.y)).attr('x2',x(peak.y)).attr('y1',40).attr('y2',480).attr('stroke','#1b2433').attr('stroke-dasharray','4 4');
   ann.append('text').attr('x',x(peak.y)-8).attr('y',58).attr('text-anchor','end').attr('font-weight',800).text(`${peak.y}: ${peak.tot.toFixed(0)}M copies`);
   ann.append('text').attr('x',x(peak.y)-8).attr('y',76).attr('text-anchor','end').attr('font-size',13).text(`By 2015: ${(100-y15.tot/peak.tot*100).toFixed(0)}% lower`);}
  if(view==='stream'&&a!=='none'){const l=base.__st.find(d=>d.key===a),i=d3.maxIndex(l,p=>p[1]-p[0]);
   base.selectAll('.s').style('opacity',d=>d.key===a?.98:.15);base.selectAll('.sl').style('opacity',function(){return this.dataset.k===a?1:0});
   ann.append('text').attr('x',780).attr('y',60).attr('text-anchor','end').attr('font-weight',800).text(`${a}: ${d3.sum(l,p=>p[1]-p[0]).toFixed(0)}M copies, peak ${l[i].data.y}`);}
  if(view==='stream'&&a==='none'){base.selectAll('.s').style('opacity',.95);base.selectAll('.sl').style('opacity',1)}
  if(view==='scatter'&&a==='labels'){const x=base.__x,y=base.__y,placed=[];base.__pts.filter(d=>d.Global_Sales>=15).sort((a,b)=>b.Global_Sales-a.Global_Sales).forEach(d=>{const nm=d.n.length>22?d.n.slice(0,21)+'\u2026':d.n,w=nm.length*6,px=x(d.jp)+7,py=y(d.Global_Sales);if(placed.some(q=>Math.abs(q.y-py)<13&&px<q.x+q.w&&q.x<px+w))return;placed.push({x:px,y:py,w});ann.append('text').attr('x',px).attr('y',py+4).attr('font-size',11).text(nm)});}
  if(view==='pub'&&a!=='none'){const r=base.__pr.find(d=>d.p===a),b=d3.greatest(r.cells,c=>c.v);
   base.selectAll('.pr').style('opacity',function(){return this.dataset.p===a||this.dataset.p==='Nintendo'?1:.2});
   ann.append('text').attr('x',780).attr('y',520).attr('text-anchor','end').attr('font-weight',800).text(`${a}: ${(b.v*100).toFixed(0)}% of copies are ${b.g}`);}
  if(view==='pub'&&a==='none')base.selectAll('.pr').style('opacity',1);
  if(view==='share'){base.selectAll('.r').transition().duration(dur/2).style('opacity',function(){return a==='none'||this.dataset.g===a?1:.2});
   if(a!=='none'){const r=base.__rows.find(d=>d.g===a),jp=r.parts[2].v,na=r.parts[0].v+r.parts[1].v;
    ann.append('text').attr('x',780).attr('y',515).attr('text-anchor','end').attr('font-weight',800).text(`${a}: Japan ${(jp*100).toFixed(0)}% vs Europe+NA ${(na*100).toFixed(0)}%`);}}
 }
 function setView(view,a){
  if(view!==curView){curView=view;base.selectAll('*').remove();({area:drawArea,stream:drawStream,share:drawShare,pub:drawPub,scatter:drawScatter})[view]();}
  annotate(view,a);
 }
 setView('area','none');
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)setView(e.target.dataset.view,e.target.dataset.ann)}),{rootMargin:'-45% 0px -45% 0px'});
 document.querySelectorAll('.step').forEach(s=>io.observe(s));

 // Explorer
 let reg='Global_Sales',end=2016;const opts=[['Global_Sales','Global'],...R.map(k=>[k,L[k]])];
 const bsvg=d3.select('#bars');
 d3.select('#regionBtns').selectAll('button').data(opts).join('button').attr('aria-pressed',d=>d[0]===reg).text(d=>d[1])
  .on('click',(e,d)=>{reg=d[0];d3.selectAll('#regionBtns button').attr('aria-pressed',x=>x[0]===reg);update()});
 d3.select('#yrIn').on('input',function(){end=+this.value;d3.select('#yr').text(end);update()});
 function update(){
  const rows=data.filter(d=>d.y<=end),
  g=genres.map(n=>({n,v:d3.sum(rows.filter(d=>d.g===n),d=>d[reg])})).sort((a,b)=>b.v-a.v),
  x=d3.scaleLinear([0,d3.max(g,d=>d.v)||1],[110,540]),y=d3.scaleBand(g.map(d=>d.n),[10,390]).padding(.2),
  col=reg==='Global_Sales'?'#1b2433':C[reg];
  const s=bsvg.selectAll('g.b').data(g,d=>d.n).join(e=>{const q=e.append('g').attr('class','b');q.append('rect').attr('x',110).attr('height',y.bandwidth());q.append('text').attr('class','n').attr('x',102).attr('text-anchor','end').attr('font-size',12);q.append('text').attr('class','v').attr('font-size',12);return q});
  s.transition().duration(dur/1.5).attr('transform',d=>`translate(0,${y(d.n)})`);
  s.select('rect').attr('height',y.bandwidth()).attr('fill',col).transition().duration(dur/1.5).attr('width',d=>x(d.v)-110);
  s.select('.n').attr('y',y.bandwidth()/2+4).text(d=>d.n);
  s.select('.v').transition().duration(dur/1.5).attr('x',d=>x(d.v)+5).attr('y',y.bandwidth()/2+4).text(d=>d.v.toFixed(0)+'M');
  const top=d3.rollups(rows,v=>({v:d3.sum(v,d=>d[reg]),g:v[0].g}),d=>d.n).sort((a,b)=>b[1].v-a[1].v).slice(0,5);
  d3.select('#top').selectAll('li').data(top).join('li').html(d=>`${d[0]} <small>${d[1].g}, ${d[1].v.toFixed(1)}M</small>`);
 }
 update();
});
