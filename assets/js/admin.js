/* 管理后台 · staff.机构域名 */
(function () {
  'use strict';
  const C = window.CACHS, U = window.UI;
  const { esc, icon, tt, t, money, avatar, pname } = U;
  const app = document.getElementById('app'), modalRoot = document.getElementById('modal-root');
  let acc = C.session();
  if (!acc) { location.replace('login.html?next=admin.html' + encodeURIComponent(location.hash)); return; }
  const can = p => C.can(p, acc);
  const CM = () => tt('，', ', ');
  const me = () => C.person(acc.personId);
  const state = { reimbTab: 'pending', reimbQ: '', peopleTab: 'all', peopleQ: '', peopleSort: 'name', attTab: 'pending', attQ: '', attMonth: 'all', ledgerMonth: '', ledgerType: '', ledgerCat: '', actTab: 'upcoming', newsTab: 'all', acctTab: 'accounts', profileTab: 'overview', newReceipts: [] };

  /* ------------------------------------------------------------ helpers */
  const rStatus = s => `<span class="st st-${s}">${t({ pending: 'statusPending', approved: 'statusApproved', paid: 'statusPaid', rejected: 'statusRejected' }[s])}</span>`;
  const aStatus = a => a.correction && a.correction.status === 'pending' ? `<span class="st st-pending">${t('statusCorrection')}</span>` : `<span class="st st-${a.status === 'approved' ? 'paid' : a.status}">${t({ pending: 'statusPending', approved: 'statusApprovedAtt', rejected: 'statusRejected' }[a.status])}</span>`;
  const cStatus = s => `<span class="st st-${s}">${t({ draft: 'statusDraft', published: 'statusPublished', archived: 'statusArchived' }[s])}</span>`;
  const who = (pid, sub) => { const p = C.person(pid); return `<span class="who">${avatar(p, 'sm')}<span>${pname(p)}${sub ? `<small>${sub}</small>` : ''}</span></span>`; };
  const actName = id => { const a = C.activity(id); return a ? esc(C.L(a, 'title')) : '—'; };
  const roleOf = a => C.db.roles.find(r => r.id === a.roleId);
  const ACTIONS = { submit: ['提交了报销', 'submitted'], proxySubmit: ['代为录入', 'entered on behalf'], resubmit: ['修改后重新提交', 'resubmitted'], approve: ['审核通过', 'approved'], reject: ['驳回', 'rejected'], pay: ['确认打款，已记入账本', 'paid; posted to the ledger'], addReceipt: ['补传票据', 'added a receipt'], removeReceipt: ['删除票据', 'removed a receipt'], correctRequest: ['申请更正', 'requested a correction'], correctApprove: ['确认更正', 'approved the correction'], correctReject: ['驳回更正', 'rejected the correction'], edit: ['编辑考勤', 'edited the record'] };
  const actionText = l => tt(...(ACTIONS[l.action] || [l.action, l.action]));
  const AUDIT = { 'reimb.submit': ['提交了报销', 'submitted claim'], 'reimb.approve': ['审核通过报销', 'approved claim'], 'reimb.reject': ['驳回报销', 'rejected claim'], 'reimb.pay': ['完成报销打款', 'paid claim'], 'att.submit': ['提交了考勤', 'logged hours'], 'att.approve': ['审核通过考勤', 'approved hours'], 'att.reject': ['驳回考勤', 'rejected hours'], 'att.edit': ['编辑了考勤', 'edited hours'], 'att.correction': ['处理了考勤更正', 'handled a correction'], login: ['登录了系统', 'signed in'], 'ledger.add': ['记了一笔账', 'recorded an entry'], 'people.edit': ['编辑了人员档案', 'edited a profile'], 'people.create': ['新增了人员', 'added a person'], 'activity.publish': ['发布了活动', 'published an event'], 'activity.save': ['保存了活动', 'saved an event'], 'news.publish': ['发布了新闻', 'published news'], 'news.save': ['保存了新闻', 'saved news'], 'role.save': ['修改了角色权限', 'changed a role'], 'account.edit': ['修改了账号', 'changed an account'], 'account.create': ['开通了账号', 'created an account'] };
  const monthName = m => U.en() ? new Date(2026, m - 1, 1).toLocaleDateString('en-US', { month: 'short' }) : m + '月';
  const COVER = ['teal', 'plum', 'blue', 'sage', 'gold'];
  const CAT_EN = { '捐款': 'Donations', '政府资助': 'Government grants', '企业赞助': 'Sponsorships', '活动收入': 'Event income', '其他收入': 'Other income', '人员薪酬': 'Payroll', '场地租金': 'Rent', '水电网络': 'Utilities', '活动物资': 'Event supplies', '医疗耗材': 'Medical supplies', '印刷': 'Printing', '交通': 'Transport', '餐饮': 'Meals', '办公用品': 'Office supplies', '报销支出': 'Reimbursements', '其他': 'Other' };
  const cat = c => U.en() ? (CAT_EN[c] || c) : c;
  const ACT_CAT = { clinic: ['义诊', 'Clinic'], talk: ['健康讲座', 'Health talk'], workshop: ['工作坊', 'Workshop'], social: ['联谊活动', 'Social'] };
  const ROLE_IN_ACT = { lead: ['负责人', 'Lead'], doctor: ['出诊医生', 'Doctor'], nurse: ['护士', 'Nurse'], volunteer: ['现场义工', 'Volunteer'] };

  function modal(title, body, foot, wide) {
    modalRoot.innerHTML = `<div class="modal-back"><div class="modal ${wide ? 'modal-wide' : ''}" role="dialog"><div class="modal-h"><h3>${title}</h3><button class="btn btn-ghost btn-sm" data-close>${icon('x')}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div></div>`;
    const f = modalRoot.querySelector('input,select,textarea'); if (f) f.focus();
  }
  const closeModal = () => { modalRoot.innerHTML = ''; };
  modalRoot.addEventListener('click', e => { if (e.target.classList.contains('modal-back') || e.target.closest('[data-close]')) closeModal(); });

  /* ------------------------------------------------------------ shell */
  function nav(route) {
    const pendingReimb = C.db.reimbursements.filter(r => r.status === 'pending' && r.personId !== acc.personId).length;
    const pendingAtt = C.db.attendance.filter(a => (a.status === 'pending' || (a.correction && a.correction.status === 'pending')) && a.personId !== acc.personId).length;
    const item = (r, ic, label, show, badge) => show ? `<a class="nv ${route === r ? 'on' : ''}" href="#/${r}">${icon(ic)}${label}${badge ? `<span class="badge">${badge}</span>` : ''}</a>` : '';
    const ops = [item('people', 'users', t('people'), can('people.view')), item('reimb', 'receipt', t('reimb'), can('reimb.submit') || can('reimb.viewAll'), can('reimb.review') ? pendingReimb : 0), item('attendance', 'clock', t('attendance'), can('att.viewAll') || can('att.review') || can('att.submit'), can('att.review') ? pendingAtt : 0), item('ledger', 'book', t('ledger'), can('finance.view'))].join('');
    const content = [item('activities', 'calendar', t('activities'), can('content.activities')), item('news', 'news', t('newsAdmin'), can('content.news'))].join('');
    const sys = item('accounts', 'key', t('accounts'), can('accounts.manage'));
    const role = roleOf(acc);
    return `<aside class="side"><div class="side-brand"><div class="wordmark">${U.logoImg()}<span>CAC<b>HS</b></span></div><div class="org">${esc(t('orgName'))}</div><div class="env">${t('adminConsole')} <span class="tag">${t('live')}</span></div></div>
      <h6>${t('overview')}</h6>${item('dashboard', 'home', t('dashboard'), true)}
      ${ops ? `<h6>${t('ops')}</h6>${ops}` : ''}${content ? `<h6>${t('content')}</h6>${content}` : ''}${sys ? `<h6>${t('system')}</h6>${sys}` : ''}
      <div class="side-foot"><a class="site-link" href="index.html" target="_blank" rel="noopener"><i>${icon('globe')}</i><span><b>${t('viewSite')}</b><small>${t('viewSiteSub')}</small></span>${icon('external')}</a>
        <div class="side-lang"><span>${t('language')}</span>${U.langSwitch()}</div>
        <div class="me">${avatar(me())}<span><b>${pname(me())}</b><small>${esc(C.L(role, 'name'))}</small></span><button data-act="account" title="${t('myAccount')}">${icon('key')}</button><button data-act="logout" title="${t('logout')}">${icon('logout')}</button></div></div></aside>`;
  }

  /* ------------------------------------------------------------ dashboard */
  function bars(data) {
    const W = 560, H = 210, pad = 34, max = Math.max(1, ...data.flatMap(d => [d.income, d.expense])) * 1.1;
    const step = (W - pad) / data.length, bw = Math.min(22, step / 3.2);
    const y = v => H - 24 - (v / max) * (H - 40);
    const ticks = [0, .25, .5, .75, 1].map(f => max * f);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${ticks.map(v => `<line x1="${pad}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#eef2f5"/><text x="${pad - 6}" y="${y(v) + 3}" font-size="9" text-anchor="end" fill="#7a8692">${v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v)}</text>`).join('')}
      ${data.map((d, i) => { const x = pad + step * i + step / 2; return `<rect x="${x - bw - 2}" y="${y(d.income)}" width="${bw}" height="${H - 24 - y(d.income)}" rx="3" fill="#2785b5"><title>${money(d.income)}</title></rect><rect x="${x + 2}" y="${y(d.expense)}" width="${bw}" height="${H - 24 - y(d.expense)}" rx="3" fill="#c9a066"><title>${money(d.expense)}</title></rect><text x="${x}" y="${H - 8}" font-size="10" text-anchor="middle" fill="#7a8692">${monthName(d.month)}</text>`; }).join('')}</svg>`;
  }
  function dashboard() {
    const people = C.db.people; const cnt = k => people.filter(p => p.types.includes(k)).length;
    const pending = C.db.reimbursements.filter(r => r.status === 'pending');
    const reviewable = pending.filter(r => r.personId !== acc.personId);
    const m = C.monthlyTotals(6), cur = m[m.length - 1];
    const hour = new Date().getHours();
    const greet = hour < 12 ? tt('早上好', 'Good morning') : hour < 18 ? tt('下午好', 'Good afternoon') : tt('晚上好', 'Good evening');
    const todo = can('reimb.review') ? (U.en() ? `To do: <a href="#/reimb">${reviewable.length} reimbursements awaiting review.</a>` : `待办：<a href="#/reimb">${reviewable.length} 张报销单等待审核。</a>`) : '';
    const up = C.db.activities.filter(a => a.status !== 'archived' && a.end.slice(0, 10) >= C.today()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 4);
    const myReimbs = C.reimbsFor(acc).filter(r => r.personId === acc.personId).slice(0, 5);
    return `<div class="page-h"><div><h1>${greet}${CM()}${pname(me())}</h1><p>${todo || tt('今天一切顺利。', 'All caught up today.')}</p></div></div>
      <div class="grid g4" style="margin-bottom:16px">
        <div class="card kpi"><small>${tt('在册人员', 'Active people')}</small><b>${people.length}</b><span>${tt(`医生 ${cnt('doctor')} / 员工 ${cnt('staff')} / 义工 ${cnt('volunteer')}`, `Doctor ${cnt('doctor')} / Staff ${cnt('staff')} / Volunteer ${cnt('volunteer')}`)}</span></div>
        <div class="card kpi"><small>${tt('待审核报销', 'Awaiting review')}</small><b class="warn">${pending.length}</b><span>${tt('合计', 'Total')} ${money(pending.reduce((s, r) => s + r.amount, 0))}</span></div>
        <div class="card kpi"><small>${tt('本月收入', 'Income this month')}</small><b class="pos">${can('finance.view') ? money(cur.income) : '••••'}</b><span>${tt('捐款与资助', 'Donations and grants')}</span></div>
        <div class="card kpi"><small>${tt('本月支出', 'Expenses this month')}</small><b>${can('finance.view') ? money(cur.expense) : '••••'}</b><span>${can('finance.view') ? tt('结余 ', 'Net ') + money(cur.income - cur.expense) : tt('需账本权限', 'Ledger access needed')}</span></div></div>
      <div class="grid g-main"><div class="grid" style="align-content:start">
        ${can('reimb.review') || can('reimb.viewAll') ? `<div class="card"><div class="card-h"><h3>${tt('等待审核的报销', 'Waiting for review')}</h3><a href="#/reimb">${tt('全部报销', 'All reimbursements')}</a></div>
          ${pending.slice(0, 6).map(r => `<a class="list-row" href="#/reimb/${r.id}">${avatar(C.person(r.personId), 'sm')}<span class="t"><b>${esc(r.title)}</b><small>${pname(C.person(r.personId))}${CM()}${U.ago(r.submittedAt)}${tt('提交', ' ')}</small></span>${r.personId === acc.personId ? `<span class="tag">${tt('本人申请', 'Your own')}</span>` : ''}<span class="amt">${money(r.amount)}</span></a>`).join('') || `<div class="empty">${tt('暂无待审核报销', 'Nothing waiting')}</div>`}</div>`
        : `<div class="card"><div class="card-h"><h3>${tt('我的报销', 'My reimbursements')}</h3><a href="#/reimb/new">${tt('提交报销', 'New claim')}</a></div>${myReimbs.map(r => `<a class="list-row" href="#/reimb/${r.id}"><span class="t"><b>${esc(r.title)}</b><small>${r.id} · ${U.date(r.date)}</small></span>${rStatus(r.status)}<span class="amt">${money(r.amount)}</span></a>`).join('') || `<div class="empty">${tt('暂无', 'None yet')}</div>`}</div>`}
        ${can('finance.view') ? `<div class="card"><div class="card-h"><h3>${tt('近六个月收支', 'Income and expenses, last 6 months')}</h3><a href="#/ledger">${tt('打开账本', 'Open ledger')}</a></div><div class="card-b"><div class="legend"><span><i style="background:#2785b5"></i>${tt('收入', 'Income')}</span><span><i style="background:#c9a066"></i>${tt('支出', 'Expenses')}</span></div>${bars(m)}</div></div>` : ''}
      </div><div class="grid" style="align-content:start">
        <div class="card"><div class="card-h"><h3>${tt('即将开展的活动', 'Upcoming events')}</h3>${can('content.activities') ? `<a href="#/activities">${tt('活动管理', 'Manage')}</a>` : ''}</div>
          ${up.map(a => { const d = new Date(a.start); return `<a class="list-row" href="${can('content.activities') ? '#/activities/' + a.id : 'index.html#/event/' + a.id}"><span class="cal"><small>${monthName(d.getMonth() + 1)}</small><b>${d.getDate()}</b></span><span class="t"><b>${esc(C.L(a, 'title'))} ${a.status === 'draft' ? `<span class="tag">${t('statusDraft')}</span>` : ''}</b><small>${U.date(a.start, { weekday: true }).replace(/^\d+年/, '')} ${U.time(a.start)}${CM()}${esc(C.L(a, 'location'))}<br>${U.en() ? a.staff.length + ' people assigned' : '已安排 ' + a.staff.length + ' 位工作人员'}</small></span></a>`; }).join('') || `<div class="empty">${tt('暂无', 'None')}</div>`}</div>
        <div class="card"><div class="card-h"><h3>${tt('最近动态', 'Recent activity')}</h3></div><div class="feed">${C.db.audit.slice(0, 8).map(a => `<div>${avatar(C.person(a.by), 'sm')}<span><b>${pname(C.person(a.by))}</b> ${tt(...(AUDIT[a.action] || [a.action, a.action]))} ${esc(a.target || '')}${a.amount != null ? ` (${money(Math.abs(a.amount))})` : ''}<small>${U.ago(a.at)}</small></span></div>`).join('')}</div></div>
      </div></div>`;
  }

  /* ------------------------------------------------------------ people */
  function people() {
    const list = C.peopleFor(acc);
    const tabs = [['all', t('all')], ['doctor', t('doctor')], ['staff', t('staff')], ['volunteer', t('volunteer')]];
    const q = state.peopleQ.trim().toLowerCase();
    const rows = list.filter(p => (state.peopleTab === 'all' || p.types.includes(state.peopleTab)) && (!q || [p.name, p.nameEn, p.title, p.titleEn, p.dept, p.phone || ''].join(' ').toLowerCase().includes(q)));
    rows.sort((a, b) => state.peopleSort === 'joined' ? b.joined.localeCompare(a.joined) : a.name.localeCompare(b.name, 'zh'));
    const showContact = can('people.contact');
    return `<div class="page-h"><div><h1>${t('people')}</h1><p>${tt('机构所有人员的个人资料，以及他们的活动和报销记录。', 'Everyone in the organization, with their activity and reimbursement history.')}</p></div><div class="acts">${can('people.edit') ? `<button class="btn btn-primary" data-act="person-edit">${icon('plus')}${tt('新增人员', 'Add person')}</button>` : ''}</div></div>
      <div class="card"><div class="tabs">${tabs.map(([k, l]) => `<button data-tab-people="${k}" class="${state.peopleTab === k ? 'on' : ''}">${l}<span class="cnt">${k === 'all' ? list.length : list.filter(p => p.types.includes(k)).length}</span></button>`).join('')}</div>
      <div class="toolbar"><label class="search">${icon('search')}<input class="input" data-model="peopleQ" value="${esc(state.peopleQ)}" placeholder="${tt('搜索姓名、职称或电话', 'Search name, title or phone')}"></label><select class="input" data-model="peopleSort"><option value="name" ${state.peopleSort === 'name' ? 'selected' : ''}>${tt('按姓名', 'By name')}</option><option value="joined" ${state.peopleSort === 'joined' ? 'selected' : ''}>${tt('按加入日期', 'By join date')}</option></select><span class="muted small">${U.en() ? rows.length + ' people' : '共 ' + rows.length + ' 人'}</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>${tt('姓名', 'Name')}</th><th>${tt('身份', 'Roles')}</th><th>${tt('职称 / 科室', 'Title / Dept')}</th><th>${tt('电话', 'Phone')}</th><th>${tt('参与活动', 'Activity')}</th><th>${tt('报销单', 'Claims')}</th><th>${tt('加入日期', 'Joined')}</th><th>${tt('官网', 'Website')}</th></tr></thead>
      <tbody>${rows.map(p => { const s = C.personStats(p.id); return `<tr><td><a href="#/people/${p.id}" class="who" style="color:inherit">${avatar(p)}<b>${pname(p)}</b></a></td><td>${U.typeTags(p)}</td><td>${esc(C.L(p, 'title'))}<br><small class="muted">${esc(C.L(p, 'dept'))}</small></td><td class="num">${showContact ? esc(p.phone) : `<span class="locked">${icon('lock')}${tt('无权限', 'Restricted')}</span>`}</td><td>${U.en() ? `${s.activities} events, ${s.hours} h` : `${s.activities} 场，${s.hours} 小时`}</td><td>${s.reimbCount}</td><td>${U.date(p.joined)}</td><td>${p.public ? `<span class="st st-ok">${t('public')}</span>` : `<span class="st st-draft">${t('private')}</span>`}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  }
  function personDetail(id) {
    const p = C.peopleFor(acc).find(x => x.id === id); if (!p) return notFound();
    const s = C.personStats(id); const tab = state.profileTab;
    const reimbs = C.db.reimbursements.filter(r => r.personId === id);
    const atts = C.db.attendance.filter(a => a.personId === id).sort((a, b) => b.date.localeCompare(a.date));
    const fin = C.db.ledger.filter(l => l.personId === id);
    const acts = C.db.activities.filter(a => a.staff.some(x => x.personId === id) || atts.some(x => x.activityId === a.id));
    const thisMonth = C.today().slice(0, 7); const monthAtt = atts.filter(a => a.date.startsWith(thisMonth) && a.status === 'approved');
    const tabs = [['overview', tt('概览', 'Overview')], ['acts', tt('活动记录', 'Events') + ` ${acts.length}`], ['reimb', tt('报销记录', 'Claims') + ` ${reimbs.length}`], ['att', tt('考勤记录', 'Attendance') + ` ${atts.length}`], ['fin', tt('财务流水', 'Ledger') + ` ${fin.length}`]];
    const showContact = can('people.contact');
    const timeline = [...reimbs.map(r => ({ at: r.submittedAt, text: tt(`提交报销：${r.title}`, `Claim: ${r.title}`), sub: money(r.amount) })), ...atts.map(a => ({ at: a.date, text: a.activityId ? `“${actName(a.activityId)}”` : tt('日常工作', 'Regular work'), sub: U.hours(a.hours) }))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
    let body = '';
    if (tab === 'overview') body = `<div class="grid g2"><div class="card"><div class="card-h"><h3>${tt('个人信息', 'Profile')}</h3></div><div class="card-b kv">
        <div><small>${tt('专长', 'Specialty')}</small>${esc(C.L(p, 'specialty')) || '—'}</div><div><small>${tt('语言', 'Languages')}</small>${esc(p.languages.join('、'))}</div>
        <div><small>${tt('加入日期', 'Joined')}</small>${U.date(p.joined)}</div><div><small>${tt('官网', 'Website')}</small>${p.public ? t('public') : t('private')}</div>
        <div class="full"><small>${tt('简介', 'Bio')}</small>${esc(C.L(p, 'bio')) || '—'}</div></div>
        <div class="card-h" style="border-top:1px solid var(--line-2)"><h3>${tt('联系方式', 'Contact')} ${icon('lock')}</h3></div><div class="card-b kv">${showContact ? `<div><small>${tt('电话', 'Phone')}</small>${esc(p.phone)}</div><div><small>${tt('邮箱', 'Email')}</small>${esc(p.email)}</div><div><small>${tt('住址', 'Address')}</small>${esc(p.address) || '—'}</div><div><small>${tt('紧急联系人', 'Emergency contact')}</small>${esc(p.emergency) || '—'}</div>` : `<div class="full locked">${icon('lock')}${tt('需要“查看联系方式”权限才能看到。', 'You need the “View contact details” permission.')}</div>`}</div></div>
        <div class="card"><div class="card-h"><h3>${tt('最近记录', 'Recent records')}</h3></div><div class="card-b"><ul class="log">${timeline.map(x => `<li>${esc(x.text)}<small>${U.date(x.at)} · ${x.sub}</small></li>`).join('') || `<div class="empty">${t('none')}</div>`}</ul></div></div></div>`;
    if (tab === 'acts') body = `<div class="card"><table class="tbl"><thead><tr><th>${tt('活动', 'Event')}</th><th>${tt('日期', 'Date')}</th><th>${tt('角色', 'Role')}</th><th>${tt('时长', 'Hours')}</th></tr></thead><tbody>${acts.map(a => { const st = a.staff.find(x => x.personId === id); const h = atts.filter(x => x.activityId === a.id && x.status === 'approved').reduce((s, x) => s + x.hours, 0); return `<tr><td>${esc(C.L(a, 'title'))}</td><td>${U.date(a.start)}</td><td>${st ? tt(...ROLE_IN_ACT[st.role]) : '—'}</td><td>${h ? U.hours(h) : '—'}</td></tr>`; }).join('') || `<tr><td colspan="4" class="empty">${t('none')}</td></tr>`}</tbody></table></div>`;
    if (tab === 'reimb') body = `<div class="card">${reimbTable(reimbs)}</div>`;
    if (tab === 'att') body = `<div class="card">${attTable(atts)}</div>`;
    if (tab === 'fin') body = `<div class="card">${can('finance.view') ? ledgerTable(fin) : `<div class="empty">${tt('需要账本权限', 'Ledger access needed')}</div>`}</div>`;
    return `<a class="back-link" href="#/people">← ${t('people')}</a><div class="card" style="margin-bottom:16px"><div class="profile-h">${avatar(p, 'xl')}<div style="flex:1"><h2>${pname(p)}</h2><div class="sub">${esc(C.L(p, 'title'))} · ${esc(C.L(p, 'dept'))}</div><div style="margin-top:6px">${U.typeTags(p)} ${p.public ? `<span class="st st-ok">${tt('官网公开', 'On website')}</span>` : ''}</div></div>${can('people.edit') ? `<button class="btn" data-act="person-edit" data-id="${p.id}">${icon('pencil')}${tt('编辑档案', 'Edit')}</button>` : ''}</div>
      <div class="profile-kpis"><div><small>${tt('参与活动', 'Events')}</small><b>${U.en() ? s.activities : s.activities + ' 场'}</b></div><div><small>${tt('服务时长', 'Hours served')}</small><b>${U.hours(s.hours)}</b></div><div><small>${tt('本月出勤', 'This month')}</small><b>${U.en() ? `${monthAtt.length} days, ${monthAtt.reduce((x, a) => x + a.hours, 0)} h` : `${monthAtt.length} 天 · ${monthAtt.reduce((x, a) => x + a.hours, 0)} 小时`}</b></div><div><small>${tt('已报销', 'Reimbursed')}</small><b>${money(s.paid)}</b></div></div></div>
      <div class="tabs" style="background:#fff;border:1px solid var(--line);border-radius:12px 12px 0 0;margin-bottom:16px">${tabs.map(([k, l]) => `<button data-tab-profile="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`;
  }
  function personForm(id) {
    const p = id ? C.person(id) : { types: ['volunteer'], languages: ['普通话'], public: false };
    const L = ['普通话', '粤语', '英语'];
    modal(id ? tt('编辑档案', 'Edit profile') : tt('新增人员', 'Add person'), `<form id="person-form" data-id="${id || ''}">
      <div class="row2"><div class="field"><label>${tt('中文姓名', 'Chinese name')} *</label><input class="input" name="name" value="${esc(p.name)}" required></div><div class="field"><label>${tt('英文姓名', 'English name')}</label><input class="input" name="nameEn" value="${esc(p.nameEn)}"></div></div>
      <div class="field"><span class="label">${tt('身份（可多选）', 'Roles (any)')}</span><div style="display:flex;gap:16px">${['staff', 'doctor', 'volunteer'].map(k => `<label class="check"><input type="checkbox" name="types" value="${k}" ${p.types.includes(k) ? 'checked' : ''}>${t(k)}</label>`).join('')}</div></div>
      <div class="row2"><div class="field"><label>${tt('职称', 'Title')}</label><input class="input" name="title" value="${esc(p.title)}"></div><div class="field"><label>${tt('职称（英文）', 'Title (English)')}</label><input class="input" name="titleEn" value="${esc(p.titleEn)}"></div></div>
      <div class="row2"><div class="field"><label>${tt('科室 / 部门', 'Department')}</label><input class="input" name="dept" value="${esc(p.dept)}"></div><div class="field"><label>${tt('专长', 'Specialty')}</label><input class="input" name="specialty" value="${esc(p.specialty)}"></div></div>
      <div class="field"><span class="label">${tt('语言', 'Languages')}</span><div style="display:flex;gap:16px">${L.map(l => `<label class="check"><input type="checkbox" name="languages" value="${l}" ${p.languages.includes(l) ? 'checked' : ''}>${l}</label>`).join('')}</div></div>
      ${can('people.contact') ? `<div class="row2"><div class="field"><label>${tt('电话', 'Phone')}</label><input class="input" name="phone" value="${esc(p.phone)}"></div><div class="field"><label>${tt('邮箱', 'Email')}</label><input class="input" name="email" value="${esc(p.email)}"></div></div><div class="row2"><div class="field"><label>${tt('住址', 'Address')}</label><input class="input" name="address" value="${esc(p.address)}"></div><div class="field"><label>${tt('紧急联系人', 'Emergency contact')}</label><input class="input" name="emergency" value="${esc(p.emergency)}"></div></div>` : ''}
      <div class="field"><label>${tt('简介', 'Bio')}</label><textarea class="input" name="bio">${esc(p.bio)}</textarea></div>
      <label class="check"><input type="checkbox" name="public" ${p.public ? 'checked' : ''}> ${tt('在官网“医生与团队”公开（不含联系方式）', 'List on the website (contact details are never shown)')}</label></form>`,
      `<button class="btn" data-close>${t('cancel')}</button><button class="btn btn-primary" form="person-form">${t('save')}</button>`, true);
  }

  /* ------------------------------------------------------------ reimbursements */
  function reimbTable(rows) {
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${tt('单号', 'No.')}</th><th>${tt('申请人', 'Claimant')}</th><th>${tt('事项', 'Item')}</th><th class="r">${tt('金额', 'Amount')}</th><th>${tt('消费日期', 'Date')}</th><th>${tt('状态', 'Status')}</th><th>${tt('审核人', 'Reviewer')}</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><a class="id" href="#/reimb/${r.id}">${r.id}</a></td><td>${who(r.personId)}</td><td><b>${esc(r.title)}</b> <small class="muted">📎${r.receipts.length}</small><br><small class="muted">${r.activityId ? actName(r.activityId) : esc(cat(r.category))}${r.enteredBy !== r.personId ? ' · ' + tt('代为录入', 'entered by ') + (U.en() ? pname(C.person(r.enteredBy)) : '') : ''}</small></td><td class="r num"><b>${money(r.amount)}</b></td><td>${U.date(r.date)}</td><td>${rStatus(r.status)}</td><td>${r.reviewer ? pname(C.person(r.reviewer)) : '—'}</td>
      <td class="r">${r.status === 'pending' && can('reimb.review') ? (r.personId === acc.personId ? `<small class="muted">${tt('本人', 'Yours')}</small>` : `<a class="btn btn-primary btn-sm" href="#/reimb/${r.id}">${tt('审核', 'Review')}</a>`) : r.status === 'approved' && can('reimb.pay') && r.personId !== acc.personId ? `<a class="btn btn-sm" href="#/reimb/${r.id}">${tt('打款', 'Pay')}</a>` : `<a class="btn btn-ghost btn-sm" href="#/reimb/${r.id}">${t('details')}</a>`}</td></tr>`).join('') || `<tr><td colspan="8" class="empty">${tt('没有记录', 'No records')}</td></tr>`}</tbody></table></div>`;
  }
  function reimb() {
    const all = C.reimbsFor(acc);
    const by = s => all.filter(r => r.status === s);
    const tabs = [['pending', t('statusPending')], ['approved', t('statusApproved')], ['paid', t('statusPaid')], ['rejected', t('statusRejected')], ['all', t('all')]];
    const q = state.reimbQ.trim().toLowerCase();
    const rows = (state.reimbTab === 'all' ? all : by(state.reimbTab)).filter(r => !q || [r.id, r.title, C.person(r.personId).name, C.person(r.personId).nameEn].join(' ').toLowerCase().includes(q));
    return `<div class="page-h"><div><h1>${t('reimb')}</h1><p>${tt('每笔报销都需由申请人以外的人审核通过，才能打款。', 'Every claim must be approved by someone other than the claimant before payment.')}</p></div><div class="acts"><a class="btn btn-primary" href="#/reimb/new">${icon('plus')}${tt('提交报销', 'New claim')}</a></div></div>
      <div class="flow"><div><i>1</i><span><b>${tt('提交申请', 'Submit')}</b><small>${tt('填写事项、金额并附上票据', 'Item, amount and receipts')}</small></span><span class="n">${all.length}</span></div>
        <div><i>2</i><span><b>${tt('他人审核', 'Reviewed by another')}</b><small>${tt('审核人不能是申请人本人', 'Never the claimant')}</small></span><span class="n">${by('pending').length}</span></div>
        <div><i>3</i><span><b>${tt('财务打款', 'Paid')}</b><small>${tt('确认打款，自动记入账本', 'Posts to the ledger')}</small></span><span class="n">${by('paid').length}</span></div>
        <div class="rej"><i>✕</i><span><b>${t('statusRejected')}</b><small>${tt('申请人修改后可重新提交', 'Claimant can fix and resubmit')}</small></span><span class="n">${by('rejected').length}</span></div></div>
      <div class="card"><div class="tabs">${tabs.map(([k, l]) => `<button data-tab-reimb="${k}" class="${state.reimbTab === k ? 'on' : ''}">${l}<span class="cnt">${k === 'all' ? all.length : by(k).length}</span></button>`).join('')}</div>
        <div class="toolbar"><label class="search">${icon('search')}<input class="input" data-model="reimbQ" value="${esc(state.reimbQ)}" placeholder="${tt('搜索单号、事项或申请人', 'Search number, item or claimant')}"></label></div>
        ${reimbTable(rows)}<div class="tbl-foot">${U.en() ? `${rows.length} claims, total` : `共 ${rows.length} 笔，合计`} <b>${money(rows.reduce((s, r) => s + r.amount, 0))}</b></div></div>`;
  }
  function receiptTile(r, i, removable) {
    const x = r.receipts[i];
    const inner = x.kind === 'demo' ? `<div class="demo-rc"><b>${tt('收据', 'RECEIPT')}</b>${esc(r.title)}<br>${'-'.repeat(18)}<br>${tt('合计', 'TOTAL')} ${money(r.amount)}<br>${U.date(r.date)}</div>` : x.kind === 'pdf' ? `<div class="demo-rc" style="text-align:center">${icon('note')}<br>${esc(x.name)}</div>` : `<img src="${x.data}" alt="${esc(x.name)}">`;
    return `<div class="rc" data-act="receipt-view" data-id="${r.id}" data-i="${i}">${inner}${removable ? `<button class="x" data-act="receipt-remove" data-id="${r.id}" data-i="${i}" title="${tt('删除', 'Remove')}">${icon('x')}</button>` : ''}</div>`;
  }
  function reimbDetail(id) {
    const r = C.db.reimbursements.find(x => x.id === id);
    if (!r || !(can('reimb.viewAll') || r.personId === acc.personId || r.enteredBy === acc.personId)) return notFound();
    const mine = r.personId === acc.personId || r.enteredBy === acc.personId;
    const canSee = C.canSeeReceipts(r, acc);
    const editable = mine && ['pending', 'rejected'].includes(r.status);
    const step = (done, bad, label, sub) => `<div class="${done ? 'done' : ''} ${bad ? 'bad' : ''}"><i>${icon(bad ? 'x' : done ? 'check' : 'clock')}</i><b>${label}</b><small>${sub || ''}</small></div>`;
    const le = r.ledgerId && C.db.ledger.find(l => l.id === r.ledgerId);
    let actions = '';
    if (r.status === 'pending' && can('reimb.review')) actions = r.personId === acc.personId ? `<div class="rule">${icon('lock')}<span>${tt('申请人不能审核自己的报销，需由其他有审核权限的人处理。', 'You cannot review your own claim. Another reviewer must handle it.')}</span></div>` : `<button class="btn btn-danger" data-act="reimb-reject" data-id="${r.id}">${t('reject')}</button><button class="btn btn-ok" data-act="reimb-approve" data-id="${r.id}">${icon('check')}${t('approve')}</button>`;
    if (r.status === 'approved' && can('reimb.pay')) actions = r.personId === acc.personId ? `<div class="rule">${icon('lock')}<span>${tt('不能为本人的报销确认打款。', 'You cannot pay your own claim.')}</span></div>` : `<button class="btn btn-primary" data-act="reimb-pay" data-id="${r.id}">${icon('check')}${t('pay')} ${money(r.amount)}</button>`;
    if (r.status === 'rejected' && mine) actions = `<a class="btn btn-primary" href="#/reimb/new?from=${r.id}">${icon('pencil')}${tt('修改后重新提交', 'Fix and resubmit')}</a>`;
    return `<a class="back-link" href="#/reimb">← ${t('reimb')}</a>
      <div class="page-h"><div><small class="muted num">${r.id}</small><h1>${esc(r.title)}</h1><p style="margin-top:6px">${rStatus(r.status)} <span class="tag">${esc(cat(r.category))}</span></p></div><div style="text-align:right"><div style="font-size:28px;font-weight:700" class="num">${money(r.amount)}</div><div class="acts" style="margin-top:8px;justify-content:flex-end">${actions}</div></div></div>
      <div class="grid g-side"><div class="grid" style="align-content:start">
        <div class="card"><div class="card-b"><div class="stepper">${step(true, false, tt('提交申请', 'Submitted'), U.dateTime(r.submittedAt))}${step(['approved', 'paid'].includes(r.status), r.status === 'rejected', r.status === 'rejected' ? t('statusRejected') : tt('审核通过', 'Approved'), r.reviewer ? pname(C.person(r.reviewer)) + CM() + U.dateTime(r.reviewedAt) : '')}${step(r.status === 'paid', false, tt('财务打款', 'Paid'), r.payer ? pname(C.person(r.payer)) + CM() + U.dateTime(r.paidAt) : '')}</div>
          ${r.status === 'rejected' ? `<div class="rule" style="margin-top:14px;background:var(--red-50);border-color:var(--red);color:var(--red)">${tt('驳回原因：', 'Reason: ')}${esc(r.rejectReason)}</div>` : ''}</div></div>
        <div class="card"><div class="card-h"><h3>${tt('报销信息', 'Details')}</h3></div><div class="card-b kv">
          <div><small>${tt('申请人', 'Claimant')}</small>${who(r.personId, (C.person(r.personId).types.map(t).join(' / ')))}</div><div><small>${tt('消费日期', 'Date')}</small>${U.date(r.date)}</div>
          <div><small>${tt('关联活动', 'Event')}</small>${r.activityId ? `<a href="#/activities/${r.activityId}">${actName(r.activityId)}</a>` : '—'}</div><div><small>${tt('类别', 'Category')}</small>${esc(cat(r.category))}</div>
          <div class="full"><small>${tt('说明', 'Notes')}</small>${esc(r.note) || '—'}</div>
          ${r.enteredBy !== r.personId ? `<div class="full"><small>${tt('录入人', 'Entered by')}</small>${pname(C.person(r.enteredBy))} ${tt('代为录入', '(on behalf)')}</div>` : ''}</div></div>
        <div class="card"><div class="card-h"><h3>${tt('票据', 'Receipts')} ${r.receipts.length}</h3><small class="muted">${tt('点击图片放大查看', 'Click to enlarge')}</small></div><div class="card-b">
          ${canSee ? `<div class="receipts">${r.receipts.map((_, i) => receiptTile(r, i, editable && r.receipts.length > 1)).join('')}${editable && r.receipts.length < 6 ? `<label class="drop">${icon('upload')}${tt('补传票据', 'Add receipt')}<input type="file" accept="image/*,application/pdf" capture="environment" multiple hidden data-upload-to="${r.id}"></label>` : ''}</div>` : `<div class="rc-locked">${icon('lock')}${tt('只有申请人、录入人和有“查看全部报销”权限的人能打开票据。', 'Only the claimant, the person who entered it, and people with “View all reimbursements” can open receipts.')}</div>`}</div></div>
      </div><div class="grid" style="align-content:start">
        <div class="card"><div class="card-h"><h3>${tt('账本记录', 'Ledger entry')}</h3></div><div class="card-b">${le ? `<p style="margin:0 0 8px">${U.en() ? `Posted to the ledger on ${U.date(le.date)} as “Reimbursements”.` : `已在 ${U.date(le.date)} 记入财务账本“报销支出”。`}</p>${can('finance.view') ? `<a href="#/ledger">${tt('在账本中查看', 'View in ledger')}</a>` : ''}` : `<span class="muted">${tt('打款后自动生成', 'Created automatically on payment')}</span>`}</div></div>
        <div class="card"><div class="card-h"><h3>${tt('操作记录', 'History')}</h3></div><div class="card-b"><ul class="log">${r.log.slice().reverse().map(l => `<li><b>${pname(C.person(l.by))}</b> ${actionText(l)} ${l.amount != null ? r.id + ' (' + money(l.amount) + ')' : ''}${l.note ? `：${esc(l.note)}` : ''}<small>${U.dateTime(l.at)}</small></li>`).join('')}</ul></div></div>
      </div></div>`;
  }
  function reimbNew(q) {
    const from = q.get('from') && C.db.reimbursements.find(r => r.id === q.get('from') && r.status === 'rejected');
    const r = from || { personId: acc.personId, title: '', category: '活动物资', amount: '', date: C.today(), activityId: '', note: '', receipts: [] };
    if (!state._newFor || state._newFor !== (from ? from.id : 'new')) { state.newReceipts = from ? from.receipts.slice() : []; state._newFor = from ? from.id : 'new'; }
    const proxy = can('reimb.proxy') && !from;
    return `<a class="back-link" href="#/reimb">← ${t('reimb')}</a><div class="page-h"><div><h1>${from ? tt('修改并重新提交', 'Fix and resubmit') + ' ' + from.id : tt('提交报销', 'New claim')}</h1><p>${tt('提交后由其他有权限的人审核，通过后财务打款。', 'Someone else reviews it, then finance pays it.')}</p></div></div>
      <div class="grid g-side"><div class="card"><div class="card-b"><form id="reimb-form" data-from="${from ? from.id : ''}">
        <div class="field"><label>${tt('申请人', 'Claimant')}</label>${proxy ? `<select class="input" name="personId">${C.db.people.map(p => `<option value="${p.id}" ${p.id === acc.personId ? 'selected' : ''}>${pname(p)}${p.id === acc.personId ? tt('（本人）', ' (me)') : ''}</option>`).join('')}</select><small>${tt('替不便使用手机的人员录入纸质单据时，选择对应申请人，记录会标注“代为录入”。', 'To enter a paper claim for someone else, pick them here. The record will show it was entered on their behalf.')}</small>` : `<input class="input" value="${pname(C.person(r.personId))}" disabled>`}</div>
        <div class="field"><label>${tt('报销事项', 'Item')} *</label><input class="input" name="title" value="${esc(r.title)}" required placeholder="${tt('例如：义诊活动饮用水', 'e.g. Water for the health fair')}"></div>
        <div class="row2"><div class="field"><label>${tt('类别', 'Category')}</label><select class="input" name="category">${C.db.categories.expense.filter(c => !['人员薪酬', '场地租金', '报销支出'].includes(c)).map(c => `<option value="${c}" ${c === r.category ? 'selected' : ''}>${cat(c)}</option>`).join('')}</select></div><div class="field"><label>${tt('金额（美元）', 'Amount (USD)')} *</label><input class="input" type="number" step="0.01" min="0.01" name="amount" value="${r.amount}" required></div></div>
        <div class="row2"><div class="field"><label>${tt('消费日期', 'Date')} *</label><input class="input" type="date" name="date" value="${r.date}" max="${C.today()}" required></div><div class="field"><label>${tt('关联活动', 'Event')}</label><select class="input" name="activityId"><option value="">${tt('不关联', 'None')}</option>${C.db.activities.map(a => `<option value="${a.id}" ${a.id === r.activityId ? 'selected' : ''}>${esc(C.L(a, 'title'))}</option>`).join('')}</select><small>${tt('关联后，活动页会自动统计相关报销金额。', 'The event page totals its linked claims.')}</small></div></div>
        <div class="field"><label>${tt('说明', 'Notes')}</label><textarea class="input" name="note" placeholder="${tt('用途、数量等', 'Purpose, quantity…')}">${esc(r.note)}</textarea></div>
        <div class="field"><span class="label">${tt('票据', 'Receipts')} * <small>${tt('照片或 PDF，每单最多 6 个', 'Photos or PDF, up to 6')}</small></span><div class="receipts" id="new-receipts"></div></div>
        <div style="display:flex;gap:8px;justify-content:flex-end"><a class="btn" href="#/reimb">${t('cancel')}</a><button class="btn btn-primary">${t('submit')} ${icon('arrow')}</button></div></form></div></div>
      <div class="grid" style="align-content:start"><div class="card card-b"><h3 style="font-size:14px;margin-bottom:10px">${tt('票据上传', 'Receipts')}</h3><ul class="log"><li><b>${tt('必须附票据', 'Required')}</b><small>${tt('照片或 PDF，每单最多 6 个。', 'Photo or PDF, up to 6 per claim.')}</small></li><li><b>${tt('手机直接拍照', 'Snap with your phone')}</b><small>${tt('照片在浏览器端自动压缩，上传快、省空间。', 'Photos are compressed in the browser.')}</small></li><li><b>${tt('审核前可补传或删除', 'Edit before review')}</b><small>${tt('提交后、审核前仍可补传或删除票据。', 'Add or remove receipts until reviewed.')}</small></li></ul></div>
        <div class="rule">${icon('lock')}<span><b>${tt('核心规则', 'Core rule')}</b><br>${tt('申请人不能审核自己的报销。这条规则写在数据层，绕过页面也无法违反。', 'Claimants can never review their own claims. The rule lives in the data layer, not just the page.')}</span></div></div></div>`;
  }
  function drawNewReceipts() {
    const box = document.getElementById('new-receipts'); if (!box) return;
    box.innerHTML = state.newReceipts.map((x, i) => `<div class="rc">${x.kind === 'image' ? `<img src="${x.data}">` : x.kind === 'pdf' ? `<div class="demo-rc" style="text-align:center">${icon('note')}<br>${esc(x.name)}</div>` : `<div class="demo-rc"><b>${tt('收据', 'RECEIPT')}</b>${esc(x.name)}</div>`}<button type="button" class="x" data-act="new-receipt-remove" data-i="${i}">${icon('x')}</button></div>`).join('') +
      (state.newReceipts.length < 6 ? `<label class="drop">${icon('upload')}${tt('拍照或选择文件', 'Take photo or choose file')}<input type="file" accept="image/*,application/pdf" capture="environment" multiple hidden data-upload-new></label>` : '');
  }

  /* ------------------------------------------------------------ attendance */
  function attTable(rows, withActions) {
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${tt('编号', 'No.')}</th><th>${tt('人员', 'Person')}</th><th>${tt('日期', 'Date')}</th><th>${tt('时长', 'Hours')}</th><th>${tt('关联活动', 'Event')}</th><th>${tt('状态', 'Status')}</th><th>${tt('审核人', 'Reviewer')}</th>${withActions ? '<th></th>' : ''}</tr></thead><tbody>
      ${rows.map(a => `<tr><td><a class="id" href="#/attendance/${a.id}">${a.id}</a></td><td>${who(a.personId)}</td><td>${U.date(a.date, { weekday: true })}</td><td class="num">${U.hours(a.hours)}${a.correction && a.correction.status === 'pending' ? ` → <b>${U.hours(a.correction.hours)}</b>` : ''}</td><td>${a.activityId ? actName(a.activityId) : '—'}</td><td>${aStatus(a)}</td><td>${a.reviewer ? pname(C.person(a.reviewer)) : '—'}</td>
      ${withActions ? `<td class="r" style="white-space:nowrap">${(a.status === 'pending' || (a.correction && a.correction.status === 'pending')) && can('att.review') && a.personId !== acc.personId ? `<button class="btn btn-sm btn-danger" data-act="att-reject" data-id="${a.id}">${t('reject')}</button> <button class="btn btn-sm btn-ok" data-act="att-approve" data-id="${a.id}">${t('approve')}</button>` : `<a class="btn btn-ghost btn-sm" href="#/attendance/${a.id}">${t('details')}</a>`}</td>` : ''}</tr>`).join('') || `<tr><td colspan="8" class="empty">${tt('没有记录', 'No records')}</td></tr>`}</tbody></table></div>`;
  }
  function attendance() {
    const all = C.attendanceFor(acc).slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const isCorr = a => a.correction && a.correction.status === 'pending';
    const tabs = [['pending', t('statusPending'), a => a.status === 'pending'], ['correction', tt('更正申请', 'Corrections'), isCorr], ['approved', t('statusApprovedAtt'), a => a.status === 'approved'], ['rejected', t('statusRejected'), a => a.status === 'rejected'], ['all', t('all'), () => true]];
    const tabFn = tabs.find(x => x[0] === state.attTab)[2];
    const thisM = C.today().slice(0, 7), lastM = C.addDays(thisM + '-01', -1).slice(0, 7);
    const q = state.attQ.trim().toLowerCase();
    const rows = all.filter(tabFn).filter(a => state.attMonth === 'all' || a.date.startsWith(state.attMonth === 'this' ? thisM : lastM)).filter(a => !q || [a.id, C.person(a.personId).name, C.person(a.personId).nameEn].join(' ').toLowerCase().includes(q));
    const appr = all.filter(a => a.status === 'approved');
    const attUrl = new URL('attendance.html', location.href).href;
    return `<div class="page-h"><div><h1>${t('attendance')}</h1><p>${tt('员工、医生与义工的工作时长登记。由本人以外的负责人确认。', 'Hours logged by staff, doctors and volunteers, confirmed by someone else.')}</p></div><div class="acts">${can('att.viewAll') ? `<button class="btn" data-act="att-export">${icon('download')}${t('export')}</button>` : ''}${can('att.edit') ? `<button class="btn" data-act="att-proxy">${icon('plus')}${tt('代录入', 'Enter for someone')}</button>` : ''}<a class="btn btn-primary" href="attendance.html" target="_blank">${icon('calendarCheck')}${tt('填写我的考勤', 'Log my hours')}</a></div></div>
      <div class="card" style="margin-bottom:16px"><div class="card-b" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:240px"><b>${tt('考勤系统地址', 'Attendance link')}</b><br><small class="muted">${tt('复制链接发到员工群，或做成二维码贴在前台。员工用后台同一个账号登录。', 'Share the link in your staff chat or print it as a QR code. Staff sign in with their usual account.')}</small></span><input class="input" style="flex:1;min-width:260px" value="${esc(attUrl)}" readonly><button class="btn" data-act="copy" data-text="${esc(attUrl)}">${icon('copy')}${tt('复制链接', 'Copy link')}</button><a class="btn btn-ghost" href="attendance.html" target="_blank">${icon('external')}</a></div></div>
      <div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><small>${t('statusPending')}</small><b class="warn">${all.filter(a => a.status === 'pending').length + all.filter(isCorr).length}</b><span>${tt('等待负责人确认', 'Waiting for a reviewer')}</span></div><div class="card kpi"><small>${tt('已通过记录', 'Approved records')}</small><b>${appr.length}</b><span>${tt('全部时间', 'All time')}</span></div><div class="card kpi"><small>${tt('已通过时长', 'Approved hours')}</small><b>${U.hours(appr.reduce((s, a) => s + a.hours, 0))}</b><span>${tt('全部时间', 'All time')}</span></div><div class="card kpi"><small>${tt('出勤人数', 'People')}</small><b>${new Set(appr.map(a => a.personId)).size}</b><span>${tt('有通过记录的人员', 'With approved hours')}</span></div></div>
      <div class="card"><div class="tabs">${tabs.map(([k, l, f]) => `<button data-tab-att="${k}" class="${state.attTab === k ? 'on' : ''}">${l}<span class="cnt">${all.filter(f).length}</span></button>`).join('')}</div>
        <div class="toolbar"><div class="tabs-pill" style="margin:0">${[['all', tt('全部时间', 'All time')], ['this', tt('本月', 'This month')], ['last', tt('上月', 'Last month')]].map(([k, l]) => `<button data-att-month="${k}" class="${state.attMonth === k ? 'on' : ''}">${l}</button>`).join('')}</div><label class="search">${icon('search')}<input class="input" data-model="attQ" value="${esc(state.attQ)}" placeholder="${tt('搜索姓名或编号', 'Search name or number')}"></label></div>
        ${attTable(rows, true)}<div class="tbl-foot">${U.en() ? `${rows.length} records,` : `共 ${rows.length} 条，`} <b>${U.hours(rows.reduce((s, a) => s + a.hours, 0))}</b></div></div>`;
  }
  function attDetail(id) {
    const a = C.attendanceFor(acc).find(x => x.id === id); if (!a) return notFound();
    const canEdit = can('att.edit') && a.personId !== acc.personId;
    const pendingCorr = a.correction && a.correction.status === 'pending';
    const canReview = can('att.review') && a.personId !== acc.personId && (a.status === 'pending' || pendingCorr);
    return `<a class="back-link" href="#/attendance">← ${t('attendance')}</a><div class="page-h"><div><small class="muted num">${a.id}</small><h1>${U.date(a.date, { weekday: true })}</h1><p style="margin-top:6px">${aStatus(a)}</p></div><div class="acts">${canReview ? `<button class="btn btn-danger" data-act="att-reject" data-id="${a.id}">${t('reject')}</button><button class="btn btn-ok" data-act="att-approve" data-id="${a.id}">${icon('check')}${pendingCorr ? tt('确认更正', 'Approve correction') : t('approve')}</button>` : ''}${a.personId === acc.personId && can('att.review') && a.status === 'pending' ? `<div class="rule">${icon('lock')}${tt('任何人都不能审核本人的考勤。', 'No one can review their own hours.')}</div>` : ''}</div></div>
      <div class="grid g-side"><div class="grid" style="align-content:start"><div class="card"><div class="card-h"><h3>${tt('考勤信息', 'Record')}</h3></div><div class="card-b kv"><div><small>${tt('人员', 'Person')}</small>${who(a.personId, C.person(a.personId).types.map(t).join(' / '))}</div><div><small>${tt('时长', 'Hours')}</small><b>${U.hours(a.hours)}</b></div><div><small>${tt('日期', 'Date')}</small>${U.date(a.date, { weekday: true })}</div><div><small>${tt('关联活动', 'Event')}</small>${a.activityId ? actName(a.activityId) + ` <span class="tag">${C.activity(a.activityId).code}</span>` : '—'}</div><div class="full"><small>${tt('备注', 'Note')}</small>${esc(a.note) || '—'}</div>${a.rejectReason ? `<div class="full"><small>${tt('驳回原因', 'Reason')}</small>${esc(a.rejectReason)}</div>` : ''}</div></div>
        ${pendingCorr ? `<div class="card"><div class="card-h"><h3>${tt('更正申请', 'Correction request')}</h3><span class="st st-pending">${t('statusPending')}</span></div><div class="card-b kv"><div><small>${tt('更正为', 'Change to')}</small>${U.date(a.correction.date)} · <b>${U.hours(a.correction.hours)}</b></div><div><small>${tt('原因', 'Reason')}</small>${esc(a.correction.note)}</div></div></div>` : ''}
        <div class="card"><div class="card-h"><h3>${tt('操作记录', 'History')}</h3></div><div class="card-b"><ul class="log">${a.log.slice().reverse().map(l => `<li><b>${pname(C.person(l.by))}</b> ${actionText(l)}${l.before ? `：${U.hours(l.before.hours)} → ${U.hours(l.after.hours)}` : l.hours ? ` ${U.hours(l.hours)}` : ''}${l.note ? `（${esc(l.note)}）` : ''}<small>${U.dateTime(l.at)}</small></li>`).join('')}</ul></div></div></div>
        <div class="card" style="align-self:start"><div class="card-h"><h3>${tt('直接修改', 'Edit')}</h3></div><div class="card-b">${canEdit ? `<form id="att-edit" data-id="${a.id}"><div class="field"><label>${tt('日期', 'Date')}</label><input class="input" type="date" name="date" value="${a.date}" max="${C.today()}"></div><div class="field"><label>${tt('工作时长（小时）', 'Hours')}</label><input class="input" type="number" name="hours" step="0.25" min="0.25" max="24" value="${a.hours}"></div><div class="field"><label>${tt('修改原因', 'Reason')} *</label><textarea class="input" name="reason" required placeholder="${tt('修改前后内容会写入操作记录，本人可见', 'Before/after values are logged and visible to the person')}"></textarea></div><button class="btn btn-primary" style="width:100%">${t('save')}</button></form>` : `<div class="locked">${icon('lock')}${a.personId === acc.personId ? tt('不能修改本人的考勤；如有错误，请在考勤系统中申请更正。', 'You cannot edit your own hours. Request a correction in the attendance app.') : tt('需要“编辑与代录考勤”权限', 'Needs the “Edit and enter attendance” permission')}</div>`}</div></div></div>`;
  }

  /* ------------------------------------------------------------ ledger */
  function ledgerTable(rows) {
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${tt('日期', 'Date')}</th><th>${tt('类别', 'Category')}</th><th>${tt('事项', 'Item')}</th><th>${tt('关联', 'Linked')}</th><th class="r">${tt('金额', 'Amount')}</th></tr></thead><tbody>
      ${rows.map(l => `<tr><td>${U.date(l.date)}</td><td><span class="tag ${l.amount > 0 ? 'tag-staff' : 'tag-volunteer'}">${esc(cat(l.category))}</span></td><td><b>${esc(l.title)}</b>${l.counterparty ? `<br><small class="muted">${esc(l.counterparty)}</small>` : ''}</td><td>${l.reimbId ? `<a href="#/reimb/${l.reimbId}">${l.reimbId}</a>` : ''}${l.personId ? `<br><a href="#/people/${l.personId}" class="small">${pname(C.person(l.personId))}</a>` : ''}${l.activityId ? `<br><small class="muted">${actName(l.activityId)}</small>` : ''}${!l.reimbId && !l.personId && !l.activityId ? '—' : ''}</td><td class="r num" style="color:${l.amount > 0 ? 'var(--blue-600)' : 'var(--ink)'};font-weight:600">${money(l.amount, true)}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${tt('没有记录', 'No records')}</td></tr>`}</tbody></table></div>`;
  }
  function ledger() {
    const all = C.ledgerFor(acc).slice().sort((a, b) => b.date.localeCompare(a.date));
    const inc = all.filter(l => l.amount > 0).reduce((s, l) => s + l.amount, 0), exp = -all.filter(l => l.amount < 0).reduce((s, l) => s + l.amount, 0);
    const months = [...new Set(all.map(l => l.date.slice(0, 7)))];
    const rows = all.filter(l => (!state.ledgerMonth || l.date.startsWith(state.ledgerMonth)) && (!state.ledgerType || (state.ledgerType === 'income' ? l.amount > 0 : l.amount < 0)) && (!state.ledgerCat || l.category === state.ledgerCat));
    const cats = [...C.db.categories.income, ...C.db.categories.expense];
    return `<div class="page-h"><div><h1>${t('ledger')}</h1><p>${tt('所有收入和支出。报销打款时自动生成支出记录，并关联到申请人与活动。', 'All income and expenses. Paid claims post here automatically, linked to the claimant and event.')}</p></div><div class="acts"><button class="btn" data-act="ledger-export">${icon('download')}${t('export')}</button></div></div>
      <div class="grid g3" style="margin-bottom:16px"><div class="card kpi"><small>${tt('收入（全部）', 'Income (all)')}</small><b class="pos">${money(inc)}</b></div><div class="card kpi"><small>${tt('支出（全部）', 'Expenses (all)')}</small><b>${money(exp)}</b></div><div class="card kpi"><small>${tt('结余（全部）', 'Net (all)')}</small><b class="pos">${money(inc - exp)}</b></div></div>
      <div class="grid g-side"><div class="card"><div class="toolbar"><select class="input" data-model="ledgerMonth"><option value="">${tt('全部月份', 'All months')}</option>${months.map(m => `<option value="${m}" ${state.ledgerMonth === m ? 'selected' : ''}>${m}</option>`).join('')}</select><select class="input" data-model="ledgerType"><option value="">${tt('收入和支出', 'Income and expenses')}</option><option value="income" ${state.ledgerType === 'income' ? 'selected' : ''}>${tt('收入', 'Income')}</option><option value="expense" ${state.ledgerType === 'expense' ? 'selected' : ''}>${tt('支出', 'Expenses')}</option></select><select class="input" data-model="ledgerCat"><option value="">${tt('全部类别', 'All categories')}</option>${cats.map(c => `<option ${state.ledgerCat === c ? 'selected' : ''} value="${c}">${cat(c)}</option>`).join('')}</select><span class="muted small">${U.en() ? rows.length + ' entries' : rows.length + ' 条'}</span></div>${ledgerTable(rows)}</div>
      <div class="grid" style="align-content:start">${can('finance.record') ? `<div class="card"><div class="card-h"><h3>${tt('记一笔', 'New entry')}</h3></div><div class="card-b"><form id="ledger-form"><div class="tabs-pill" style="display:flex"><button type="button" data-ltype="income" class="on" style="flex:1">${tt('收入', 'Income')}</button><button type="button" data-ltype="expense" style="flex:1">${tt('支出', 'Expense')}</button></div><input type="hidden" name="type" value="income">
        <div class="field"><label>${tt('类别', 'Category')}</label><select class="input" name="category" id="ledger-cat">${C.db.categories.income.map(c => `<option value="${c}">${cat(c)}</option>`).join('')}</select></div>
        <div class="row2"><div class="field"><label>${tt('金额', 'Amount')} *</label><input class="input" type="number" step="0.01" min="0.01" name="amount" required placeholder="0.00"></div><div class="field"><label>${tt('日期', 'Date')}</label><input class="input" type="date" name="date" value="${C.today()}" required></div></div>
        <div class="field"><label>${tt('对方', 'Counterparty')}</label><input class="input" name="counterparty" placeholder="${tt('捐款人、供应商等', 'Donor, vendor…')}"></div>
        <div class="field"><label>${tt('说明', 'Notes')}</label><input class="input" name="title"></div>
        <div class="field"><label>${tt('关联活动', 'Event')}</label><select class="input" name="activityId"><option value="">${tt('不关联', 'None')}</option>${C.db.activities.map(a => `<option value="${a.id}">${esc(C.L(a, 'title'))}</option>`).join('')}</select></div>
        <button class="btn btn-primary" style="width:100%">${tt('记账', 'Record')}</button></form></div></div>` : ''}
        <div class="card card-b"><h3 style="font-size:14px;margin-bottom:10px">${tt('按类别汇总', 'By category')}</h3>${cats.map(c => { const s = rows.filter(l => l.category === c).reduce((x, l) => x + l.amount, 0); return s ? `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed var(--line);font-size:13px"><span>${cat(c)}</span><b class="num">${money(s, true)}</b></div>` : ''; }).join('')}</div></div></div>`;
  }

  /* ------------------------------------------------------------ activities */
  function activities() {
    const t0 = C.today();
    const groups = { upcoming: a => a.status === 'published' && a.end.slice(0, 10) >= t0, ended: a => a.status === 'published' && a.end.slice(0, 10) < t0, draft: a => a.status === 'draft', archived: a => a.status === 'archived' };
    const rows = C.db.activities.filter(groups[state.actTab]).sort((a, b) => a.start.localeCompare(b.start));
    const tabs = [['upcoming', tt('即将开展', 'Upcoming')], ['ended', tt('已结束', 'Ended')], ['draft', t('statusDraft')], ['archived', t('statusArchived')]];
    return `<div class="page-h"><div><h1>${t('activities')}</h1><p>${tt('在这里编辑活动，发布后会显示在官网首页和活动页。', 'Edit events here. Published events appear on the website.')}</p></div><div class="acts"><a class="btn btn-primary" href="#/activities/new">${icon('plus')}${tt('新建活动', 'New event')}</a></div></div>
      <div class="card"><div class="tabs">${tabs.map(([k, l]) => `<button data-tab-act="${k}" class="${state.actTab === k ? 'on' : ''}">${l}<span class="cnt">${C.db.activities.filter(groups[k]).length}</span></button>`).join('')}</div>
      <div class="act-grid">${rows.map(a => { const d = new Date(a.start); const spent = C.db.reimbursements.filter(r => r.activityId === a.id && r.status !== 'rejected').reduce((s, r) => s + r.amount, 0); return `<a class="act-card" href="#/activities/${a.id}"><div class="act-cover cv-${a.cover}"><span><small>${monthName(d.getMonth() + 1)}</small><b>${d.getDate()}</b></span><small>${U.date(a.start, { weekday: true }).split(' ').pop()} ${U.time(a.start)}</small></div><div class="act-b">${cStatus(a.status)} <span class="tag">${tt(...ACT_CAT[a.category])}</span><h4>${esc(C.L(a, 'title'))}</h4><small>${esc(C.L(a, 'location'))}</small></div><div class="act-foot"><span>${tt('工作人员', 'Staff')} ${a.staff.length}</span><span>${tt('相关报销', 'Claims')} ${money(spent)}</span></div></a>`; }).join('') || `<div class="empty" style="grid-column:1/-1">${tt('没有活动', 'No events')}</div>`}</div></div>`;
  }
  function activityEdit(id) {
    const isNew = id === 'new';
    const a = isNew ? { title: '', titleEn: '', summary: '', summaryEn: '', category: 'clinic', location: '', locationEn: '', start: C.addDays(C.today(), 7) + 'T10:00', end: C.addDays(C.today(), 7) + 'T12:00', code: '', capacity: 50, cover: 'teal', image: 'p03-3.jpg', status: 'draft', staff: [] } : C.activity(id);
    if (!a) return notFound();
    if (!state._staffFor || state._staffFor !== id) { state.actStaff = a.staff.map(s => Object.assign({}, s)); state._staffFor = id; }
    const spent = isNew ? 0 : C.db.reimbursements.filter(r => r.activityId === a.id && r.status !== 'rejected').reduce((s, r) => s + r.amount, 0);
    const hrs = isNew ? 0 : C.db.attendance.filter(x => x.activityId === a.id && x.status === 'approved').reduce((s, x) => s + x.hours, 0);
    const imgs = ['p03-1.jpg', 'p03-3.jpg', 'p03-5.jpg', 'p06-4.jpg', 'p07-1.jpg', 'p07-3.jpg', 'p07-4.jpg', 'p09-3.jpg', 'p10-1.jpg', 'p10-2.jpg', 'p10-4.jpg', 'p10-5.jpg', 'p11-1.jpg', 'p11-3.jpg'];
    return `<a class="back-link" href="#/activities">← ${t('activities')}</a><div class="page-h"><div><p style="margin:0 0 6px">${isNew ? '' : cStatus(a.status)} ${a.code ? `<span class="tag">${tt('考勤编码', 'Attendance code')} ${esc(a.code)}</span>` : ''}</p><h1>${isNew ? tt('新建活动', 'New event') : esc(C.L(a, 'title'))}</h1></div>
      <div class="acts">${!isNew && a.status === 'published' ? `<a class="btn" href="index.html#/event/${a.id}" target="_blank">${icon('external')}${tt('在官网查看', 'View on website')}</a>` : ''}<button class="btn" data-act="act-save" data-status="draft">${tt('保存为草稿', 'Save draft')}</button><button class="btn btn-primary" data-act="act-save" data-status="published">${a.status === 'published' ? t('save') : tt('发布', 'Publish')}</button>${!isNew && a.status !== 'archived' ? `<button class="btn btn-ghost" data-act="act-save" data-status="archived">${tt('归档', 'Archive')}</button>` : ''}</div></div>
      <div class="grid g-side"><div class="card"><div class="card-b"><form id="act-form" data-id="${isNew ? '' : a.id}">
        <div class="row2"><div class="field"><label>${tt('活动标题', 'Title')} *</label><input class="input" name="title" value="${esc(a.title)}" required></div><div class="field"><label>${tt('英文标题', 'English title')}</label><input class="input" name="titleEn" value="${esc(a.titleEn)}"></div></div>
        <div class="field"><label>${tt('一句话简介', 'Summary')}</label><textarea class="input" name="summary">${esc(a.summary)}</textarea><small>${tt('显示在官网活动卡片和详情页。英文版未填写时自动显示中文。', 'Shown on the website. Without an English version, the Chinese shows.')}</small></div>
        <div class="field"><label>${tt('英文简介', 'English summary')}</label><textarea class="input" name="summaryEn" style="min-height:60px">${esc(a.summaryEn)}</textarea></div>
        <div class="row2"><div class="field"><label>${tt('类别', 'Category')}</label><select class="input" name="category">${Object.keys(ACT_CAT).map(k => `<option value="${k}" ${a.category === k ? 'selected' : ''}>${tt(...ACT_CAT[k])}</option>`).join('')}</select></div><div class="field"><label>${tt('地点', 'Location')}</label><input class="input" name="location" value="${esc(a.location)}"></div></div>
        <div class="row2"><div class="field"><label>${tt('开始时间', 'Starts')} *</label><input class="input" type="datetime-local" name="start" value="${a.start}" required></div><div class="field"><label>${tt('结束时间', 'Ends')}</label><input class="input" type="datetime-local" name="end" value="${a.end}"></div></div>
        <div class="row2"><div class="field"><label>${tt('名额', 'Capacity')}</label><input class="input" type="number" name="capacity" value="${a.capacity}"></div><div class="field"><label>${tt('活动编码（选填）', 'Event code (optional)')}</label><input class="input" name="code" value="${esc(a.code)}" placeholder="WF1207"><small>${tt('义工在考勤时输入此编码，即可自动关联本活动。', 'Volunteers enter this code when logging hours.')}</small></div></div>
        <div class="field"><span class="label">${tt('封面色调', 'Cover colour')}</span><div style="display:flex;gap:8px">${COVER.map(c => `<label style="cursor:pointer"><input type="radio" name="cover" value="${c}" ${a.cover === c ? 'checked' : ''} hidden><span class="cv-${c}" style="display:block;width:40px;height:28px;border-radius:6px;outline:${a.cover === c ? '2px solid var(--ink)' : 'none'};outline-offset:2px"></span></label>`).join('')}</div></div>
        <div class="field"><span class="label">${tt('官网配图', 'Website photo')}</span><select class="input" name="image">${imgs.map(i => `<option ${a.image === i ? 'selected' : ''}>${i}</option>`).join('')}</select></div></form></div></div>
      <div class="grid" style="align-content:start"><div class="card"><div class="card-h"><h3>${tt('工作人员', 'Staff')} (${state.actStaff.length})</h3></div><div id="act-staff">${staffList()}</div>
        <div class="card-b" style="display:flex;gap:6px;border-top:1px solid var(--line-2)"><select class="input" id="staff-add-p">${C.db.people.filter(p => !state.actStaff.some(s => s.personId === p.id)).map(p => `<option value="${p.id}">${pname(p)}</option>`).join('')}</select><select class="input" id="staff-add-r" style="width:110px">${Object.keys(ROLE_IN_ACT).map(k => `<option value="${k}">${tt(...ROLE_IN_ACT[k])}</option>`).join('')}</select><button class="btn" data-act="staff-add">${icon('plus')}</button></div></div>
        ${isNew ? '' : `<div class="card card-b"><div class="kv"><div><small>${tt('相关报销', 'Linked claims')}</small><b>${money(spent)}</b></div><div><small>${tt('考勤时长', 'Logged hours')}</small><b>${U.hours(hrs)}</b></div></div></div>`}</div></div>`;
  }
  function staffList() {
    return state.actStaff.map((s, i) => `<div class="list-row">${avatar(C.person(s.personId), 'sm')}<span class="t"><b>${pname(C.person(s.personId))}</b><small>${tt(...ROLE_IN_ACT[s.role])}</small></span><button class="btn btn-ghost btn-sm" data-act="staff-remove" data-i="${i}">${icon('x')}</button></div>`).join('') || `<div class="empty">${tt('尚未安排人员', 'No one assigned')}</div>`;
  }

  /* ------------------------------------------------------------ news */
  const COLS = { notice: ['通知公告', 'Notices'], center: ['中心动态', 'Center news'], story: ['人物故事', 'Stories'] };
  function news() {
    const rows = C.db.news.filter(n => state.newsTab === 'all' || n.status === state.newsTab).sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="page-h"><div><h1>${t('newsAdmin')}</h1><p>${tt('撰写新闻与公告（支持 Markdown），可保存草稿，也可一键发布到官网。', 'Write news and notices (Markdown supported). Save drafts or publish to the website.')}</p></div><div class="acts"><a class="btn btn-primary" href="#/news/new">${icon('plus')}${tt('写新闻', 'New post')}</a></div></div>
      <div class="card"><div class="tabs">${[['all', t('all')], ['published', t('statusPublished')], ['draft', t('statusDraft')]].map(([k, l]) => `<button data-tab-news="${k}" class="${state.newsTab === k ? 'on' : ''}">${l}<span class="cnt">${k === 'all' ? C.db.news.length : C.db.news.filter(n => n.status === k).length}</span></button>`).join('')}</div>
      ${rows.map(n => `<a class="list-row" href="#/news/${n.id}"><span style="width:84px;height:56px;border-radius:8px;background:url(assets/img/${n.image}) center/cover;flex:none"></span><span class="t"><b>${esc(C.L(n, 'title'))}</b><small>${tt(...COLS[n.column])} · ${U.date(n.date)}</small></span>${cStatus(n.status)}</a>`).join('')}</div>`;
  }
  function newsEdit(id) {
    const isNew = id === 'new';
    const n = isNew ? { title: '', titleEn: '', column: 'center', excerpt: '', excerptEn: '', body: '', bodyEn: '', image: 'p03-3.jpg', status: 'draft', date: C.today() } : C.db.news.find(x => x.id === id);
    if (!n) return notFound();
    const imgs = ['p03-1.jpg', 'p03-3.jpg', 'p03-5.jpg', 'p06-4.jpg', 'p07-1.jpg', 'p07-3.jpg', 'p07-4.jpg', 'p09-3.jpg', 'p10-1.jpg', 'p10-2.jpg', 'p10-4.jpg', 'p10-5.jpg', 'p11-1.jpg', 'p11-3.jpg'];
    return `<a class="back-link" href="#/news">← ${t('newsAdmin')}</a><div class="page-h"><div><p style="margin:0 0 6px">${isNew ? '' : cStatus(n.status)}</p><h1>${isNew ? tt('写新闻', 'New post') : esc(C.L(n, 'title'))}</h1></div><div class="acts">${!isNew && n.status === 'published' ? `<a class="btn" href="index.html#/news/${n.id}" target="_blank">${icon('external')}${tt('在官网查看', 'View on website')}</a>` : ''}${!isNew ? `<button class="btn btn-danger" data-act="news-delete" data-id="${n.id}">${tt('删除', 'Delete')}</button>` : ''}<button class="btn" data-act="news-save" data-status="draft">${tt('保存为草稿', 'Save draft')}</button><button class="btn btn-primary" data-act="news-save" data-status="published">${n.status === 'published' ? t('save') : tt('发布', 'Publish')}</button></div></div>
      <div class="grid g2"><div class="card"><div class="card-b"><form id="news-form" data-id="${isNew ? '' : n.id}">
        <div class="field"><label>${tt('标题', 'Title')} *</label><input class="input" name="title" value="${esc(n.title)}" required></div><div class="field"><label>${tt('英文标题', 'English title')}</label><input class="input" name="titleEn" value="${esc(n.titleEn)}"></div>
        <div class="row2"><div class="field"><label>${tt('栏目', 'Column')}</label><select class="input" name="column">${Object.keys(COLS).map(k => `<option value="${k}" ${n.column === k ? 'selected' : ''}>${tt(...COLS[k])}</option>`).join('')}</select></div><div class="field"><label>${tt('日期', 'Date')}</label><input class="input" type="date" name="date" value="${n.date}"></div></div>
        <div class="field"><label>${tt('封面图', 'Cover image')}</label><select class="input" name="image">${imgs.map(i => `<option ${n.image === i ? 'selected' : ''}>${i}</option>`).join('')}</select></div>
        <div class="field"><label>${tt('摘要', 'Summary')}</label><textarea class="input" name="excerpt" style="min-height:60px">${esc(n.excerpt)}</textarea></div>
        <div class="field"><label>${tt('正文（Markdown）', 'Body (Markdown)')}</label><textarea class="input" name="body" id="md-src" style="min-height:220px;font-family:ui-monospace,Menlo,monospace;font-size:13px">${esc(n.body)}</textarea></div>
        <div class="field"><label>${tt('英文正文（选填）', 'English body (optional)')}</label><textarea class="input" name="bodyEn" style="min-height:100px">${esc(n.bodyEn)}</textarea></div></form></div></div>
      <div class="card" style="align-self:start"><div class="card-h"><h3>${tt('预览', 'Preview')}</h3></div><div style="height:180px;background:url(assets/img/${n.image}) center/cover" id="md-cover"></div><div class="card-b prose" id="md-preview">${U.md(n.body)}</div></div></div>`;
  }

  /* ------------------------------------------------------------ accounts & roles */
  function accounts() {
    const tab = state.acctTab;
    const head = `<div class="page-h"><div><h1>${t('accounts')}</h1><p>${tt('按岗位分配权限：在“角色权限”中勾选每个角色能做什么，保存后立即生效。个别人员可单独调整。', 'Grant access by role: tick what each role can do and it applies at once. Adjust individuals as needed.')}</p></div><div class="acts">${tab === 'accounts' ? `<button class="btn btn-primary" data-act="acct-edit">${icon('plus')}${tt('开通账号', 'New account')}</button>` : `<button class="btn btn-primary" data-act="role-new">${icon('plus')}${tt('新建角色', 'New role')}</button>`}</div></div>
      <div class="card"><div class="tabs">${[['accounts', tt('账号', 'Accounts') + ` <span class="cnt">${C.db.accounts.length}</span>`], ['roles', tt('角色（岗位）权限', 'Role permissions') + ` <span class="cnt">${C.db.roles.length}</span>`]].map(([k, l]) => `<button data-tab-acct="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (tab === 'accounts') return head + `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${tt('人员', 'Person')}</th><th>${tt('用户名', 'Username')}</th><th>${tt('角色', 'Role')}</th><th>${tt('个人额外权限', 'Extra permissions')}</th><th>${tt('最近登录', 'Last sign-in')}</th><th>${tt('状态', 'Status')}</th><th></th></tr></thead><tbody>${C.db.accounts.map(a => `<tr><td>${who(a.personId)}</td><td class="num">${esc(a.username)}</td><td>${esc(C.L(roleOf(a), 'name'))}</td><td>${(a.extra || []).map(k => `<span class="tag">${esc(tt(C.PERMS.find(p => p.key === k).zh, C.PERMS.find(p => p.key === k).en))}</span>`).join('') || '—'}</td><td>${a.lastLogin ? U.dateTime(a.lastLogin) : '—'}</td><td>${a.active ? `<span class="st st-ok">${tt('正常', 'Active')}</span>` : `<span class="st st-rejected">${tt('已停用', 'Disabled')}</span>`}</td><td class="r"><button class="btn btn-sm" data-act="acct-edit" data-id="${a.id}">${t('edit')}</button></td></tr>`).join('')}</tbody></table></div></div>
      <div class="grid g3" style="margin-top:16px"><div class="rule">${icon('shield')}<span><b>${tt('防越权', 'No escalation')}</b><br>${tt('只能分配、管理不超过自己权限的角色。', 'You can only grant roles within your own permissions.')}</span></div><div class="rule">${icon('lock')}<span><b>${tt('即时停用', 'Instant disable')}</b><br>${tt('停用账号立即失效；可重置密码。', 'Disabling takes effect at once; passwords can be reset.')}</span></div><div class="rule">${icon('users')}<span><b>${tt('隐私单独控制', 'Privacy')}</b><br>${tt('“查看联系方式”独立成项，保护员工隐私。', '“View contact details” is its own permission.')}</span></div></div>`;
    return head + `<div class="tbl-wrap"><table class="tbl matrix"><thead><tr><th>${tt('功能', 'Permission')}</th>${C.db.roles.map(r => `<th>${esc(C.L(r, 'name'))}<small>${U.en() ? C.db.accounts.filter(a => a.roleId === r.id).length + ' accounts' : C.db.accounts.filter(a => a.roleId === r.id).length + ' 个账号'}${r.system ? tt('，内置', ', built-in') : ''}</small></th>`).join('')}</tr></thead><tbody>
      ${C.PERM_GROUPS.map(([g, zh, en]) => `<tr class="grp"><td colspan="${C.db.roles.length + 1}">${tt(zh, en)}</td></tr>` + C.PERMS.filter(p => p.group === g).map(p => `<tr><td><b>${tt(p.zh, p.en)}</b><small>${tt(p.dzh, p.den)}</small></td>${C.db.roles.map(r => `<td>${r.system ? icon('lock', 'muted') : `<input type="checkbox" data-role="${r.id}" data-perm="${p.key}" ${r.perms.includes(p.key) ? 'checked' : ''}>`}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div></div>`;
  }
  function accountForm(id) {
    const a = id ? C.db.accounts.find(x => x.id === id) : { personId: '', username: '', roleId: 'r-staff', active: true, extra: [] };
    const free = C.db.people.filter(p => p.id === a.personId || !C.db.accounts.some(x => x.personId === p.id));
    modal(id ? tt('编辑账号', 'Edit account') : tt('开通账号', 'New account'), `<form id="acct-form" data-id="${id || ''}">
      <div class="field"><label>${tt('人员', 'Person')}</label><select class="input" name="personId" ${id ? 'disabled' : ''}>${free.map(p => `<option value="${p.id}" ${p.id === a.personId ? 'selected' : ''}>${pname(p)}</option>`).join('')}</select></div>
      <div class="row2"><div class="field"><label>${tt('用户名', 'Username')}</label><input class="input" name="username" value="${esc(a.username)}" ${id ? 'disabled' : 'required'}></div><div class="field"><label>${id ? tt('重置密码（留空不变）', 'Reset password (blank = keep)') : tt('初始密码', 'Initial password')}</label><input class="input" name="password" placeholder="${id ? '' : 'demo'}"></div></div>
      <div class="field"><label>${tt('角色', 'Role')}</label><select class="input" name="roleId">${C.db.roles.map(r => `<option value="${r.id}" ${r.id === a.roleId ? 'selected' : ''}>${esc(C.L(r, 'name'))}</option>`).join('')}</select></div>
      <div class="field"><span class="label">${tt('个人额外权限', 'Extra permissions for this person')}</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${C.PERMS.map(p => `<label class="check"><input type="checkbox" name="extra" value="${p.key}" ${(a.extra || []).includes(p.key) ? 'checked' : ''}>${tt(p.zh, p.en)}</label>`).join('')}</div></div>
      <label class="check"><input type="checkbox" name="active" ${a.active ? 'checked' : ''}> ${tt('账号可用（取消勾选即停用，立即生效）', 'Active (untick to disable immediately)')}</label></form>`,
      `<button class="btn" data-close>${t('cancel')}</button><button class="btn btn-primary" form="acct-form">${t('save')}</button>`, true);
  }

  function notFound() { return `<div class="empty"><h2>404</h2><p>${tt('页面不存在，或当前账号无权查看。', 'Not found, or you do not have access.')}</p><a class="btn" href="#/dashboard">${t('dashboard')}</a></div>`; }

  /* ------------------------------------------------------------ router */
  const ROUTES = {
    dashboard: [null, () => dashboard()],
    people: ['people.view', (id) => id ? personDetail(id) : people()],
    reimb: [null, (id, q) => id === 'new' ? reimbNew(q) : id ? reimbDetail(id) : reimb()],
    attendance: [null, (id) => id ? attDetail(id) : attendance()],
    ledger: ['finance.view', () => ledger()],
    activities: ['content.activities', (id) => id ? activityEdit(id) : activities()],
    news: ['content.news', (id) => id ? newsEdit(id) : news()],
    accounts: ['accounts.manage', () => accounts()],
  };
  let lastRoute = '';
  function render() {
    acc = C.session();
    if (!acc) { location.replace('login.html'); return; }
    const h = location.hash.replace(/^#\/?/, '') || 'dashboard'; const [path, qs] = h.split('?'); const [r, id] = path.split('/');
    const def = ROUTES[r]; const body = !def ? notFound() : def[0] && !can(def[0]) ? notFound() : def[1](id, new URLSearchParams(qs || ''));
    const keepScroll = lastRoute === h; const y = window.scrollY;
    app.innerHTML = `<div class="shell">${nav(r)}<div><div class="topbar"><button data-act="nav">${icon('menu')}</button>${U.wordmark()}</div><main class="main">${body}</main></div></div>`;
    document.title = (t({ dashboard: 'dashboard', people: 'people', reimb: 'reimb', attendance: 'attendance', ledger: 'ledger', activities: 'activities', news: 'newsAdmin', accounts: 'accounts' }[r]) || '') + ' · CACHS ' + t('adminConsole');
    if (r === 'reimb' && id === 'new') drawNewReceipts();
    window.scrollTo(0, keepScroll ? y : 0); lastRoute = h;
  }
  window.addEventListener('hashchange', () => { state.profileTab = location.hash.startsWith('#/people/') ? state.profileTab : 'overview'; render(); });
  window.addEventListener('langchange', render);
  window.addEventListener('storage', e => { if (!document.querySelector('input:focus,textarea:focus,select:focus')) render(); });

  /* ------------------------------------------------------------ events */
  const rerenderKeepFocus = (sel) => { const pos = document.activeElement && document.activeElement.selectionStart; render(); const el = app.querySelector(sel); if (el) { el.focus(); if (pos != null && el.setSelectionRange) el.setSelectionRange(pos, pos); } };
  app.addEventListener('input', e => {
    const m = e.target.dataset.model;
    if (m && e.target.tagName === 'INPUT') { state[m] = e.target.value; rerenderKeepFocus(`[data-model="${m}"]`); }
    if (e.target.id === 'md-src') document.getElementById('md-preview').innerHTML = U.md(e.target.value);
  });
  app.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.model && el.tagName === 'SELECT') { state[el.dataset.model] = el.value; render(); }
    if (el.name === 'image' && document.getElementById('md-cover')) document.getElementById('md-cover').style.backgroundImage = `url(assets/img/${el.value})`;
    if (el.name === 'cover') { el.closest('.field').querySelectorAll('span[class^="cv-"]').forEach(s => s.style.outline = 'none'); el.nextElementSibling.style.outline = '2px solid var(--ink)'; }
    if (el.dataset.role) {
      const role = C.db.roles.find(r => r.id === el.dataset.role);
      const perms = el.checked ? [...role.perms, el.dataset.perm] : role.perms.filter(p => p !== el.dataset.perm);
      if (!U.attempt(() => C.saveRole(Object.assign({}, role, { perms })), t('saved'))) el.checked = !el.checked;
    }
    if (el.matches('[data-upload-new]') || el.matches('[data-upload-to]')) {
      const files = [...el.files]; if (!files.length) return;
      try {
        const rs = await Promise.all(files.map(U.readReceipt));
        if (el.dataset.uploadTo) { if (U.attempt(() => C.addReceipts(el.dataset.uploadTo, rs, acc), tt('票据已补传', 'Receipt added'))) render(); }
        else { if (state.newReceipts.length + rs.length > 6) return U.toast(t('err_tooManyReceipts'), 'err'); state.newReceipts.push(...rs); drawNewReceipts(); }
      } catch (err) { U.toast(tt('无法读取文件', 'Could not read the file'), 'err'); }
    }
  });
  app.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab-reimb],[data-tab-people],[data-tab-att],[data-tab-act],[data-tab-news],[data-tab-acct],[data-tab-profile],[data-att-month]');
    if (tab) { const d = tab.dataset; if (d.tabReimb) state.reimbTab = d.tabReimb; if (d.tabPeople) state.peopleTab = d.tabPeople; if (d.tabAtt) state.attTab = d.tabAtt; if (d.tabAct) state.actTab = d.tabAct; if (d.tabNews) state.newsTab = d.tabNews; if (d.tabAcct) state.acctTab = d.tabAcct; if (d.tabProfile) state.profileTab = d.tabProfile; if (d.attMonth) state.attMonth = d.attMonth; render(); return; }
    const lt = e.target.closest('[data-ltype]');
    if (lt) { const f = lt.closest('form'); f.type.value = lt.dataset.ltype; f.querySelectorAll('[data-ltype]').forEach(b => b.classList.toggle('on', b === lt)); document.getElementById('ledger-cat').innerHTML = C.db.categories[lt.dataset.ltype].filter(c => c !== '报销支出').map(c => `<option value="${c}">${cat(c)}</option>`).join(''); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.dataset.id, act = b.dataset.act;
    if (act === 'logout') { C.logout(); location.href = 'login.html'; }
    if (act === 'nav') app.querySelector('.shell').classList.toggle('nav-open');
    if (act === 'account') modal(t('myAccount'), `<form id="pw-form"><div class="field"><label>${tt('新密码', 'New password')}</label><input class="input" type="password" name="pw" minlength="4" required></div></form>`, `<button class="btn" data-close>${t('cancel')}</button><button class="btn btn-primary" form="pw-form">${t('save')}</button>`);
    if (act === 'person-edit') personForm(id);
    if (act === 'reimb-approve') { if (U.attempt(() => C.reviewReimb(id, true, '', acc), tt('已审核通过，等待财务打款', 'Approved; awaiting payment'))) render(); }
    if (act === 'reimb-reject') reasonModal(tt('驳回报销', 'Reject claim'), reason => C.reviewReimb(id, false, reason, acc));
    if (act === 'reimb-pay') { if (confirmModal(tt('确认已打款？', 'Confirm payment?'), tt('确认后状态变为“已打款”，并自动生成一条账本支出记录。此操作不可撤回。', 'The claim becomes “Paid” and a ledger expense is created. This cannot be undone.'), () => C.payReimb(id, acc), tt('已打款，已记入账本', 'Paid and posted to the ledger'))) return; }
    if (act === 'receipt-view') { const r = C.db.reimbursements.find(x => x.id === id); const x = r.receipts[+b.dataset.i]; if (e.target.closest('.x')) return; modal(esc(x.name), x.kind === 'image' ? `<img src="${x.data}" style="width:100%;border-radius:8px">` : x.kind === 'pdf' ? `<iframe src="${x.data}" style="width:100%;height:70vh;border:0"></iframe>` : `<div class="rc" style="aspect-ratio:auto;padding:40px;cursor:default">${receiptTile(r, +b.dataset.i).replace(/^<div[^>]*>/, '').replace(/<\/div>$/, '')}</div>`, '', true); }
    if (act === 'receipt-remove') { e.stopPropagation(); if (U.attempt(() => C.removeReceipt(id, +b.dataset.i, acc), tt('票据已删除', 'Receipt removed'))) render(); }
    if (act === 'new-receipt-remove') { state.newReceipts.splice(+b.dataset.i, 1); drawNewReceipts(); }
    if (act === 'att-approve') { if (U.attempt(() => C.reviewAttendance(id, true, '', acc), tt('已通过', 'Approved'))) render(); }
    if (act === 'att-reject') reasonModal(tt('驳回考勤', 'Reject hours'), reason => C.reviewAttendance(id, false, reason, acc));
    if (act === 'att-export') { const rows = C.attendanceFor(acc).filter(a => state.attMonth === 'all' || a.date.startsWith(state.attMonth === 'this' ? C.today().slice(0, 7) : C.addDays(C.today().slice(0, 7) + '-01', -1).slice(0, 7))); U.csv([[tt('编号', 'No.'), tt('姓名', 'Name'), tt('日期', 'Date'), tt('时长', 'Hours'), tt('活动', 'Event'), tt('状态', 'Status'), tt('审核人', 'Reviewer')], ...rows.map(a => [a.id, C.L(C.person(a.personId), 'name'), a.date, a.hours, a.activityId ? C.L(C.activity(a.activityId), 'title') : '', a.status, a.reviewer ? C.L(C.person(a.reviewer), 'name') : ''])], `CACHS-attendance-${C.today()}.csv`); }
    if (act === 'att-proxy') modal(tt('代录入考勤', 'Enter hours for someone'), `<form id="att-proxy"><div class="field"><label>${tt('人员', 'Person')}</label><select class="input" name="personId">${C.db.people.filter(p => p.id !== acc.personId).map(p => `<option value="${p.id}">${pname(p)}</option>`).join('')}</select></div><div class="row2"><div class="field"><label>${tt('日期', 'Date')}</label><input class="input" type="date" name="date" value="${C.today()}" max="${C.today()}"></div><div class="field"><label>${tt('时长（小时）', 'Hours')}</label><input class="input" type="number" name="hours" step="0.25" min="0.25" max="24" value="3"></div></div><div class="field"><label>${tt('活动编码（选填）', 'Event code (optional)')}</label><input class="input" name="code" placeholder="WF1215"></div><div class="field"><label>${tt('备注', 'Note')}</label><input class="input" name="note" placeholder="${tt('例如：纸质签到表录入', 'e.g. from paper sign-in sheet')}"></div></form>`, `<button class="btn" data-close>${t('cancel')}</button><button class="btn btn-primary" form="att-proxy">${t('submit')}</button>`);
    if (act === 'ledger-export') U.csv([[tt('日期', 'Date'), tt('类别', 'Category'), tt('事项', 'Item'), tt('对方', 'Counterparty'), tt('金额', 'Amount'), tt('关联报销', 'Claim')], ...C.ledgerFor(acc).map(l => [l.date, cat(l.category), l.title, l.counterparty, l.amount.toFixed(2), l.reimbId || ''])], `CACHS-ledger-${C.today()}.csv`);
    if (act === 'copy') { navigator.clipboard && navigator.clipboard.writeText(b.dataset.text).then(() => U.toast(tt('链接已复制', 'Link copied')), () => U.toast(b.dataset.text)); }
    if (act === 'act-save') saveActivity(b.dataset.status);
    if (act === 'staff-add') { const p = document.getElementById('staff-add-p').value; if (p) { state.actStaff.push({ personId: p, role: document.getElementById('staff-add-r').value }); const keep = snapshotForm('act-form'); render(); restoreForm('act-form', keep); } }
    if (act === 'staff-remove') { state.actStaff.splice(+b.dataset.i, 1); const keep = snapshotForm('act-form'); render(); restoreForm('act-form', keep); }
    if (act === 'news-save') saveNewsForm(b.dataset.status);
    if (act === 'news-delete') confirmModal(tt('删除这条新闻？', 'Delete this post?'), tt('删除后无法恢复。', 'This cannot be undone.'), () => { C.deleteNews(id, acc); location.hash = '#/news'; }, tt('已删除', 'Deleted'));
    if (act === 'acct-edit') accountForm(id);
    if (act === 'role-new') modal(tt('新建角色', 'New role'), `<form id="role-form"><div class="field"><label>${tt('角色名称', 'Role name')}</label><input class="input" name="name" required></div><div class="field"><label>${tt('英文名称', 'English name')}</label><input class="input" name="nameEn"></div></form>`, `<button class="btn" data-close>${t('cancel')}</button><button class="btn btn-primary" form="role-form">${t('save')}</button>`);
  });
  const snapshotForm = id => { const f = document.getElementById(id); return f ? [...f.elements].map(el => [el.name, el.type === 'radio' || el.type === 'checkbox' ? el.checked : el.value]) : []; };
  const restoreForm = (id, snap) => { const f = document.getElementById(id); if (!f) return; [...f.elements].forEach((el, i) => { if (!snap[i]) return; if (el.type === 'radio' || el.type === 'checkbox') el.checked = snap[i][1]; else el.value = snap[i][1]; }); };
  function saveActivity(status) {
    const f = document.getElementById('act-form'); if (!f.reportValidity()) return;
    const d = Object.fromEntries(new FormData(f)); d.capacity = +d.capacity || 0; d.status = status; d.staff = state.actStaff.slice(); if (f.dataset.id) d.id = f.dataset.id;
    if (!d.end || d.end < d.start) d.end = d.start;
    const a = U.attempt(() => C.saveActivity(d, acc), status === 'published' ? tt('已发布，官网已同步更新', 'Published to the website') : t('saved'));
    if (a) { state._staffFor = null; location.hash = '#/activities/' + a.id; render(); }
  }
  function saveNewsForm(status) {
    const f = document.getElementById('news-form'); if (!f.reportValidity()) return;
    const d = Object.fromEntries(new FormData(f)); d.status = status; if (f.dataset.id) d.id = f.dataset.id;
    const n = U.attempt(() => C.saveNews(d, acc), status === 'published' ? tt('已发布，官网已同步更新', 'Published to the website') : t('saved'));
    if (n) { location.hash = '#/news/' + n.id; render(); }
  }
  function reasonModal(title, fn) {
    modal(title, `<form id="reason-form"><div class="field"><label>${tt('原因', 'Reason')} *</label><textarea class="input" name="reason" required placeholder="${tt('申请人会看到这条原因', 'The person will see this')}"></textarea></div></form>`, `<button class="btn" data-close>${t('cancel')}</button><button class="btn btn-danger" form="reason-form">${t('reject')}</button>`);
    modalRoot.querySelector('form')._submit = d => { if (U.attempt(() => fn(d.reason), tt('已驳回', 'Rejected'))) { closeModal(); render(); } };
  }
  function confirmModal(title, text, fn, ok) {
    modal(title, `<p style="margin:0">${text}</p>`, `<button class="btn" data-close>${t('cancel')}</button><button class="btn btn-primary" data-confirm>${tt('确认', 'Confirm')}</button>`);
    modalRoot.querySelector('[data-confirm]').onclick = () => { if (U.attempt(fn, ok)) { closeModal(); render(); } };
    return true;
  }

  function submitHandler(e) {
    e.preventDefault(); const f = e.target; const d = Object.fromEntries(new FormData(f));
    if (f._submit) return f._submit(d);
    if (f.id === 'person-form') {
      d.types = new FormData(f).getAll('types'); d.languages = new FormData(f).getAll('languages'); d.public = !!d.public; if (f.dataset.id) d.id = f.dataset.id;
      if (U.attempt(() => C.savePerson(d, acc), t('saved'))) { closeModal(); render(); }
    }
    if (f.id === 'reimb-form') {
      d.receipts = state.newReceipts.slice(); if (f.dataset.from) d.id = f.dataset.from;
      const r = U.attempt(() => C.submitReimb(d, acc), tt('已提交，等待他人审核', 'Submitted for review'));
      if (r) { state.newReceipts = []; state._newFor = null; location.hash = '#/reimb/' + r.id; }
    }
    if (f.id === 'att-edit') { if (U.attempt(() => C.editAttendance(f.dataset.id, d, acc), t('saved'))) render(); }
    if (f.id === 'att-proxy') { if (U.attempt(() => C.submitAttendance(d, acc), tt('已代为录入', 'Entered'))) { closeModal(); render(); } }
    if (f.id === 'ledger-form') { if (U.attempt(() => C.addLedger(d, acc), tt('已记账', 'Recorded'))) render(); }
    if (f.id === 'acct-form') {
      const fd = new FormData(f); const data = { roleId: d.roleId, extra: fd.getAll('extra'), active: !!d.active };
      if (f.dataset.id) data.id = f.dataset.id; else { data.personId = d.personId; data.username = d.username; }
      if (d.password) data.password = d.password; else if (!f.dataset.id) data.password = 'demo';
      if (U.attempt(() => C.saveAccount(data, acc), t('saved'))) { closeModal(); render(); }
    }
    if (f.id === 'role-form') { if (U.attempt(() => C.saveRole({ name: d.name, nameEn: d.nameEn, perms: ['reimb.submit', 'att.submit'] }, acc), t('saved'))) { closeModal(); state.acctTab = 'roles'; render(); } }
    if (f.id === 'pw-form') { const a = C.db.accounts.find(x => x.id === acc.id); a.password = d.pw; C.save(); closeModal(); U.toast(t('saved')); }
  }
  app.addEventListener('submit', submitHandler);
  modalRoot.addEventListener('submit', submitHandler);
  render();
})();
