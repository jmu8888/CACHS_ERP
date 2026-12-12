/* 考勤系统 · attendance.机构域名（手机优先） */
(function () {
  'use strict';
  const C = window.CACHS, U = window.UI;
  const { esc, icon, tt, t } = U;
  const app = document.getElementById('app'), modalRoot = document.getElementById('modal-root');
  const st = { tab: 'new', hours: 0, date: C.today(), code: '', note: '', justDone: null };

  const top = acc => `<div class="att-top"><span class="wordmark">${U.logoImg()}<span>CAC<b>HS</b></span></span><span style="display:flex;align-items:center">${U.langSwitch()}${acc ? `<button class="icon-btn" data-act="logout" title="${t('logout')}">${icon('logout')}</button>` : ''}</span></div>`;

  function loginView() {
    return top() + `<h1>${tt('考勤登记', 'Log your hours')}</h1><p class="intro">${tt('员工、医生与义工使用管理后台的同一个账号登录。', 'Staff, doctors and volunteers use their usual account.')}</p>
      <div class="panel login"><form id="login"><div class="field"><label>${tt('用户名', 'Username')}</label><input class="input big" name="u" autocomplete="username" required></div><div class="field"><label>${tt('密码', 'Password')}</label><input class="input big" type="password" name="p" autocomplete="current-password" required></div><button class="btn btn-primary go">${tt('登录并提交考勤', 'Sign in and log hours')} ${icon('arrow')}</button></form>
      <p class="fine">${tt('演示账号：staff / nurse / editor，密码 demo', 'Demo: staff / nurse / editor, password demo')}</p></div>
      <p class="fine"><a href="index.html">${tt('返回官网', 'Back to website')}</a></p>`;
  }

  function view() {
    const acc = C.session();
    if (!acc) return loginView();
    const me = C.person(acc.personId);
    if (!C.can('att.submit', acc)) return top(acc) + `<div class="panel empty">${t('err_forbidden')}</div>`;
    const mine = C.db.attendance.filter(a => a.personId === me.id).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const head = top(acc) + `<h1>${tt('考勤登记', 'Log your hours')}</h1><p class="intro">${tt('填写本次的工作日期和小时数；参加活动时可直接输入活动编码。提交后由负责人审核。', 'Enter the date and hours you worked; add the event code if you worked an event. A lead will review it.')}</p>
      <div class="me-card">${U.avatar(me)}<span><b>${U.pname(me)}</b><small>${esc(C.L(me, 'title'))}</small></span><span class="st st-ok">${tt('已登录', 'Signed in')}</span></div>
      <div class="seg"><button data-tab="new" class="${st.tab === 'new' ? 'on' : ''}">${icon('pencil')}${tt('本次考勤', 'Log hours')}</button><button data-tab="hist" class="${st.tab === 'hist' ? 'on' : ''}">${icon('history')}${tt('历史考勤', 'History')} <span class="cnt">${mine.length}</span></button></div>`;
    if (st.tab === 'hist') {
      const m = C.today().slice(0, 7); const month = mine.filter(a => a.date.startsWith(m) && a.status === 'approved');
      return head + `<div class="sum"><div><small>${tt('本月已通过', 'Approved this month')}</small><b>${U.hours(month.reduce((s, a) => s + a.hours, 0))}</b></div><div><small>${tt('累计服务', 'All-time hours')}</small><b>${U.hours(mine.filter(a => a.status === 'approved').reduce((s, a) => s + a.hours, 0))}</b></div></div>
        <div class="hist">${mine.map(a => { const corr = a.correction; return `<div class="hrow"><div class="top"><span><b>${U.date(a.date, { weekday: true })}</b><br><small>${a.id}${a.activityId ? ' · ' + esc(C.L(C.activity(a.activityId), 'title')) : ''}</small></span>${corr && corr.status === 'pending' ? `<span class="st st-pending">${t('statusCorrection')}</span>` : `<span class="st st-${a.status === 'approved' ? 'paid' : a.status}">${t({ pending: 'statusPending', approved: 'statusApprovedAtt', rejected: 'statusRejected' }[a.status])}</span>`}</div>
          <div class="meta"><span><b>${U.hours(a.hours)}</b>${corr && corr.status === 'pending' ? ` → ${U.hours(corr.hours)}` : ''}</span>${!(corr && corr.status === 'pending') ? `<button class="btn btn-sm" data-act="correct" data-id="${a.id}">${tt('申请更正', 'Request correction')}</button>` : ''}</div>
          ${a.rejectReason ? `<small style="color:var(--red)">${tt('驳回原因：', 'Reason: ')}${esc(a.rejectReason)}</small>` : ''}${corr && corr.status === 'rejected' ? `<small style="color:var(--red)">${tt('更正未通过', 'Correction declined')}${corr.rejectReason ? '：' + esc(corr.rejectReason) : ''}</small>` : ''}</div>`; }).join('') || `<div class="panel empty">${tt('还没有考勤记录', 'No records yet')}</div>`}</div>
        <p class="fine">${tt('提交后不能直接修改；如有错误，请点“申请更正”，由审核人确认。', 'Submitted records cannot be edited. Use “Request correction” and a reviewer will confirm.')}</p>`;
    }
    if (st.justDone) {
      const a = C.db.attendance.find(x => x.id === st.justDone);
      return head + `<div class="panel done"><i>${icon('check')}</i><h2>${tt('已提交', 'Submitted')}</h2><p class="muted">${a.id} · ${U.date(a.date)} · ${U.hours(a.hours)}${a.activityId ? '<br>' + esc(C.L(C.activity(a.activityId), 'title')) : ''}</p><p class="muted small">${tt('负责人审核后，状态会显示在“历史考勤”。', 'Once reviewed, the status shows under History.')}</p><button class="btn btn-primary go" data-act="again">${tt('再登记一条', 'Log another')}</button></div>`;
    }
    const codeAct = st.code ? C.activityByCode(st.code) : null;
    const yday = C.addDays(C.today(), -1);
    return head + `<form class="panel" id="att-form"><div class="panel-h"><h2>${tt('本次考勤', 'This entry')}</h2><small>${U.date(C.today())}</small></div>
      <div class="blk"><div class="lbl">${icon('hash')}${tt('活动编码', 'Event code')} <em>${tt('（选填）', '(optional)')}</em></div><input class="input big" name="code" value="${esc(st.code)}" placeholder="${tt('参加活动时填写，例如 WF1215', 'If you worked an event, e.g. WF1215')}" autocapitalize="characters">
        <div id="code-msg">${st.code ? codeAct ? `<div class="code-ok">✓ ${esc(C.L(codeAct, 'title'))} · ${U.date(codeAct.start)}</div>` : `<div class="code-bad">${t('err_badCode')}</div>` : ''}</div></div>
      <div class="blk"><div class="lbl">${icon('calendar')}${tt('日期', 'Date')}<span class="quick"><button type="button" class="pill ${st.date === C.today() ? 'on' : ''}" data-date="${C.today()}">${t('today')}</button><button type="button" class="pill ${st.date === yday ? 'on' : ''}" data-date="${yday}">${t('yesterday')}</button></span></div><input class="input big" type="date" name="date" value="${st.date}" max="${C.today()}" required></div>
      <div class="blk"><div class="lbl">${icon('clock')}${tt('工作时长', 'Hours worked')}</div><div class="stepper-h"><button type="button" data-step="-0.25">−</button><span class="val"><input class="input big" name="hours" type="number" step="0.25" min="0" max="24" inputmode="decimal" value="${st.hours}"><span>${t('hours')}</span></span><button type="button" data-step="0.25">+</button></div>
        <div class="quick-h">${[2, 3, 4, 6, 8].map(h => `<button type="button" class="pill ${+st.hours === h ? 'on' : ''}" data-hours="${h}">${U.hours(h)}</button>`).join('')}<small>${tt('以 0.25 小时（15 分钟）为单位', 'In 0.25-hour (15-min) steps')}</small></div></div>
      <div class="blk"><div class="lbl">${icon('note')}${tt('备注', 'Note')} <em>${tt('（选填）', '(optional)')}</em></div><input class="input big" name="note" value="${esc(st.note)}" placeholder="${tt('例如：前台接待、整理物资', 'e.g. front desk, sorting supplies')}"></div>
      <button class="btn btn-primary go">${tt('提交考勤', 'Submit')} ${icon('arrow')}</button>
      <p class="fine">${tt('提交后不能直接修改；如有错误，可在“历史考勤”中申请更正。', 'You cannot edit after submitting; request a correction under History.')}</p></form>`;
  }
  function render() { app.innerHTML = view(); document.title = tt('考勤登记', 'Log hours') + ' · CACHS'; }

  const sync = f => { st.code = f.code.value.trim(); st.date = f.date.value; st.hours = f.hours.value; st.note = f.note.value; };
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const f = document.getElementById('att-form'); if (f) sync(f);
    if (b.dataset.tab) { st.tab = b.dataset.tab; st.justDone = null; render(); }
    else if (b.dataset.date) { st.date = b.dataset.date; render(); }
    else if (b.dataset.hours) { st.hours = +b.dataset.hours; render(); }
    else if (b.dataset.step) { st.hours = Math.max(0, Math.min(24, Math.round(((+st.hours || 0) + +b.dataset.step) * 4) / 4)); render(); }
    else if (b.dataset.act === 'logout') { C.logout(); render(); }
    else if (b.dataset.act === 'again') { st.justDone = null; render(); }
    else if (b.dataset.act === 'correct') {
      const a = C.db.attendance.find(x => x.id === b.dataset.id);
      modalRoot.innerHTML = `<div class="modal-back"><div class="modal"><div class="modal-h"><h3>${tt('申请更正', 'Request a correction')} ${a.id}</h3><button class="btn btn-ghost btn-sm" data-close>${icon('x')}</button></div><form id="corr" data-id="${a.id}"><div class="modal-b"><div class="row2"><div class="field"><label>${tt('正确日期', 'Correct date')}</label><input class="input" type="date" name="date" value="${a.date}" max="${C.today()}"></div><div class="field"><label>${tt('正确时长', 'Correct hours')}</label><input class="input" type="number" step="0.25" min="0.25" max="24" name="hours" value="${a.hours}"></div></div><div class="field"><label>${tt('原因', 'Reason')} *</label><textarea class="input" name="note" required></textarea></div></div><div class="modal-f"><button type="button" class="btn" data-close>${t('cancel')}</button><button class="btn btn-primary">${t('submit')}</button></div></form></div></div>`;
    }
  });
  app.addEventListener('input', e => {
    if (e.target.name === 'code') { const v = e.target.value.trim(); const a = v ? C.activityByCode(v) : null; document.getElementById('code-msg').innerHTML = v ? a ? `<div class="code-ok">✓ ${esc(C.L(a, 'title'))} · ${U.date(a.start)}</div>` : `<div class="code-bad">${t('err_badCode')}</div>` : ''; }
  });
  modalRoot.addEventListener('click', e => { if (e.target.classList.contains('modal-back') || e.target.closest('[data-close]')) modalRoot.innerHTML = ''; });
  modalRoot.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; const d = Object.fromEntries(new FormData(f));
    if (U.attempt(() => C.requestCorrection(f.dataset.id, d), tt('更正申请已提交', 'Correction requested'))) { modalRoot.innerHTML = ''; render(); }
  });
  app.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; const d = Object.fromEntries(new FormData(f));
    if (f.id === 'login') { if (U.attempt(() => C.login(d.u, d.p))) render(); return; }
    if (f.id === 'att-form') {
      sync(f);
      const r = U.attempt(() => C.submitAttendance({ date: d.date, hours: d.hours, code: d.code.trim(), note: d.note }));
      if (r) { st.justDone = r.id; st.hours = 0; st.code = ''; st.note = ''; st.date = C.today(); render(); window.scrollTo(0, 0); }
    }
  });
  window.addEventListener('langchange', render);
  window.addEventListener('storage', () => { if (!document.querySelector('input:focus,textarea:focus')) render(); });
  render();
})();
