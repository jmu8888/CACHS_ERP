/* 机构官网 · www.机构域名 */
(function () {
  'use strict';
  const C = window.CACHS, U = window.UI, O = C.ORG;
  const { esc, icon, tt, t } = U;
  const app = document.getElementById('app');
  const header = document.getElementById('sh');

  // Real service descriptions from www.cachs.org and the CACHS 10th-anniversary booklet.
  const SERVICES = [
    { icon: 'phone', zh: '中文帮助热线', en: 'Chinese Helpline', dzh: '2020年3月开通，用普通话、广东话和短信，帮助社区居民了解就医、医疗保险、公共福利及各类社区资源，并协助转介。', den: 'Since March 2020, volunteers answer in Mandarin, Cantonese and by text, helping residents with medical care, insurance, public benefits and community resources.', n: '13,000+', szh: '开通以来累计服务人次', sen: 'people helped since launch' },
    { icon: 'steth', zh: '公益体检及义诊', en: 'Free Health Screening', dzh: '自2011年起，在维州费郡、马州蒙郡和哈维郡举办社区健康服务日，为低收入、无医保华人提供免费健康检查和医生义诊咨询。', den: 'Since 2011, community health days in Fairfax, Montgomery and Howard counties offer free check-ups and physician consultations for low-income, uninsured Chinese residents.', n: '1,400+', szh: '十年来免费体检居民', sen: 'residents screened free' },
    { icon: 'shield', zh: '免费流感疫苗接种', en: 'Free Flu Vaccines', dzh: '每年秋季在维州、马州多地的社区健康服务日提供免费流感疫苗接种，医护人员现场服务，流程有中文协助。', den: 'Every fall our health days offer free flu shots in Virginia and Maryland, given by medical professionals with Chinese-language help.', n: '0', szh: '元，疫苗免费接种', sen: 'dollars: shots are free' },
    { icon: 'heart', zh: '老年健康服务', en: 'Healthy Aging', dzh: '“老有所乐”系列把健康讲座、慢病自我管理与社交活动融为一体；“华裔老人快乐英语俱乐部”帮助长者建立自信、融入社区。', den: 'Our Healthy Aging series combines health talks, chronic-disease self-management and social activities; the Seniors’ English Club helps elders build confidence.', n: '300+', szh: '长者参加“老有所乐”', sen: 'seniors in Healthy Aging' },
    { icon: 'mind', zh: '心理健康支持', en: 'Mental & Brain Health', dzh: '开展符合华裔社区语言文化的心理健康教育，提供心理咨询转介和行为健康资源，并举办阿尔茨海默病与脑健康讲座。', den: 'Culturally fitting mental-health education, counseling referrals and behavioral-health resources, plus talks on Alzheimer’s and brain health.', n: '900+', szh: '心理健康教育覆盖家长', sen: 'parents reached' },
    { icon: 'car', zh: '免费交通服务', en: 'Free Rides', dzh: '自2024年8月起，为低收入居民及行动不便人士提供免费交通接送，帮助大家按时就医、参加社区健康活动。', den: 'Since August 2024, free rides to medical appointments and health events for low-income residents and people with limited mobility.', n: '100+', szh: '往返接送', sen: 'round trips' },
  ];
  const PARTNERS = [
    { name: 'Fairfax County Health Department', zh: '维州费郡卫生局', url: 'https://www.fairfaxcounty.gov/health/' },
    { name: 'Montgomery County DHHS', zh: '马州蒙郡卫生与公众服务部', url: 'https://www.montgomerycountymd.gov/hhs/' },
    { name: 'Howard County Health Department', zh: '马州哈维郡卫生局', url: 'https://www.howardcountymd.gov/health' },
    { name: 'Asian American Health Initiative', zh: '亚裔健康促进会', url: 'https://aahiinfo.org/' },
  ];
  const COLS = { notice: ['通知公告', 'Notices'], center: ['中心动态', 'Center news'], story: ['人物故事', 'Stories'] };
  const col = c => tt(...(COLS[c] || COLS.center));
  const img = f => `assets/img/${f || 'p03-3.jpg'}`;
  const tel = n => `<a href="tel:${n.replace(/[^0-9]/g, '')}">${esc(n)}</a>`;

  /* ------------------------------------------------------------ chrome */
  const NAV = [['', 'home'], ['about', 'about'], ['events', 'events'], ['news', 'news'], ['team', 'team'], ['services', 'services'], ['contact', 'contact']];
  function renderHeader(route) {
    header.className = 'sh' + (route ? ' inner' : '');
    header.innerHTML = `<div class="wrap">
      <a class="brand" href="#/">${U.logoImg()}<span class="brand-t"><b>CACHS</b><span>${esc(t('orgName'))}</span></span></a>
      <nav class="nav">${NAV.map(([r, k]) => `<a href="#/${r}" class="${route === r ? 'on' : ''}">${t(k)}</a>`).join('')}</nav>
      <div class="sh-actions">${U.langSwitch()}
        <a class="btn btn-glass btn-sm" href="${O.donateUrl}" target="_blank" rel="noopener">${icon('heart')}${t('donate')}</a>
        <a class="btn btn-white btn-sm" href="login.html">${icon('lock')}${tt('登录', 'Sign in')}</a></div>
      <button class="menu-btn" aria-label="Menu">${icon('menu')}</button></div>`;
    header.querySelector('.menu-btn').onclick = () => header.classList.toggle('open');
  }
  function renderFooter() {
    document.getElementById('sf').innerHTML = `<div class="wrap"><div class="sf-grid">
      <div><a class="brand" href="#/">${U.logoImg()}<span class="brand-t"><b>CACHS</b><span>${esc(t('orgName'))}</span></span></a>
        <p>${esc(tt(O.tagline + '。', O.taglineEn + '.'))}</p><p>${tt('CACHS 为免税公益机构，欢迎捐助。', 'CACHS is a tax-exempt nonprofit. Donations are welcome.')}</p>
        <p><a href="${O.youtube}" target="_blank" rel="noopener" style="display:inline-flex;gap:6px;align-items:center">${icon('youtube')} YouTube</a></p></div>
      <div><h4>${tt('网站导航', 'Explore')}</h4><ul>${NAV.slice(1).map(([r, k]) => `<li><a href="#/${r}">${t(k)}</a></li>`).join('')}</ul></div>
      <div><h4>${tt('参与支持', 'Get involved')}</h4><ul><li><a href="${O.donateUrl}" target="_blank" rel="noopener">${t('donate')}</a></li><li><a href="${O.volunteerUrl}" target="_blank" rel="noopener">${tt('成为志愿者', 'Volunteer')}</a></li><li><a href="#/contact?tab=ride">${tt('交通服务预约', 'Book a ride')}</a></li><li><a href="${O.liveSite}" target="_blank" rel="noopener">www.cachs.org</a></li></ul></div>
      <div><h4>${t('contact')}</h4><ul>
        <li>${tt('中文热线（普通话、广东话、短信）', 'Chinese hotline (Mandarin, Cantonese, text)')}<br>${O.hotlines.map(tel).join(' / ')}</li>
        <li>${tt('电话', 'Phone')}：${tel(O.phone)}</li>
        <li><a href="mailto:${O.email}">${O.email}</a></li><li>${esc(O.address)}</li></ul></div></div>
      <div class="sf-bottom"><span>© ${new Date().getFullYear()} ${esc(t('orgName'))} · Chinese American Community Health Services</span>
        <span><a href="login.html">${tt('员工登录', 'Staff sign-in')}</a> · <a href="attendance.html">${tt('考勤登记', 'Log hours')}</a></span></div></div>`;
  }

  /* ------------------------------------------------------------ pieces */
  function evCard(a, past) {
    const d = new Date(a.start);
    const mon = U.en() ? d.toLocaleDateString('en-US', { month: 'short' }) : (d.getMonth() + 1) + '月';
    return `<a class="ev${past ? ' past' : ''}" href="#/event/${a.id}"><div class="ev-img" style="background-image:url(${img(a.image)})"><span class="ev-date"><small>${mon}</small><b>${d.getDate()}</b></span></div>
      <div class="ev-b"><h3>${esc(C.L(a, 'title'))}</h3><div class="ev-meta"><span>${icon('clock')}${U.date(a.start, { weekday: true })} ${U.time(a.start)}–${U.time(a.end)}</span><span>${icon('pin')}${esc(C.L(a, 'location'))}</span></div>
      <p>${esc(C.L(a, 'summary'))}</p></div></a>`;
  }
  function newsItem(n) {
    return `<a class="news-item" href="#/news/${n.id}"><span class="th" style="background-image:url(${img(n.image)})"></span><span><small><span class="col-tag">${col(n.column)}</span> · ${U.date(n.date)}</small><b>${esc(C.L(n, 'title'))}</b></span></a>`;
  }
  function pageHead(title, sub, bg) {
    return `<header class="ph" style="background-image:url(${img(bg)})"><div class="wrap"><div class="crumbs"><a href="#/">${t('home')}</a> / ${esc(title)}</div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></header>`;
  }
  function entrances() {
    return `<div class="entry-grid">
      <a class="entry" href="#/contact?tab=ride">${icon('car')}<b>${tt('交通服务申请', 'Request a ride')}</b><span>${tt('就医与健康活动免费接送', 'Free rides to appointments and events')}</span><em>${tt('在线预约 →', 'Book online →')}</em></a>
      <a class="entry" href="${O.donateUrl}" target="_blank" rel="noopener">${icon('gift')}<b>${t('donate')}</b><span>${tt('支持社区健康公益项目', 'Fund free community health services')}</span><em>PayPal →</em></a>
      <a class="entry" href="${O.volunteerUrl}" target="_blank" rel="noopener">${icon('hand')}<b>${tt('成为志愿者', 'Volunteer')}</b><span>${tt('翻译、医护、陪伴、摄影…', 'Interpreters, medical, companions, media…')}</span><em>${tt('填写报名表 →', 'Sign up →')}</em></a>
      <a class="entry" href="#/contact">${icon('phone')}<b>${t('contact')}</b><span>${O.hotlines.join(' / ')}</span><em>${tt('中文热线 →', 'Chinese hotline →')}</em></a></div>`;
  }

  /* ------------------------------------------------------------ pages */
  function home() {
    const s = C.publicStats(); const up = C.upcomingActivities().slice(0, 3); const news = C.publishedNews();
    const lead = news[0];
    return `<section class="hero${U.en() ? ' hero-en' : ''}"><div class="hero-img"></div><div class="wrap">
        <span class="eyebrow">${esc(t('orgName'))}</span>
        <h1>${U.en() ? 'Dedicated to charitable, community health care' : '致力于慈善及公益性<br>社区健康服务'}</h1>
        <p class="lead">${esc(C.L(O, 'intro'))}</p>
        <div class="hero-cta"><a class="btn btn-white btn-lg" href="#/about">${tt('关于我们', 'About us')} ${icon('arrow')}</a><a class="btn btn-glass btn-lg" href="#/events">${tt('查看近期活动', 'See upcoming events')}</a></div>
        <div class="hero-stats"><div><b>${s.founded}</b><span>${tt('始于', 'Since')}</span></div><div><b>${s.team}</b><span>${tt('在册医生与义工', 'Doctors & volunteers')}</span></div><div><b>${s.hours.toLocaleString()}</b><span>${tt('累计服务小时', 'Service hours logged')}</span></div></div>
      </div></section>

      <section class="sec"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Our services</span><h2>${tt('我们的服务', 'What we do')}</h2><p>${tt('面向大华府地区华人社区，全部服务免费，提供中文协助。', 'Free services for the Chinese community of the Greater Washington area, with Chinese-language help.')}</p></div><a class="more" href="#/services">${tt('全部服务 →', 'All services →')}</a></div>
        <div class="svc-grid">${SERVICES.map(x => `<div class="svc"><i>${icon(x.icon)}</i><h3>${U.en() ? x.en : x.zh}</h3>${U.en() ? '' : `<div class="en">${x.en}</div>`}<p>${U.en() ? x.den : x.dzh}</p><div class="stat"><b>${x.n}</b>${U.en() ? x.sen : x.szh}</div></div>`).join('')}</div></div></section>

      <section class="sec sec-alt"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Upcoming</span><h2>${tt('近期活动', 'Upcoming events')}</h2><p>${tt('义诊、讲座与工作坊按日期排列，活动结束后自动归入“最近结束”。', 'Clinics, talks and workshops by date. Past events move to “Recently held” on their own.')}</p></div><a class="more" href="#/events">${tt('全部活动 →', 'All events →')}</a></div>
        ${up.length ? `<div class="ev-list">${up.map(a => evCard(a)).join('')}</div>` : `<div class="empty">${tt('暂无即将开展的活动，敬请关注。', 'No upcoming events yet.')}</div>`}</div></section>

      ${lead ? `<section class="sec"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">News</span><h2>${tt('中心动态', 'News')}</h2></div><a class="more" href="#/news">${tt('全部新闻 →', 'All news →')}</a></div>
        <div class="news-grid"><a class="news-lead" href="#/news/${lead.id}" style="background-image:url(${img(lead.image)})"><div><small>${col(lead.column)} · ${U.date(lead.date)}</small><h3>${esc(C.L(lead, 'title'))}</h3><p>${esc(C.L(lead, 'excerpt'))}</p></div></a>
        <div class="news-side">${news.slice(1, 8).map(newsItem).join('')}</div></div></div></section>` : ''}

      <section class="sec sec-dark"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Get help · Get involved</span><h2>${tt('服务入口', 'How to reach us')}</h2><p>${tt('交通服务、捐助、志愿者和联系我们，一点即达。', 'Rides, donations, volunteering and contact, one click away.')}</p></div></div>${entrances()}</div></section>

      <section class="sec"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Partners</span><h2>${tt('合作伙伴', 'Partners')}</h2><p>${tt('与县卫生部门和社区组织长期合作。', 'We work with county health departments and community organizations.')}</p></div></div>
        <div class="partners">${PARTNERS.map(p => `<a class="partner" href="${p.url}" target="_blank" rel="noopener"><b>${p.name}</b>${U.en() ? '' : `<span>${p.zh}</span>`}</a>`).join('')}</div></div></section>

      <section class="sec" style="padding-top:0"><div class="wrap">${subscribeBox()}</div></section>`;
  }
  function subscribeBox() {
    return `<div class="subscribe"><div><span class="eyebrow">Stay informed</span><h2>${tt('订阅活动通知', 'Get event updates')}</h2><p>${tt('留下姓名与联系方式，第一时间收到健康讲座和义诊通知。', 'Leave your name and phone or email to hear about talks and clinics first.')}</p></div>
      <form id="sub-form"><input class="input" name="name" required placeholder="${tt('您的姓名', 'Your name')}"><input class="input" name="contact" required placeholder="${tt('电话或邮箱', 'Phone or email')}"><button class="btn btn-white btn-lg">${tt('订阅', 'Subscribe')}</button></form></div>`;
  }
  function about() {
    return pageHead(t('about'), tt('愿景和宗旨', 'Our vision and mission'), 'p07-1.jpg') + `
      <section class="sec"><div class="wrap about-grid"><div><span class="eyebrow">Who we are</span><h2>${esc(tt(O.tagline, O.taglineEn))}</h2>
        <p>${esc(C.L(O, 'intro'))}</p><p>${tt('我们的义工和医生来自社区，服务社区。热线、健康服务日、长者项目、心理健康教育和交通接送，让每一位有需要的居民都能找到帮助。', 'Our volunteers and physicians come from the community they serve. The hotline, health days, senior programs, mental-health education and rides help every resident in need find support.')}</p>
        <a class="btn btn-primary btn-lg" href="${O.volunteerUrl}" target="_blank" rel="noopener">${tt('加入我们', 'Join us')} ${icon('arrow')}</a></div>
        <div class="about-img" style="background-image:url(${img('p03-5.jpg')})"></div></div></section>
      <section class="sec sec-alt"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Milestones</span><h2>${tt('一路走来', 'Our journey')}</h2></div></div>
        <div class="timeline"><div><b>2011</b><p>${tt('首届社区健康服务日，为无医保华人提供免费体检。', 'First community health day: free check-ups for uninsured residents.')}</p></div><div><b>2020</b><p>${tt('3月开通中文帮助热线，疫情期间协助新冠疫苗与防控。', 'Chinese helpline opens in March; COVID-19 vaccine and prevention help.')}</p></div><div><b>2024</b><p>${tt('8月起提供免费交通接送服务。', 'Free ride service begins in August.')}</p></div><div><b>2026</b><p>${tt('举办十周年庆典，守护社区健康十载。', 'Tenth-anniversary celebration.')}</p></div></div></div></section>
      <section class="sec"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Values</span><h2>${tt('我们坚持', 'What we stand for')}</h2></div></div>
        <div class="values"><div><b>${tt('公益', 'Free')}</b><span>${tt('健康检查、义诊与疫苗全部免费。', 'Screenings, consultations and vaccines are free.')}</span></div><div><b>${tt('专业', 'Professional')}</b><span>${tt('由执业医生与医护人员提供服务。', 'Delivered by licensed physicians and nurses.')}</span></div><div><b>${tt('贴心', 'Caring')}</b><span>${tt('普通话、粤语全程协助。', 'Mandarin and Cantonese help throughout.')}</span></div><div><b>${tt('透明', 'Transparent')}</b><span>${tt('每一笔捐款与支出都有据可查。', 'Every donation and expense is on record.')}</span></div></div></div></section>
      <section class="sec sec-alt"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Partners</span><h2>${tt('合作伙伴', 'Partners')}</h2></div></div><div class="partners">${PARTNERS.map(p => `<a class="partner" href="${p.url}" target="_blank" rel="noopener"><b>${p.name}</b>${U.en() ? '' : `<span>${p.zh}</span>`}</a>`).join('')}</div></div></section>`;
  }
  function events() {
    const up = C.upcomingActivities(), past = C.pastActivities();
    return pageHead(t('events'), tt('义诊、讲座、工作坊与社区活动', 'Clinics, talks, workshops and community events'), 'p03-3.jpg') + `
      <section class="sec"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Upcoming</span><h2>${tt('即将开展', 'Coming up')}</h2></div></div>
        ${up.length ? `<div class="ev-list">${up.map(a => evCard(a)).join('')}</div>` : `<div class="empty">${tt('暂无', 'None yet')}</div>`}</div></section>
      <section class="sec sec-alt"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Recently held</span><h2>${tt('最近结束', 'Recently held')}</h2></div></div>
        <div class="ev-list">${past.map(a => evCard(a, true)).join('')}</div></div></section>`;
  }
  function eventDetail(id) {
    const a = C.activity(id);
    if (!a || a.status === 'draft') return notFound();
    const past = a.end.slice(0, 10) < C.today();
    return pageHead(C.L(a, 'title'), '', a.image) + `<section class="sec"><div class="wrap article"><div>
      <div class="ev-detail"><div><small>${tt('时间', 'When')}</small><b>${U.date(a.start, { weekday: true })}<br>${U.time(a.start)}–${U.time(a.end)}</b></div><div><small>${tt('地点', 'Where')}</small><b>${esc(C.L(a, 'location'))}</b></div><div><small>${tt('状态', 'Status')}</small><b>${past ? tt('已结束', 'Ended') : tt('欢迎参加', 'Open to all')}</b></div></div>
      <div class="cover" style="background-image:url(${img(a.image)})"></div>
      <div class="prose"><p>${esc(C.L(a, 'summary'))}</p><p>${tt('活动全部免费，现场有中文协助。如需交通接送，请提前致电 ', 'Free of charge, with Chinese-language help on site. For a ride, call ')}${tel(O.transportPhone)}${tt(' 预约。', ' in advance.')}</p></div>
      ${past ? '' : `<a class="btn btn-primary btn-lg" href="#/contact?tab=signup&event=${a.id}">${tt('报名参加', 'Sign up')} ${icon('arrow')}</a>`}</div>
      <aside><div class="aside-card"><h4>${tt('其他活动', 'More events')}</h4>${C.upcomingActivities().filter(x => x.id !== a.id).map(x => `<a href="#/event/${x.id}">${esc(C.L(x, 'title'))}<br><small class="muted">${U.date(x.start)}</small></a>`).join('')}</div></aside></div></section>`;
  }
  function newsList(q) {
    const c = q.get('col') || '';
    const list = C.publishedNews().filter(n => !c || n.column === c);
    return pageHead(t('news'), tt('中心动态 · 通知公告 · 人物故事', 'Center news · Notices · Stories'), 'p10-2.jpg') + `<section class="sec"><div class="wrap">
      <div class="chips" style="margin-bottom:24px">${[['', tt('全部', 'All')], ...Object.keys(COLS).map(k => [k, col(k)])].map(([k, l]) => `<a class="chip ${c === k ? 'on' : ''}" style="display:inline-flex;align-items:center;text-decoration:none" href="#/news${k ? '?col=' + k : ''}">${l}</a>`).join('')}</div>
      <div class="ev-list">${list.map(n => `<a class="ev" href="#/news/${n.id}"><div class="ev-img" style="background-image:url(${img(n.image)})"></div><div class="ev-b"><small class="muted"><span class="col-tag">${col(n.column)}</span> · ${U.date(n.date)}</small><h3>${esc(C.L(n, 'title'))}</h3><p>${esc(C.L(n, 'excerpt'))}</p></div></a>`).join('') || `<div class="empty">${tt('暂无内容', 'Nothing here yet')}</div>`}</div></div></section>`;
  }
  function newsDetail(id) {
    const n = C.db.news.find(x => x.id === id);
    if (!n || n.status !== 'published') return notFound();
    const more = C.publishedNews().filter(x => x.id !== id).slice(0, 5);
    return pageHead(col(n.column), '', n.image).replace(`<h1>${esc(col(n.column))}</h1>`, `<h1>${esc(C.L(n, 'title'))}</h1><p>${col(n.column)} · ${U.date(n.date)}</p>`) +
      `<section class="sec"><div class="wrap article"><article><div class="cover" style="background-image:url(${img(n.image)})"></div><div class="prose">${U.md(C.L(n, 'body') || C.L(n, 'excerpt'))}</div></article>
      <aside><div class="aside-card"><h4>${tt('更多动态', 'More news')}</h4>${more.map(x => `<a href="#/news/${x.id}">${esc(C.L(x, 'title'))}<br><small class="muted">${U.date(x.date)}</small></a>`).join('')}</div></aside></div></section>`;
  }
  let teamFilter = { q: '', type: '' };
  function team() {
    return pageHead(t('team'), tt('按姓名、科室、专长或语言查找医生与义工', 'Find doctors and volunteers by name, specialty or language'), 'p03-1.jpg') + `<section class="sec"><div class="wrap">
      <div class="team-tools"><label class="search">${icon('search')}<input class="input" id="team-q" placeholder="${tt('搜索姓名、科室、专长或语言，例如“儿科”“针灸”“粤语”', 'Search name, specialty or language, e.g. pediatrics, acupuncture, Cantonese')}" value="${esc(teamFilter.q)}"></label>
      <div class="chips" id="team-type">${[['', tt('全部', 'All')], ['doctor', t('doctor')], ['staff', t('staff')], ['volunteer', t('volunteer')]].map(([k, l]) => `<button class="chip ${teamFilter.type === k ? 'on' : ''}" data-type="${k}">${l}</button>`).join('')}</div></div>
      <div id="team-count" class="muted small" style="margin-bottom:12px"></div><div class="team-grid" id="team-grid"></div>
      <div class="privacy-note">${icon('lock')}${tt('仅显示本人同意公开的人员。电话、邮箱、住址不会出现在官网。', 'Only people who agreed to be listed appear here. Phone numbers, emails and addresses are never shown.')}</div></div></section>`;
  }
  const LANG_EN = { '普通话': 'Mandarin', '粤语': 'Cantonese', '英语': 'English' };
  function drawTeam() {
    const q = teamFilter.q.trim().toLowerCase();
    const list = C.publicPeople().filter(p => (!teamFilter.type || p.types.includes(teamFilter.type)) && (!q || [p.name, p.nameEn, p.title, p.titleEn, p.dept, p.deptEn, p.specialty, p.specialtyEn, ...p.languages, ...p.languages.map(l => LANG_EN[l])].join(' ').toLowerCase().includes(q)));
    document.getElementById('team-count').textContent = U.en() ? `${list.length} people` : `共 ${list.length} 人`;
    document.getElementById('team-grid').innerHTML = list.map(p => `<div class="member">${U.avatar(p, 'lg')}<div><h3>${esc(C.L(p, 'name'))}</h3><div class="role">${esc(C.L(p, 'title'))} · ${esc(C.L(p, 'dept'))}</div>${p.specialty ? `<div class="spec">${esc(C.L(p, 'specialty'))}</div>` : ''}<div class="langs">${p.languages.map(l => U.en() ? LANG_EN[l] || l : l).join(' · ')}</div>${C.L(p, 'bio') ? `<p>${esc(C.L(p, 'bio'))}</p>` : ''}</div></div>`).join('') || `<div class="empty" style="grid-column:1/-1">${tt('没有找到匹配的人员', 'No one matches')}</div>`;
  }
  function services() {
    return pageHead(t('services'), tt('全部服务免费，提供普通话、粤语协助', 'All services are free, with Mandarin and Cantonese help'), 'p06-4.jpg') + `<section class="sec"><div class="wrap"><div class="svc-grid">${SERVICES.map(x => `<div class="svc"><i>${icon(x.icon)}</i><h3>${U.en() ? x.en : x.zh}</h3>${U.en() ? '' : `<div class="en">${x.en}</div>`}<p>${U.en() ? x.den : x.dzh}</p><div class="stat"><b>${x.n}</b>${U.en() ? x.sen : x.szh}</div></div>`).join('')}
      <div class="svc"><i>${icon('shield')}</i><h3>${tt('新冠疫苗及防控帮助', 'COVID-19 Help')}</h3>${U.en() ? '' : '<div class="en">COVID-19 Vaccine & Prevention</div>'}<p>${tt('新冠疫苗信息、检测及防控帮助。', 'COVID-19 vaccine information, testing and prevention help.')}</p></div></div></div></section>
      <section class="sec sec-dark"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Get help</span><h2>${tt('服务入口', 'How to reach us')}</h2></div></div>${entrances()}</div></section>`;
  }
  function contact(q) {
    const tab = q.get('tab') || 'msg'; const evId = q.get('event') || '';
    const up = C.upcomingActivities();
    const forms = {
      msg: `<div class="row2"><div class="field"><label>${tt('姓名', 'Name')} *</label><input class="input" name="name" required></div><div class="field"><label>${tt('电话或邮箱', 'Phone or email')} *</label><input class="input" name="contact" required></div></div><div class="field"><label>${tt('留言', 'Message')} *</label><textarea class="input" name="message" required></textarea></div>`,
      ride: `<div class="row2"><div class="field"><label>${tt('姓名', 'Name')} *</label><input class="input" name="name" required></div><div class="field"><label>${tt('电话', 'Phone')} *</label><input class="input" name="contact" required></div></div><div class="row2"><div class="field"><label>${tt('用车日期', 'Date')} *</label><input class="input" type="date" name="date" min="${C.today()}" required></div><div class="field"><label>${tt('预约时间', 'Time')} *</label><input class="input" type="time" name="time" required></div></div><div class="field"><label>${tt('出发地与目的地', 'Pick-up and destination')} *</label><input class="input" name="route" required></div><label class="check" style="margin-bottom:14px"><input type="checkbox" name="wheelchair"> ${tt('需要轮椅协助', 'Wheelchair help needed')}</label>`,
      signup: `<div class="field"><label>${tt('活动', 'Event')} *</label><select class="input" name="event" required>${up.map(a => `<option value="${a.id}" ${a.id === evId ? 'selected' : ''}>${esc(C.L(a, 'title'))} · ${U.date(a.start)}</option>`).join('')}</select></div><div class="row2"><div class="field"><label>${tt('姓名', 'Name')} *</label><input class="input" name="name" required></div><div class="field"><label>${tt('电话或邮箱', 'Phone or email')} *</label><input class="input" name="contact" required></div></div><div class="field"><label>${tt('人数', 'People')}</label><input class="input" type="number" name="count" min="1" value="1"></div>`,
    };
    return pageHead(t('contact'), tt('中文热线：普通话、广东话、短信均可', 'Chinese hotline: Mandarin, Cantonese or text'), 'p11-3.jpg') + `<section class="sec"><div class="wrap contact-grid">
      <div class="contact-list"><div>${icon('phone')}<span><small>${tt('中文热线（普通话、广东话、短信）', 'Chinese hotline (Mandarin, Cantonese, text)')}</small><b>${O.hotlines.map(tel).join(' / ')}</b></span></div>
        <div>${icon('phone')}<span><small>${tt('中文电话', 'Phone')}</small><b>${tel(O.phone)}</b></span></div>
        <div>${icon('car')}<span><small>${tt('交通服务预约', 'Ride booking')}</small><b>${tel(O.transportPhone)}</b></span></div>
        <div>${icon('mail')}<span><small>${tt('电子邮件', 'Email')}</small><b><a href="mailto:${O.email}">${O.email}</a></b></span></div>
        <div>${icon('pin')}<span><small>${tt('通讯地址', 'Mailing address')}</small><b>${esc(O.address)}</b></span></div></div>
      <div class="form-card"><div class="tabs-pill">${[['msg', tt('留言', 'Message')], ['ride', tt('交通服务申请', 'Request a ride')], ['signup', tt('活动报名', 'Event sign-up')]].map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <h3>${{ msg: tt('给我们留言', 'Send us a message'), ride: tt('交通服务申请', 'Request a ride'), signup: tt('活动报名', 'Sign up for an event') }[tab]}</h3>
        <p>${{ msg: tt('我们会在 2 个工作日内回复。', 'We reply within 2 business days.'), ride: tt('请至少提前 3 天预约，义工会致电确认。', 'Book at least 3 days ahead; a volunteer will call to confirm.'), signup: tt('报名后会收到确认电话或邮件。', 'You will get a confirmation call or email.') }[tab]}</p>
        <form id="contact-form" data-kind="${tab}">${forms[tab]}<button class="btn btn-primary btn-lg">${t('submit')} ${icon('arrow')}</button></form></div></div></section>`;
  }
  function notFound() { return pageHead('404', tt('页面不存在', 'Page not found'), 'p03-3.jpg') + `<section class="sec"><div class="wrap empty"><a class="btn btn-primary" href="#/">${tt('返回首页', 'Back to home')}</a></div></section>`; }

  /* ------------------------------------------------------------ router */
  function route() {
    const h = location.hash.replace(/^#\/?/, ''); const [path, qs] = h.split('?'); const q = new URLSearchParams(qs || '');
    const [a, b] = path.split('/');
    const pages = { '': home, about, events, news: () => b ? newsDetail(b) : newsList(q), event: () => eventDetail(b), team, services, contact: () => contact(q) };
    const fn = pages[a] || notFound;
    const navKey = a === 'event' ? 'events' : a;
    renderHeader(NAV.some(([r]) => r === navKey) ? navKey : 'x');
    if (!a) header.classList.remove('inner');
    app.innerHTML = fn();
    renderFooter();
    document.title = (a ? (t(navKey) || '') + ' · ' : '') + 'CACHS ' + t('orgName');
    if (a === 'team') drawTeam();
    window.scrollTo(0, 0);
    onScroll();
  }
  function onScroll() { if (!header.classList.contains('inner')) header.classList.toggle('solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', route);
  window.addEventListener('langchange', route);
  window.addEventListener('storage', () => route());

  app.addEventListener('input', e => { if (e.target.id === 'team-q') { teamFilter.q = e.target.value; drawTeam(); } });
  app.addEventListener('click', e => {
    const ty = e.target.closest('#team-type [data-type]');
    if (ty) { teamFilter.type = ty.dataset.type; app.querySelectorAll('#team-type .chip').forEach(c => c.classList.toggle('on', c === ty)); drawTeam(); }
    const tb = e.target.closest('.tabs-pill [data-tab]');
    if (tb) location.hash = '#/contact?tab=' + tb.dataset.tab;
  });
  app.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; const data = Object.fromEntries(new FormData(f));
    if (f.id === 'sub-form') { if (U.attempt(() => C.subscribe(data.name, data.contact), tt('订阅成功，感谢关注！', 'Subscribed. Thank you!'))) f.reset(); }
    if (f.id === 'contact-form') { C.addRequest(f.dataset.kind, data); U.toast(tt('已收到，我们会尽快与您联系。', 'Received. We will be in touch soon.')); f.reset(); }
  });
  route();
})();
