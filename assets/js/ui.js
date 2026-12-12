/* CACHS · 共用界面工具：文字字典（中/英）、格式化、图标、提示、Markdown */
(function () {
  'use strict';
  const C = window.CACHS;

  const DICT = {
    zh: {
      orgName: '大华府社区健康服务中心', adminConsole: '管理后台', live: '正式环境', demo: '演示数据',
      home: '首页', about: '关于我们', events: '活动', news: '新闻', team: '医生与团队', services: '服务项目', contact: '联系我们',
      donate: '捐助', login: '登录', logout: '退出登录', adminLogin: '管理后台',
      overview: '概览', dashboard: '工作台', ops: '日常业务', people: '人员档案', reimb: '报销审核', attendance: '考勤记录', ledger: '财务账本',
      content: '内容管理', activities: '活动管理', newsAdmin: '新闻公告', system: '系统管理', accounts: '账号与权限',
      viewSite: '查看官网', viewSiteSub: '在新窗口打开', language: '界面语言', myAccount: '我的账号',
      save: '保存', cancel: '取消', submit: '提交', edit: '编辑', back: '返回', search: '搜索', filter: '筛选', all: '全部', none: '无',
      approve: '通过', reject: '驳回', pay: '确认打款', export: '导出表格', details: '查看',
      statusPending: '待审核', statusApproved: '待打款', statusApprovedAtt: '已通过', statusPaid: '已打款', statusRejected: '已驳回',
      statusDraft: '草稿', statusPublished: '已发布', statusArchived: '已归档', statusCorrection: '更正申请',
      staff: '员工', doctor: '医生', volunteer: '义工', public: '公开', private: '不公开',
      hours: '小时', today: '今天', yesterday: '昨天',
      err_forbidden: '当前账号没有此操作权限', err_selfReview: '不能审核本人的记录', err_badState: '当前状态不允许此操作', err_required: '请填写必填项',
      err_receiptRequired: '每张报销单至少需要一张票据', err_tooManyReceipts: '每单最多 6 个票据', err_reasonRequired: '请填写原因', err_badHours: '时长须大于 0，且以 0.25 小时为单位',
      err_futureDate: '不能登记未来日期', err_badCode: '活动编码不存在，请核对', err_badLogin: '用户名或密码不正确', err_locked: '连续失败次数过多，账号已暂停登录 10 分钟',
      err_disabled: '该账号已停用', err_escalation: '不能分配超过自己权限的角色或权限', err_systemRole: '系统内置角色不可修改', err_dupCode: '活动编码已被使用', err_dupUser: '用户名已存在', err_selfDisable: '不能停用自己的账号', err_notFound: '记录不存在',
      saved: '已保存', submitted: '已提交',
    },
    en: {
      orgName: 'Chinese American Community Health Services', adminConsole: 'Admin console', live: 'Live', demo: 'Demo data',
      home: 'Home', about: 'About us', events: 'Events', news: 'News', team: 'Doctors & Team', services: 'Services', contact: 'Contact',
      donate: 'Donate', login: 'Sign in', logout: 'Sign out', adminLogin: 'Admin console',
      overview: 'Overview', dashboard: 'Dashboard', ops: 'Operations', people: 'People', reimb: 'Reimbursements', attendance: 'Attendance', ledger: 'Ledger',
      content: 'Content', activities: 'Events', newsAdmin: 'News', system: 'Administration', accounts: 'Accounts & roles',
      viewSite: 'View website', viewSiteSub: 'Opens in a new window', language: 'Language', myAccount: 'My account',
      save: 'Save', cancel: 'Cancel', submit: 'Submit', edit: 'Edit', back: 'Back', search: 'Search', filter: 'Filter', all: 'All', none: 'None',
      approve: 'Approve', reject: 'Reject', pay: 'Confirm payment', export: 'Export', details: 'View',
      statusPending: 'Awaiting review', statusApproved: 'Awaiting payment', statusApprovedAtt: 'Approved', statusPaid: 'Paid', statusRejected: 'Rejected',
      statusDraft: 'Draft', statusPublished: 'Published', statusArchived: 'Archived', statusCorrection: 'Correction',
      staff: 'Staff', doctor: 'Doctor', volunteer: 'Volunteer', public: 'Public', private: 'Private',
      hours: 'hours', today: 'Today', yesterday: 'Yesterday',
      err_forbidden: 'Your account does not have permission for this', err_selfReview: 'You cannot review your own record', err_badState: 'This action is not allowed in the current status', err_required: 'Please fill in the required fields',
      err_receiptRequired: 'Each claim needs at least one receipt', err_tooManyReceipts: 'At most 6 receipts per claim', err_reasonRequired: 'Please give a reason', err_badHours: 'Hours must be above 0, in 0.25-hour steps',
      err_futureDate: 'You cannot log a future date', err_badCode: 'No event has that code', err_badLogin: 'Wrong username or password', err_locked: 'Too many failed attempts. Sign-in is paused for 10 minutes',
      err_disabled: 'This account is disabled', err_escalation: 'You cannot grant more than your own permissions', err_systemRole: 'Built-in roles cannot be changed', err_dupCode: 'That event code is in use', err_dupUser: 'That username is taken', err_selfDisable: 'You cannot disable your own account', err_notFound: 'Record not found',
      saved: 'Saved', submitted: 'Submitted',
    },
  };
  const t = k => (DICT[C.lang()] || DICT.zh)[k] || DICT.zh[k] || k;
  const en = () => C.lang() === 'en';
  const tt = (zh, enText) => en() ? enText : zh;

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const money = (n, sign = false) => { const v = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (n < 0 ? '−$' : (sign && n > 0 ? '+$' : '$')) + v; };
  const WD_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const toDate = s => new Date(s.length <= 10 ? s + 'T12:00:00' : s);
  function date(s, opts = {}) {
    if (!s) return '—'; const d = toDate(s);
    if (en()) return d.toLocaleDateString('en-US', Object.assign({ year: 'numeric', month: 'short', day: 'numeric' }, opts.weekday ? { weekday: 'short' } : {}));
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日${opts.weekday ? ' ' + WD_ZH[d.getDay()] : ''}`;
  }
  function time(s) { const d = toDate(s); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  function dateTime(s) { return s ? date(s) + ' ' + time(s) : '—'; }
  function ago(s) {
    const days = Math.round((toDate(C.today()) - toDate(s.slice(0, 10))) / 864e5);
    if (days <= 0) return tt('今天', 'today'); if (days === 1) return tt('1 天前', '1 day ago');
    return en() ? days + ' days ago' : days + ' 天前';
  }
  function hours(h) { return en() ? `${h} ${h === 1 ? 'hour' : 'hours'}` : `${h} 小时`; }

  function avatar(p, size = '') {
    if (!p) return `<span class="av ${size}">?</span>`;
    const label = en() ? (p.nameEn || p.name).split(' ').map(x => x[0]).join('').slice(0, 2) : p.name.slice(-2);
    return `<span class="av ${size}" style="background:${p.color}">${esc(label)}</span>`;
  }
  const pname = p => p ? esc(C.L(p, 'name')) : '—';
  const typeTags = p => p.types.map(x => `<span class="tag tag-${x}">${t(x)}</span>`).join('');

  const ICONS = {
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    calendarCheck: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    receipt: '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 .7V2l-1 .7-3-2-3 2-3-2-3 2-3-2z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    external: '<path d="M7 17 17 7M7 7h10v10"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
    steth: '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    mind: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M12 5v13"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    pencil: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    youtube: '<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  };
  const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ''}</svg>`;

  function toast(msg, kind = 'ok') {
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const el = document.createElement('div'); el.className = 'toast toast-' + kind; el.textContent = msg; box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100);
  }
  function errMsg(e) { return e && e.code ? t('err_' + e.code) : (e && e.message) || String(e); }
  function attempt(fn, okMsg) { try { const r = fn(); if (okMsg) toast(okMsg); return r || true; } catch (e) { toast(errMsg(e), 'err'); if (!(e instanceof C.RuleError)) console.error(e); return null; } }

  // Minimal, safe Markdown: headings, bold, italic, lists, links, paragraphs.
  function md(src) {
    const lines = esc(src || '').split(/\r?\n/); let html = '', list = false;
    const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    let para = [];
    const flush = () => { if (para.length) { html += `<p>${inline(para.join(' '))}</p>`; para = []; } };
    for (const l of lines) {
      const h = l.match(/^(#{1,3})\s+(.*)/); const li = l.match(/^\s*[-*]\s+(.*)/);
      if (h) { flush(); if (list) { html += '</ul>'; list = false; } html += `<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`; }
      else if (li) { flush(); if (!list) { html += '<ul>'; list = true; } html += `<li>${inline(li[1])}</li>`; }
      else if (!l.trim()) { flush(); if (list) { html += '</ul>'; list = false; } }
      else { if (list) { html += '</ul>'; list = false; } para.push(l); }
    }
    flush(); if (list) html += '</ul>';
    return html;
  }

  // Compress a photo in the browser before saving (票据照片在浏览器端自动压缩).
  function readReceipt(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = reject;
      fr.onload = () => {
        if (file.type === 'application/pdf') return resolve({ name: file.name, kind: 'pdf', data: fr.result });
        const img = new Image();
        img.onload = () => {
          const max = 1400, s = Math.min(1, max / Math.max(img.width, img.height));
          const cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          resolve({ name: file.name, kind: 'image', data: cv.toDataURL('image/jpeg', 0.72) });
        };
        img.onerror = reject; img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function csv(rows, filename) {
    const out = rows.map(r => r.map(v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + out], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function langSwitch() {
    return `<div class="lang-switch" role="group" aria-label="Language"><button data-lang="zh" class="${en() ? '' : 'on'}">中文</button><button data-lang="en" class="${en() ? 'on' : ''}">EN</button></div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lang]'); if (!b) return;
    C.setLang(b.dataset.lang); document.documentElement.lang = b.dataset.lang === 'en' ? 'en' : 'zh-CN';
    window.dispatchEvent(new Event('langchange'));
  });
  document.documentElement.lang = en() ? 'en' : 'zh-CN';

  const logoImg = (cls = '') => `<img class="logo-seal ${cls}" src="assets/img/logo.png" alt="CACHS">`;
  const wordmark = () => `<span class="wordmark">CAC<b>HS</b></span>`;

  window.UI = { t, tt, en, esc, money, date, time, dateTime, ago, hours, avatar, pname, typeTags, icon, toast, errMsg, attempt, md, readReceipt, csv, langSwitch, logoImg, wordmark };
})();
