/* =====================================================================
   CACHS 社区健康服务数字化管理平台 · 数据层（前端原型）
   ---------------------------------------------------------------------
   所有数据保存在浏览器 localStorage 中，三个入口（官网 / 管理后台 / 考勤）
   共用同一份数据。关键业务规则在这一层强制执行，界面绕不过去：
     · 本人不能审核本人（报销、考勤）
     · 报销状态只能按 提交 → 审核 → 打款 单向流转（驳回后可修改重提）
     · 关键操作写入操作日志
     · 联系方式需要单独权限；官网只显示“公开”的人员，且永远不含联系方式
     · 登录连续失败 5 次锁定 10 分钟；停用账号立即失效
   正式上线时，这一层替换为服务端 API + 数据库约束即可，界面无需改动。
   ===================================================================== */
(function () {
  'use strict';
  const DB_KEY = 'cachs-erp-db-v1';
  const SESSION_KEY = 'cachs-erp-session';
  const LANG_KEY = 'cachs-erp-lang';

  const ORG = {
    name: '大华府社区健康服务中心',
    nameEn: 'Chinese American Community Health Services',
    short: 'CACHS',
    tagline: '致力于慈善及公益性社区健康服务',
    taglineEn: 'Dedicated to charitable, community health care',
    intro: '作为社区公益性服务机构，CACHS已连续多年在维州费郡、马州哈维郡和蒙郡等地举办主要针对低收入无医保华人的社区健康服务日，提供免费健康检查、义诊咨询及流感疫苗接种等慈善服务。此外还不定期举办专题健康讲座、培训等健康教育服务活动。',
    introEn: 'As a community nonprofit, CACHS has for years held community health days in Fairfax County, VA, and Howard and Montgomery counties, MD, mainly for low-income Chinese residents without health insurance, offering free health checks, medical consultations and flu shots. We also hold health talks and training sessions throughout the year.',
    hotlines: ['240-658-9228', '571-668-5836'],
    phone: '240-885-6138',
    transportPhone: '240-658-9228',
    email: 'contact@cachs.org',
    address: '9841 Washingtonian Blvd, Suite 200-1004, Gaithersburg, MD 20878',
    donateUrl: 'https://www.paypal.com/donate/?cmd=_s-xclick&hosted_button_id=GTVPVVYEBEUXS&source=url',
    volunteerUrl: 'https://forms.office.com/r/85a9e480pL',
    youtube: 'https://www.youtube.com/@CACHSDC',
    liveSite: 'https://www.cachs.org',
    founded: 2011,
  };

  /* ------------------------------------------------------------ permissions */
  const PERMS = [
    { group: 'people', key: 'people.view', zh: '查看人员档案', en: 'View people records', dzh: '查看所有人员的基本资料与活动、报销、考勤记录', den: 'Profiles, activity, reimbursement and attendance history' },
    { group: 'people', key: 'people.contact', zh: '查看联系方式', en: 'View contact details', dzh: '电话、邮箱、住址和紧急联系人', den: 'Phone, email, address and emergency contact' },
    { group: 'people', key: 'people.edit', zh: '新增和编辑人员', en: 'Add and edit people', dzh: '包括设置是否在官网公开', den: 'Including whether they appear on the website' },
    { group: 'reimb', key: 'reimb.submit', zh: '提交报销', en: 'Submit reimbursements', dzh: '提交和查看自己的报销，申请人固定为本人', den: 'Submit and view own claims' },
    { group: 'reimb', key: 'reimb.proxy', zh: '代他人提交报销', en: 'Submit on behalf of others', dzh: '替不便使用手机的人员录入纸质单据', den: 'Enter paper claims for others' },
    { group: 'reimb', key: 'reimb.viewAll', zh: '查看全部报销', en: 'View all reimbursements', dzh: '查看所有人的报销和票据', den: 'All claims and receipts' },
    { group: 'reimb', key: 'reimb.review', zh: '审核报销', en: 'Review reimbursements', dzh: '通过或驳回；不能审核本人的报销', den: 'Approve or reject; never your own' },
    { group: 'reimb', key: 'reimb.pay', zh: '确认打款', en: 'Confirm payment', dzh: '打款后自动记入财务账本', den: 'Payment posts to the ledger automatically' },
    { group: 'att', key: 'att.submit', zh: '提交考勤', en: 'Submit attendance', dzh: '手机端登记工作时长', den: 'Log hours on the phone' },
    { group: 'att', key: 'att.viewAll', zh: '查看全部考勤', en: 'View all attendance', dzh: '', den: '' },
    { group: 'att', key: 'att.review', zh: '审核考勤', en: 'Review attendance', dzh: '不能审核本人的考勤', den: 'Never your own' },
    { group: 'att', key: 'att.edit', zh: '编辑与代录考勤', en: 'Edit and enter attendance', dzh: '修改须填写原因', den: 'Edits require a reason' },
    { group: 'finance', key: 'finance.view', zh: '查看账本', en: 'View ledger', dzh: '', den: '' },
    { group: 'finance', key: 'finance.record', zh: '记账', en: 'Record entries', dzh: '', den: '' },
    { group: 'content', key: 'content.activities', zh: '管理活动', en: 'Manage events', dzh: '发布后立即出现在官网', den: 'Published events appear on the website' },
    { group: 'content', key: 'content.news', zh: '管理新闻公告', en: 'Manage news', dzh: '', den: '' },
    { group: 'accounts', key: 'accounts.manage', zh: '账号与权限管理', en: 'Accounts and roles', dzh: '只能分配不超过自己权限的角色', den: 'Cannot grant more than you have' },
  ];
  const PERM_GROUPS = [
    ['people', '人员档案', 'People'], ['reimb', '报销', 'Reimbursements'], ['att', '考勤', 'Attendance'],
    ['finance', '财务', 'Finance'], ['content', '官网内容', 'Website content'], ['accounts', '账号', 'Accounts'],
  ];
  const ALL_PERMS = PERMS.map(p => p.key);

  /* ------------------------------------------------------------ helpers */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const nowIso = () => new Date().toISOString();
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const uid = p => p + Math.random().toString(36).slice(2, 9);
  const AVATAR_COLORS = ['#b08a5a', '#2f6f8f', '#7a4b63', '#3d6b5a', '#8a5a3c', '#4b5d8a', '#6b4b8a', '#2f7f7a', '#9a6a2f', '#5a6b3d'];

  /* ------------------------------------------------------------ seed data (演示数据) */
  function seed() {
    const T = today();
    const P = (id, name, nameEn, types, title, titleEn, dept, deptEn, langs, extra = {}) => Object.assign({
      id, name, nameEn, types, title, titleEn, dept, deptEn, languages: langs,
      color: AVATAR_COLORS[(id.charCodeAt(1) + id.length) % AVATAR_COLORS.length],
      phone: '(240) 555-' + String(1000 + Math.floor(Math.random() * 8999)),
      email: nameEn.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '') + '@example.org',
      address: '', emergency: '', joined: '2024-01-15', public: false, bio: '', bioEn: '', specialty: '', specialtyEn: '',
    }, extra);
    const people = [
      P('p01', '赵一帆', 'Yifan Zhao', ['staff'], '机构管理员', 'Administrator', '行政部', 'Administration', ['普通话', '英语'], { joined: '2016-03-01', public: true, color: '#7a4b63', bio: '负责中心日常运营与对外合作。', bioEn: 'Runs day-to-day operations and partnerships.' }),
      P('p02', '林思远', 'Siyuan Lin', ['staff'], '财务主管', 'Finance Lead', '财务部', 'Finance', ['普通话', '英语'], { joined: '2018-05-10', color: '#3d6b5a' }),
      P('p03', '周文澜', 'Wenlan Zhou', ['staff'], '中心主任', 'Center Director', '行政部', 'Administration', ['普通话', '粤语', '英语'], { joined: '2016-03-01', public: true, color: '#2f6f8f', bio: '统筹健康服务日与长者项目。', bioEn: 'Leads health days and senior programs.' }),
      P('p04', '王浩然', 'Haoran Wang', ['staff', 'volunteer'], '活动协调', 'Event Coordinator', '活动部', 'Programs', ['普通话', '英语'], { joined: '2021-09-01', color: '#b08a5a' }),
      P('p05', '宋天佑', 'Tianyou Song', ['volunteer'], '摄影义工', 'Photography Volunteer', '文宣组', 'Media', ['普通话'], { joined: '2024-12-08', color: '#8a5a3c' }),
      P('p06', '许清远', 'Qingyuan Xu', ['staff'], '内容编辑', 'Content Editor', '文宣组', 'Media', ['普通话', '英语'], { joined: '2022-02-14', color: '#4b5d8a' }),
      P('p07', '吴佩琪', 'Peiqi Wu', ['staff', 'volunteer'], '护士', 'Nurse', '健康服务部', 'Health Services', ['普通话', '粤语'], { joined: '2023-12-01', public: true, specialty: '健康筛查、流感疫苗', specialtyEn: 'Screenings, flu shots', color: '#5a6b3d', address: 'Rockville, MD', emergency: '吴先生 (240) 555-0199', bio: '注册护士，长期参与健康服务日的筛查与疫苗接种。', bioEn: 'Registered nurse; screenings and vaccinations at our health days.' }),
      P('p08', '沈立言', 'Liyan Shen', ['doctor'], '内科医生', 'Internal Medicine', '义诊医生团', 'Volunteer Physicians', ['普通话', '英语'], { public: true, specialty: '内科、慢病管理', specialtyEn: 'Internal medicine, chronic disease', joined: '2017-06-01' }),
      P('p09', '何嘉禾', 'Jiahe He', ['doctor'], '儿科医生', 'Pediatrics', '义诊医生团', 'Volunteer Physicians', ['普通话', '英语'], { public: true, specialty: '儿科、青少年健康', specialtyEn: 'Pediatrics, adolescent health', joined: '2024-06-18' }),
      P('p10', '唐静远', 'Jingyuan Tang', ['doctor'], '副主任医师', 'Associate Chief Physician', '义诊医生团', 'Volunteer Physicians', ['普通话', '粤语'], { public: true, specialty: '针灸、中医', specialtyEn: 'Acupuncture, TCM', joined: '2024-10-16' }),
      P('p11', '陈可欣', 'Kexin Chen', ['doctor'], '家庭医生', 'Family Medicine', '义诊医生团', 'Volunteer Physicians', ['普通话', '粤语', '英语'], { public: true, specialty: '家庭医学、糖尿病', specialtyEn: 'Family medicine, diabetes', joined: '2019-04-02' }),
      P('p12', '梁慕白', 'Mubai Liang', ['doctor'], '心理咨询师', 'Counselor', '义诊医生团', 'Volunteer Physicians', ['普通话', '英语'], { public: true, specialty: '心理健康、青少年辅导', specialtyEn: 'Mental health, youth counseling', joined: '2022-08-20' }),
      P('p13', '苏明宇', 'Mingyu Su', ['doctor'], '眼科医生', 'Ophthalmology', '义诊医生团', 'Volunteer Physicians', ['普通话', '英语'], { public: true, specialty: '眼科筛查', specialtyEn: 'Eye screenings', joined: '2020-10-11' }),
      P('p14', '何俊熙', 'Junxi He', ['volunteer'], '摄影义工', 'Photography Volunteer', '文宣组', 'Media', ['普通话'], { joined: '2024-01-08' }),
      P('p15', '刘正毅', 'Zhengyi Liu', ['volunteer'], '医疗助理义工', 'Medical Assistant Volunteer', '健康服务部', 'Health Services', ['普通话', '英语'], { joined: '2025-04-15' }),
      P('p16', '孙晓明', 'Xiaoming Sun', ['staff', 'volunteer'], '信息技术支持', 'IT Support', '行政部', 'Administration', ['普通话', '英语'], { joined: '2026-03-09', public: true }),
      P('p17', '梁静怡', 'Jingyi Liang', ['volunteer'], '翻译义工', 'Interpreter Volunteer', '健康服务部', 'Health Services', ['普通话', '粤语', '英语'], { public: true, joined: '2023-05-20' }),
      P('p18', '黄子昂', 'Zi\'ang Huang', ['volunteer'], '交通服务义工', 'Driver Volunteer', '交通服务组', 'Rides', ['普通话'], { joined: '2024-08-01' }),
      P('p19', '郑雅琳', 'Yalin Zheng', ['volunteer'], '热线义工', 'Hotline Volunteer', '热线组', 'Helpline', ['普通话', '粤语'], { public: true, joined: '2020-03-15' }),
      P('p20', '高明哲', 'Mingzhe Gao', ['volunteer'], '现场协助义工', 'Event Volunteer', '活动部', 'Programs', ['普通话'], { joined: '2025-09-12' }),
      P('p21', '罗安琪', 'Anqi Luo', ['volunteer'], '英语俱乐部义工', 'English Club Volunteer', '长者项目', 'Senior Programs', ['普通话', '英语'], { public: true, joined: '2024-02-01' }),
      P('p22', '方以宁', 'Yining Fang', ['staff'], '项目专员', 'Program Specialist', '长者项目', 'Senior Programs', ['普通话', '英语'], { joined: '2025-01-06' }),
      P('p23', '韦思齐', 'Siqi Wei', ['volunteer'], '现场协助义工', 'Event Volunteer', '活动部', 'Programs', ['普通话'], { joined: '2026-10-01' }),
      P('p24', '程乐天', 'Letian Cheng', ['volunteer'], '学生义工', 'Student Volunteer', '活动部', 'Programs', ['普通话', '英语'], { joined: '2026-06-20' }),
    ];

    const roles = [
      { id: 'r-admin', name: '机构管理员', nameEn: 'Administrator', system: true, perms: ALL_PERMS.slice() },
      { id: 'r-finance', name: '财务审核', nameEn: 'Finance reviewer', perms: ['people.view', 'people.contact', 'reimb.submit', 'reimb.proxy', 'reimb.viewAll', 'reimb.review', 'reimb.pay', 'att.submit', 'att.viewAll', 'finance.view', 'finance.record'] },
      { id: 'r-editor', name: '内容编辑', nameEn: 'Content editor', perms: ['people.view', 'reimb.submit', 'att.submit', 'content.activities', 'content.news'] },
      { id: 'r-staff', name: '普通员工', nameEn: 'Staff', perms: ['reimb.submit', 'att.submit'] },
    ];
    const accounts = [
      { id: 'a01', personId: 'p01', username: 'admin', password: 'demo', roleId: 'r-admin', active: true, extra: [], lastLogin: '' },
      { id: 'a02', personId: 'p02', username: 'finance', password: 'demo', roleId: 'r-finance', active: true, extra: [], lastLogin: '' },
      { id: 'a03', personId: 'p06', username: 'editor', password: 'demo', roleId: 'r-editor', active: true, extra: [], lastLogin: '' },
      { id: 'a04', personId: 'p04', username: 'staff', password: 'demo', roleId: 'r-staff', active: true, extra: ['att.review'], lastLogin: '' },
      { id: 'a05', personId: 'p03', username: 'director', password: 'demo', roleId: 'r-admin', active: true, extra: [], lastLogin: '' },
      { id: 'a06', personId: 'p07', username: 'nurse', password: 'demo', roleId: 'r-staff', active: true, extra: [], lastLogin: '' },
      { id: 'a07', personId: 'p05', username: 'photo', password: 'demo', roleId: 'r-staff', active: false, extra: [], lastLogin: '' },
    ];

    const D = n => addDays(T, n);
    const activities = [
      { id: 'e1', code: 'WF1215', title: '冬季社区免费义诊', titleEn: 'Winter Community Health Fair', category: 'clinic', summary: '内科、中医、口腔三科医生现场问诊，提供免费血压、血糖测量和用药咨询。', summaryEn: 'Internal medicine, TCM and dental consultations, free blood-pressure and glucose checks, medication advice.', location: '中心一楼多功能厅', locationEn: 'Multipurpose Hall, 1st floor', start: D(3) + 'T10:00', end: D(3) + 'T14:00', capacity: 120, cover: 'teal', image: 'p03-3.jpg', status: 'published', staff: [{ personId: 'p04', role: 'lead' }, { personId: 'p11', role: 'doctor' }, { personId: 'p10', role: 'doctor' }, { personId: 'p07', role: 'nurse' }, { personId: 'p15', role: 'volunteer' }, { personId: 'p17', role: 'volunteer' }, { personId: 'p20', role: 'volunteer' }, { personId: 'p23', role: 'volunteer' }, { personId: 'p05', role: 'volunteer' }] },
      { id: 'e2', code: 'WF1222', title: '长者冬季养生讲座', titleEn: 'Staying Well in Winter: A Talk for Seniors', category: 'talk', summary: '“老有所乐”系列：冬季常见病预防、饮食起居与防跌倒小知识。', summaryEn: 'Healthy Aging series: preventing winter illness, diet and fall prevention.', location: '中心二楼教室', locationEn: 'Classroom, 2nd floor', start: D(10) + 'T14:00', end: D(10) + 'T16:00', capacity: 60, cover: 'plum', image: 'p10-1.jpg', status: 'published', staff: [{ personId: 'p22', role: 'lead' }, { personId: 'p08', role: 'doctor' }, { personId: 'p21', role: 'volunteer' }, { personId: 'p24', role: 'volunteer' }, { personId: 'p19', role: 'volunteer' }, { personId: 'p20', role: 'volunteer' }, { personId: 'p14', role: 'volunteer' }, { personId: 'p16', role: 'volunteer' }] },
      { id: 'e3', code: 'WF1229', title: '糖尿病自我管理工作坊', titleEn: 'Managing Your Diabetes: A Workshop', category: 'workshop', summary: '慢病自我管理课程：认识血糖、饮食搭配与运动计划，小组练习。', summaryEn: 'Chronic disease self-management: understanding blood sugar, meals and exercise plans.', location: '中心二楼教室', locationEn: 'Classroom, 2nd floor', start: D(17) + 'T14:00', end: D(17) + 'T16:30', capacity: 30, cover: 'blue', image: 'p11-1.jpg', status: 'published', staff: [{ personId: 'p22', role: 'lead' }, { personId: 'p11', role: 'doctor' }, { personId: 'p07', role: 'nurse' }, { personId: 'p21', role: 'volunteer' }, { personId: 'p17', role: 'volunteer' }, { personId: 'p24', role: 'volunteer' }, { personId: 'p20', role: 'volunteer' }, { personId: 'p23', role: 'volunteer' }] },
      { id: 'e4', code: 'WF0202', title: '新春敬老联欢会', titleEn: 'Lunar New Year Celebration for Seniors', category: 'social', summary: '与长者共度新春：文艺表演、健康小游戏与新年祝福。', summaryEn: 'Celebrate the new year with our seniors: performances, health games and greetings.', location: '社区活动中心礼堂', locationEn: 'Community Center Auditorium', start: '2027-02-02T14:00', end: '2027-02-02T17:00', capacity: 200, cover: 'sage', image: 'p10-4.jpg', status: 'draft', staff: [] },
      { id: 'e5', code: 'WF1018', title: '2026年度费郡健康服务日', titleEn: '2026 Fairfax County Health Day', category: 'clinic', summary: '免费体检、医生义诊与流感疫苗接种。', summaryEn: 'Free screenings, physician consultations and flu shots.', location: '维州费郡', locationEn: 'Fairfax County, VA', start: '2026-10-18T09:00', end: '2026-10-18T14:00', capacity: 300, cover: 'teal', image: 'p03-5.jpg', status: 'archived', staff: [{ personId: 'p03', role: 'lead' }, { personId: 'p08', role: 'doctor' }, { personId: 'p07', role: 'nurse' }, { personId: 'p05', role: 'volunteer' }] },
      { id: 'e6', code: 'MC1025', title: '2026蒙郡华裔社区公益健康日', titleEn: '2026 Montgomery County Community Health Day', category: 'clinic', summary: '13位华裔医生义诊、免费流感疫苗、免费食物发放。', summaryEn: '13 Chinese-speaking physicians, free flu shots and food distribution.', location: '马州蒙郡', locationEn: 'Montgomery County, MD', start: '2026-10-25T09:00', end: '2026-10-25T14:00', capacity: 300, cover: 'blue', image: 'p07-1.jpg', status: 'archived', staff: [{ personId: 'p03', role: 'lead' }, { personId: 'p11', role: 'doctor' }, { personId: 'p13', role: 'doctor' }, { personId: 'p04', role: 'volunteer' }] },
      { id: 'e7', code: 'TF1118', title: 'CACHS 十周年庆典', titleEn: 'CACHS 10th Anniversary Celebration', category: 'social', summary: '守护社区健康十载，携手共谱公益新篇。', summaryEn: 'Ten years of caring for community health.', location: '马州盖瑟斯堡', locationEn: 'Gaithersburg, MD', start: '2026-11-15T17:00', end: '2026-11-15T21:00', capacity: 250, cover: 'plum', image: 'p10-2.jpg', status: 'archived', staff: [{ personId: 'p01', role: 'lead' }, { personId: 'p05', role: 'volunteer' }] },
    ];

    // News: titles and dates from www.cachs.org (活动及新闻); summaries written for this prototype.
    const news = [
      { id: 'n1', column: 'notice', title: '2027 春季义工招募开始', titleEn: 'Spring 2027 volunteer recruitment is open', date: D(-1), image: 'p07-1.jpg', status: 'published', excerpt: '招募翻译、医疗助理、长者陪伴、摄影等方向的义工。', excerptEn: 'We are recruiting interpreters, medical assistants, senior companions and photographers.', body: '## 招募方向\n\n- 现场翻译（普通话 / 粤语 / 英语）\n- 医疗助理（有相关背景优先）\n- 长者活动陪伴\n- 摄影与文宣\n\n欢迎学生、退休人士和在职朋友报名。请致电中文热线 **240-658-9228**，或在官网点击“成为志愿者”填写报名表。', bodyEn: '## Roles\n\n- Interpreters (Mandarin / Cantonese / English)\n- Medical assistants\n- Senior companions\n- Photography and media\n\nCall **240-658-9228** or use the “Volunteer” link on our website.' },
      { id: 'n2', column: 'center', title: '守护社区健康十载，携手共谱公益新篇 ——大华府社区健康服务中心（CACHS）隆重举办十周年庆典', titleEn: 'Ten years of caring for community health: CACHS celebrates its 10th anniversary', date: '2026-11-18', image: 'p10-2.jpg', status: 'published', excerpt: '义工、医生、合作伙伴与社区居民齐聚一堂，回顾十年公益路。', excerptEn: 'Volunteers, physicians, partners and neighbors gathered to look back on ten years of service.', body: '十年来，CACHS 的义工和医生们在维州费郡、马州蒙郡和哈维郡举办了一场又一场社区健康服务日。\n\n庆典上，我们感谢每一位付出时间与专业的义工，也感谢一路同行的合作伙伴。', bodyEn: 'For ten years, CACHS volunteers and physicians have held community health days across Fairfax, Montgomery and Howard counties.' },
      { id: 'n3', column: 'center', title: '汇聚社区大爱，守护民众健康 — 2026蒙郡华裔社区公益健康日成功举办', titleEn: '2026 Montgomery County Community Health Day held successfully', date: '2026-10-27', image: 'p03-3.jpg', status: 'published', excerpt: '华裔医生现场义诊，提供免费流感疫苗与食物发放。', excerptEn: 'Chinese-speaking physicians, free flu shots and food distribution.', body: '本次健康日由多位华裔医生现场义诊，并提供免费流感疫苗与食物发放。感谢所有义工和合作伙伴！', bodyEn: 'Physicians volunteered on site, with free flu shots and food distribution. Thank you to every volunteer and partner!' },
      { id: 'n4', column: 'center', title: '大华府2026年度费郡健康服务日成功举办 – 下周日蒙郡健康服务日精彩继续', titleEn: '2026 Fairfax County Health Day held; Montgomery County next Sunday', date: '2026-10-21', image: 'p03-5.jpg', status: 'published', excerpt: '费郡健康服务日圆满结束，蒙郡健康服务日下周日继续。', excerptEn: 'Our Fairfax County health day wrapped up; Montgomery County is next Sunday.', body: '费郡健康服务日圆满结束。下周日，蒙郡健康与资源服务日继续为社区服务。', bodyEn: 'Our Fairfax County health day wrapped up. Next Sunday, the Montgomery County health and resources day continues.' },
      { id: 'n5', column: 'notice', title: '13位华裔医生义诊、免费流感疫苗、免费食物发放 – 2026蒙郡健康与资源服务日精彩活动即将登场！', titleEn: '13 physicians, free flu shots and food: 2026 Montgomery County Health & Resources Day', date: '2026-10-14', image: 'p07-4.jpg', status: 'published', excerpt: '活动预告：义诊、疫苗与食物发放。', excerptEn: 'Coming up: consultations, vaccines and food distribution.', body: '13 位华裔医生现场义诊，提供免费流感疫苗和免费食物发放。', bodyEn: '13 Chinese-speaking physicians, free flu shots and free food.' },
      { id: 'n6', column: 'notice', title: '大华府社区健康服务中心健康讲台-老年健康及公共医疗福利资源在线系列讲座第八场预告–中风的症状和预防', titleEn: 'Online senior health series, talk 8: stroke symptoms and prevention', date: '2026-09-12', image: 'p09-3.jpg', status: 'published', excerpt: '在线讲座：认识中风的早期症状与预防方法。', excerptEn: 'Online talk: early signs of stroke and how to prevent it.', body: '本场讲座介绍中风的早期症状、急救要点和日常预防。', bodyEn: 'This talk covers early stroke symptoms, first response and prevention.' },
      { id: 'n7', column: 'story', title: '传花不忘初心，接力共赴未来', titleEn: 'Passing the torch: carrying our mission forward', date: '2026-08-25', image: 'p10-1.jpg', status: 'published', excerpt: '一代代义工接力，守护社区健康的初心不变。', excerptEn: 'Generations of volunteers carry the same mission forward.', body: '一代代义工接力，守护社区健康的初心不变。', bodyEn: 'Generations of volunteers carry the same mission forward.' },
      { id: 'n8', column: 'notice', title: '大华府社区健康服务中心 2026年度公益健康检查开始接受报名', titleEn: 'Registration open for 2026 free health screenings', date: '2026-08-04', image: 'p06-4.jpg', status: 'published', excerpt: '面向低收入、无医保华人居民的免费健康检查开始报名。', excerptEn: 'Free screenings for low-income, uninsured Chinese residents: registration is open.', body: '请致电中文热线 240-658-9228 / 571-668-5836 报名。', bodyEn: 'Call 240-658-9228 / 571-668-5836 to register.' },
      { id: 'n9', column: 'story', title: '欢迎罗娅社区医生加入中心医疗团队', titleEn: 'Welcoming a new community physician', date: '2026-11-10', image: 'p03-1.jpg', status: 'draft', excerpt: '人物故事（草稿）', excerptEn: 'Story (draft)', body: '草稿', bodyEn: '' },
    ];

    // Reimbursements
    const R = (id, personId, enteredBy, title, category, amount, date, activityId, status, extra = {}) => Object.assign({
      id, personId, enteredBy, title, category, amount, date, activityId, note: '', status, receipts: [{ name: 'receipt-' + id + '.jpg', kind: 'demo' }],
      reviewer: null, reviewedAt: null, payer: null, paidAt: null, ledgerId: null, submittedAt: date + 'T11:00:00', log: [],
    }, extra);
    const reimbursements = [
      R('BX2612-1002', 'p04', 'p04', '培训营午餐', '餐饮', 18.06, D(-4), 'e1', 'pending'),
      R('BX2612-1005', 'p01', 'p01', '中秋月饼及礼盒', '活动物资', 86.86, D(-3), 'e7', 'pending'),
      R('BX2612-1004', 'p08', 'p08', '双语健康手册印刷', '印刷', 15.32, D(-2), 'e2', 'pending'),
      R('BX2612-1001', 'p04', 'p04', '一次性口罩手套', '医疗耗材', 185.60, D(-1), 'e1', 'pending'),
      R('BX2612-1003', 'p02', 'p02', '打印纸与墨盒', '办公用品', 234.35, D(0), null, 'pending'),
      R('BX2612-1009', 'p05', 'p02', '打印纸与墨盒', '办公用品', 111.75, '2026-11-27', 'e5', 'paid', { enteredBy: 'p02', reviewer: 'p01', reviewedAt: '2026-12-01T15:00:00', payer: 'p02', paidAt: '2026-12-03T16:00:00', note: '用于“秋季社区免费义诊”宣传单印制' }),
      R('BX2612-1021', 'p07', 'p07', '义诊血糖试纸', '医疗耗材', 24.10, '2026-11-26', 'e6', 'paid', { reviewer: 'p03', reviewedAt: '2026-11-28T10:00:00', payer: 'p02', paidAt: '2026-12-01T10:00:00' }),
      R('BX2612-1030', 'p04', 'p04', '活动横幅制作', '印刷', 41.00, '2026-11-25', 'e6', 'paid', { reviewer: 'p03', reviewedAt: '2026-11-27T10:00:00', payer: 'p02', paidAt: '2026-12-01T11:00:00' }),
      R('BX2612-1010', 'p03', 'p03', '十周年庆典场地布置', '活动物资', 188.40, '2026-11-20', 'e7', 'paid', { reviewer: 'p01', reviewedAt: '2026-11-24T10:00:00', payer: 'p02', paidAt: '2026-11-28T09:00:00' }),
      R('BX2612-1011', 'p06', 'p06', '十周年纪念册打样', '印刷', 62.50, '2026-12-05', 'e7', 'approved', { reviewer: 'p01', reviewedAt: '2026-12-08T10:00:00' }),
      R('BX2612-1012', 'p17', 'p04', '交通费（翻译义工）', '交通', 28.00, '2026-12-06', 'e6', 'approved', { reviewer: 'p03', reviewedAt: '2026-12-09T10:00:00', note: '纸质单据，代为录入' }),
      R('BX2612-1013', 'p14', 'p14', '个人用品', '其他', 45.00, '2026-12-04', null, 'rejected', { reviewer: 'p02', reviewedAt: '2026-12-06T10:00:00', rejectReason: '不属于报销范围，请补充说明用途' }),
    ];
    reimbursements.forEach(r => {
      r.log.push({ at: r.submittedAt, by: r.enteredBy, action: r.enteredBy !== r.personId ? 'proxySubmit' : 'submit', amount: r.amount });
      if (r.reviewer) r.log.push({ at: r.reviewedAt, by: r.reviewer, action: r.status === 'rejected' ? 'reject' : 'approve', amount: r.amount, note: r.rejectReason || '' });
      if (r.payer) r.log.push({ at: r.paidAt, by: r.payer, action: 'pay', amount: r.amount });
    });

    // Ledger: 6 months of income and expenses
    const ledger = [];
    let li = 1;
    const L = (date, type, category, title, amount, extra = {}) => ledger.push(Object.assign({ id: 'L' + String(li++).padStart(4, '0'), date, type, category, title, counterparty: '', amount, personId: null, activityId: null, reimbId: null, note: '', by: 'p02' }, extra));
    const months = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
    const inc = [21000, 38500, 26800, 33200, 52800], exp = [18400, 24600, 22800, 26200, 27800];
    months.forEach((m, i) => {
      L(m + '-05', 'income', '捐款', '社区个人捐款', Math.round(inc[i] * 0.35), { counterparty: '社区捐款人' });
      L(m + '-12', 'income', '政府资助', '县卫生部门项目资助', Math.round(inc[i] * 0.45), { counterparty: i % 2 ? 'Montgomery County DHHS' : 'Fairfax County Health Department' });
      L(m + '-20', 'income', '企业赞助', '企业赞助', inc[i] - Math.round(inc[i] * 0.35) - Math.round(inc[i] * 0.45), { counterparty: '本地企业' });
      L(m + '-02', 'expense', '人员薪酬', '员工工资薪酬', -Math.round(exp[i] * 0.6));
      L(m + '-03', 'expense', '场地租金', '中心月度租金', -4800, { counterparty: '物业公司' });
      L(m + '-15', 'expense', '水电网络', '水电费及网络费', -453, { counterparty: '公用事业' });
      L(m + '-18', 'expense', '活动物资', '健康服务日物资', -(exp[i] - Math.round(exp[i] * 0.6) - 4800 - 453));
    });
    L(D(-6), 'income', '活动收入', '健康讲座报名费', 460, { counterparty: '健康讲座报名者', activityId: 'e2' });
    L(D(-5), 'income', '捐款', '社区居民捐款', 523, { counterparty: '黄女士' });
    L(D(-10), 'expense', '人员薪酬', '员工工资薪酬', -18600);
    L(D(-10), 'expense', '场地租金', '中心月度租金', -4800, { counterparty: '物业公司' });
    L(D(-9), 'expense', '水电网络', '水电费及网络费', -453.37, { counterparty: '公用事业' });
    L(D(-8), 'income', '政府资助', '县卫生部门项目资助', 20, { counterparty: 'Howard County Health Department' });
    // Ledger entries created by paid reimbursements
    reimbursements.filter(r => r.status === 'paid').forEach(r => {
      const id = 'L' + String(li++).padStart(4, '0');
      ledger.push({ id, date: r.paidAt.slice(0, 10), type: 'expense', category: '报销支出', title: '报销单 ' + r.id + ' 打款', counterparty: '', amount: -r.amount, personId: r.personId, activityId: r.activityId, reimbId: r.id, note: '', by: r.payer, auto: true });
      r.ledgerId = id;
    });

    // Attendance
    const attendance = [];
    let ai = 1040;
    const A = (personId, date, hours, activityId, status, reviewer, extra = {}) => attendance.push(Object.assign({ id: 'KQ2612-' + (ai++), personId, date, hours, activityId, note: '', status, reviewer, enteredBy: personId, submittedAt: date + 'T18:00:00', log: [{ at: date + 'T18:00:00', by: extra.enteredBy || personId, action: extra.enteredBy && extra.enteredBy !== personId ? 'proxySubmit' : 'submit', hours }] }, extra));
    const actByDate = { '2026-10-18': 'e5', '2026-10-25': 'e6', '2026-11-15': 'e7' };
    const vols = ['p04', 'p05', 'p07', 'p14', 'p15', 'p17', 'p18', 'p19', 'p20', 'p21', 'p23', 'p24', 'p16'];
    Object.entries(actByDate).forEach(([date, act]) => vols.forEach((p, k) => { if ((k + date.length) % 3 !== 0 || k < 4) A(p, date, [3.5, 4, 5, 6][k % 4], act, 'approved', p === 'p04' ? 'p03' : 'p04'); }));
    for (let w = 1; w < 9; w++) ['p19', 'p21', 'p18'].forEach((p, k) => A(p, addDays(T, -w * 7 + k), [2, 3, 2.5][k], null, 'approved', 'p04'));
    A('p04', D(-8), 6, null, 'approved', 'p03');
    A('p07', D(-8), 3.5, null, 'approved', 'p04');
    A('p06', D(-8), 3.5, null, 'rejected', 'p04', { rejectReason: '日期与排班不符，请核对后申请更正' });
    A('p20', D(-9), 3.5, null, 'approved', 'p04');
    A('p01', D(-8), 3.5, null, 'approved', 'p04');
    A('p04', D(-9), 3.5, null, 'approved', 'p03');
    A('p06', D(-9), 3.5, null, 'approved', 'p04');
    A('p23', D(-1), 4, null, 'pending', null);
    A('p24', D(-1), 3, null, 'pending', null);
    A('p17', D(0), 2.5, null, 'pending', null);
    A('p15', D(-2), 5, null, 'approved', 'p04', { correction: { date: D(-2), hours: 4.5, note: '多报了半小时，申请更正', status: 'pending', at: D(-1) + 'T09:00:00' } });

    const audit = [
      { at: D(0) + 'T09:12:00', by: 'p02', action: 'reimb.submit', target: 'BX2612-1003', amount: 234.35 },
      { at: D(-1) + 'T16:40:00', by: 'p04', action: 'reimb.submit', target: 'BX2612-1001', amount: 185.60 },
      { at: D(-2) + 'T11:00:00', by: 'p08', action: 'reimb.submit', target: 'BX2612-1004', amount: 15.32 },
      { at: '2026-12-03T16:00:00', by: 'p02', action: 'reimb.pay', target: 'BX2612-1009', amount: 111.75 },
    ];

    return {
      version: 1, people, roles, accounts, activities, news, reimbursements, ledger, attendance, audit,
      subscribers: [], requests: [], loginFails: {},
      categories: {
        income: ['捐款', '政府资助', '企业赞助', '活动收入', '其他收入'],
        expense: ['人员薪酬', '场地租金', '水电网络', '活动物资', '医疗耗材', '印刷', '交通', '餐饮', '办公用品', '报销支出', '其他'],
      },
    };
  }

  /* ------------------------------------------------------------ persistence */
  let db = null;
  function load() {
    try { db = JSON.parse(localStorage.getItem(DB_KEY) || 'null'); } catch (e) { db = null; }
    if (!db || db.version !== 1) { db = seed(); save(); }
    return db;
  }
  function save() { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
  function reset() { localStorage.removeItem(DB_KEY); localStorage.removeItem(SESSION_KEY); load(); }
  window.addEventListener('storage', e => { if (e.key === DB_KEY) { db = null; load(); } });

  class RuleError extends Error { constructor(code) { super(code); this.code = code; } }
  const fail = code => { throw new RuleError(code); };

  /* ------------------------------------------------------------ session & auth */
  function session() {
    try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); if (!s) return null;
      const acc = db.accounts.find(a => a.id === s.accountId);
      if (!acc || !acc.active) { localStorage.removeItem(SESSION_KEY); return null; } // 停用账号立即失效
      return acc;
    } catch (e) { return null; }
  }
  function login(username, password) {
    const u = String(username || '').trim().toLowerCase();
    const f = db.loginFails[u];
    if (f && f.until && Date.now() < f.until) fail('locked');
    const acc = db.accounts.find(a => a.username.toLowerCase() === u);
    if (!acc || acc.password !== password) {
      const n = (f && (!f.until || Date.now() >= f.until) ? f.count : 0) + 1;
      db.loginFails[u] = { count: n, until: n >= 5 ? Date.now() + 10 * 60 * 1000 : 0 };
      save();
      fail(n >= 5 ? 'locked' : 'badLogin');
    }
    if (!acc.active) fail('disabled');
    delete db.loginFails[u];
    acc.lastLogin = nowIso();
    logAudit(acc.personId, 'login', acc.username);
    save();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ accountId: acc.id, at: nowIso() }));
    return acc;
  }
  function logout() { localStorage.removeItem(SESSION_KEY); }
  function permsOf(acc) {
    if (!acc) return [];
    const role = db.roles.find(r => r.id === acc.roleId);
    return Array.from(new Set([...(role ? role.perms : []), ...(acc.extra || [])]));
  }
  function can(perm, acc = session()) { return permsOf(acc).includes(perm); }
  function need(perm, acc) { if (!can(perm, acc)) fail('forbidden'); }
  function me() { const a = session(); return a ? person(a.personId) : null; }

  function logAudit(by, action, target, extra = {}) { db.audit.unshift(Object.assign({ at: nowIso(), by, action, target }, extra)); if (db.audit.length > 500) db.audit.length = 500; }

  /* ------------------------------------------------------------ lookups */
  const person = id => db.people.find(p => p.id === id) || null;
  const activity = id => db.activities.find(a => a.id === id) || null;
  const activityByCode = code => db.activities.find(a => a.code.toUpperCase() === String(code || '').trim().toUpperCase()) || null;

  /* ------------------------------------------------------------ people */
  function publicPeople() { // 官网：只显示“公开”的人员，且永远不含联系方式
    return db.people.filter(p => p.public).map(p => ({ id: p.id, name: p.name, nameEn: p.nameEn, types: p.types, title: p.title, titleEn: p.titleEn, dept: p.dept, deptEn: p.deptEn, specialty: p.specialty, specialtyEn: p.specialtyEn, languages: p.languages, color: p.color, bio: p.bio, bioEn: p.bioEn }));
  }
  function peopleFor(acc = session()) {
    need('people.view', acc);
    const showContact = can('people.contact', acc);
    return db.people.map(p => showContact ? p : Object.assign({}, p, { phone: null, email: null, address: null, emergency: null }));
  }
  function savePerson(data, acc = session()) {
    need('people.edit', acc);
    if (!data.name || !data.types || !data.types.length) fail('required');
    let p = data.id && person(data.id);
    if (p) { Object.assign(p, data); logAudit(acc.personId, 'people.edit', p.name); }
    else { p = Object.assign({ id: uid('p'), color: AVATAR_COLORS[db.people.length % AVATAR_COLORS.length], joined: today(), public: false, languages: [] }, data); db.people.push(p); logAudit(acc.personId, 'people.create', p.name); }
    save(); return p;
  }
  function personStats(pid) {
    const att = db.attendance.filter(a => a.personId === pid && a.status === 'approved');
    const acts = new Set(att.map(a => a.activityId).filter(Boolean));
    db.activities.forEach(a => { if (a.staff.some(s => s.personId === pid) && a.status === 'archived') acts.add(a.id); });
    const reimbs = db.reimbursements.filter(r => r.personId === pid);
    const paid = reimbs.filter(r => r.status === 'paid').reduce((s, r) => s + r.amount, 0);
    return { activities: acts.size, hours: att.reduce((s, a) => s + a.hours, 0), reimbCount: reimbs.length, paid, attCount: db.attendance.filter(a => a.personId === pid).length };
  }

  /* ------------------------------------------------------------ reimbursements */
  function nextReimbId() {
    const d = new Date(); const pre = 'BX' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + '-';
    const nums = db.reimbursements.filter(r => r.id.startsWith(pre)).map(r => +r.id.split('-')[1]);
    return pre + (Math.max(1000, ...nums) + 1);
  }
  function reimbsFor(acc = session()) {
    if (can('reimb.viewAll', acc)) return db.reimbursements;
    return db.reimbursements.filter(r => r.personId === acc.personId || r.enteredBy === acc.personId);
  }
  function canSeeReceipts(r, acc = session()) { return r.personId === acc.personId || r.enteredBy === acc.personId || can('reimb.viewAll', acc); }
  function submitReimb(data, acc = session()) {
    need('reimb.submit', acc);
    const forOther = data.personId && data.personId !== acc.personId;
    if (forOther) need('reimb.proxy', acc);
    if (!data.title || !(+data.amount > 0) || !data.date) fail('required');
    if (!data.receipts || !data.receipts.length) fail('receiptRequired');
    if (data.receipts.length > 6) fail('tooManyReceipts');
    let r = data.id && db.reimbursements.find(x => x.id === data.id);
    if (r) { // 驳回后修改重新提交
      if (r.status !== 'rejected') fail('badState');
      if (r.personId !== acc.personId && r.enteredBy !== acc.personId) fail('forbidden');
      Object.assign(r, { title: data.title, category: data.category, amount: +(+data.amount).toFixed(2), date: data.date, activityId: data.activityId || null, note: data.note || '', receipts: data.receipts, status: 'pending', reviewer: null, reviewedAt: null, rejectReason: '' });
      r.log.push({ at: nowIso(), by: acc.personId, action: 'resubmit', amount: r.amount });
    } else {
      r = { id: nextReimbId(), personId: forOther ? data.personId : acc.personId, enteredBy: acc.personId, title: data.title, category: data.category || '其他', amount: +(+data.amount).toFixed(2), date: data.date, activityId: data.activityId || null, note: data.note || '', status: 'pending', receipts: data.receipts, reviewer: null, reviewedAt: null, payer: null, paidAt: null, ledgerId: null, submittedAt: nowIso(), log: [] };
      r.log.push({ at: r.submittedAt, by: acc.personId, action: forOther ? 'proxySubmit' : 'submit', amount: r.amount });
      db.reimbursements.unshift(r);
    }
    logAudit(acc.personId, 'reimb.submit', r.id, { amount: r.amount });
    save(); return r;
  }
  function reviewReimb(id, approve, reason, acc = session()) {
    need('reimb.review', acc);
    const r = db.reimbursements.find(x => x.id === id); if (!r) fail('notFound');
    if (r.personId === acc.personId) fail('selfReview'); // 本人不能审核本人
    if (r.status !== 'pending') fail('badState');         // 状态单向流转
    if (!approve && !reason) fail('reasonRequired');
    r.status = approve ? 'approved' : 'rejected'; r.reviewer = acc.personId; r.reviewedAt = nowIso(); r.rejectReason = approve ? '' : reason;
    r.log.push({ at: r.reviewedAt, by: acc.personId, action: approve ? 'approve' : 'reject', amount: r.amount, note: reason || '' });
    logAudit(acc.personId, approve ? 'reimb.approve' : 'reimb.reject', r.id, { amount: r.amount });
    save(); return r;
  }
  function payReimb(id, acc = session()) {
    need('reimb.pay', acc);
    const r = db.reimbursements.find(x => x.id === id); if (!r) fail('notFound');
    if (r.status !== 'approved') fail('badState');
    if (r.personId === acc.personId) fail('selfReview');
    r.status = 'paid'; r.payer = acc.personId; r.paidAt = nowIso();
    const entry = { id: 'L' + String(db.ledger.length + 1).padStart(4, '0') + Math.random().toString(36).slice(2, 4), date: today(), type: 'expense', category: '报销支出', title: '报销单 ' + r.id + ' 打款', counterparty: '', amount: -r.amount, personId: r.personId, activityId: r.activityId, reimbId: r.id, note: r.title, by: acc.personId, auto: true };
    db.ledger.unshift(entry); r.ledgerId = entry.id; // 自动记账
    r.log.push({ at: r.paidAt, by: acc.personId, action: 'pay', amount: r.amount });
    logAudit(acc.personId, 'reimb.pay', r.id, { amount: r.amount });
    save(); return r;
  }
  function addReceipts(id, receipts, acc = session()) {
    const r = db.reimbursements.find(x => x.id === id); if (!r) fail('notFound');
    if (r.personId !== acc.personId && r.enteredBy !== acc.personId) fail('forbidden');
    if (!['pending', 'rejected'].includes(r.status)) fail('badState');
    if (r.receipts.length + receipts.length > 6) fail('tooManyReceipts');
    r.receipts.push(...receipts); r.log.push({ at: nowIso(), by: acc.personId, action: 'addReceipt' }); save(); return r;
  }
  function removeReceipt(id, idx, acc = session()) {
    const r = db.reimbursements.find(x => x.id === id); if (!r) fail('notFound');
    if (r.personId !== acc.personId && r.enteredBy !== acc.personId) fail('forbidden');
    if (!['pending', 'rejected'].includes(r.status)) fail('badState');
    if (r.receipts.length <= 1) fail('receiptRequired');
    r.receipts.splice(idx, 1); r.log.push({ at: nowIso(), by: acc.personId, action: 'removeReceipt' }); save(); return r;
  }

  /* ------------------------------------------------------------ ledger */
  function ledgerFor(acc = session()) { need('finance.view', acc); return db.ledger; }
  function addLedger(data, acc = session()) {
    need('finance.record', acc);
    if (!(+data.amount > 0) || !data.date || !data.category) fail('required');
    const e = { id: 'L' + Date.now().toString(36), date: data.date, type: data.type, category: data.category, title: data.title || data.category, counterparty: data.counterparty || '', amount: data.type === 'expense' ? -Math.abs(+data.amount) : Math.abs(+data.amount), personId: data.personId || null, activityId: data.activityId || null, reimbId: null, note: data.note || '', by: acc.personId };
    db.ledger.unshift(e); logAudit(acc.personId, 'ledger.add', e.title, { amount: e.amount }); save(); return e;
  }
  function monthlyTotals(n = 6) {
    const out = []; const d = new Date(); d.setDate(1);
    for (let i = n - 1; i >= 0; i--) {
      const x = new Date(d.getFullYear(), d.getMonth() - i, 1); const key = x.getFullYear() + '-' + pad(x.getMonth() + 1);
      const rows = db.ledger.filter(l => l.date.startsWith(key));
      out.push({ key, month: x.getMonth() + 1, income: rows.filter(r => r.amount > 0).reduce((s, r) => s + r.amount, 0), expense: -rows.filter(r => r.amount < 0).reduce((s, r) => s + r.amount, 0) });
    }
    return out;
  }

  /* ------------------------------------------------------------ attendance */
  function nextAttId() {
    const d = new Date(); const pre = 'KQ' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + '-';
    const nums = db.attendance.filter(r => r.id.startsWith(pre)).map(r => +r.id.split('-')[1]);
    return pre + (Math.max(1000, ...nums) + 1);
  }
  function validHours(h) { h = +h; return h > 0 && h <= 24 && Math.abs(h * 4 - Math.round(h * 4)) < 1e-9; }
  function submitAttendance(data, acc = session()) {
    need('att.submit', acc);
    const forOther = data.personId && data.personId !== acc.personId;
    if (forOther) need('att.edit', acc);
    if (!data.date || !validHours(data.hours)) fail('badHours');
    if (data.date > today()) fail('futureDate');
    let act = null;
    if (data.code) { act = activityByCode(data.code); if (!act) fail('badCode'); }
    const r = { id: nextAttId(), personId: forOther ? data.personId : acc.personId, enteredBy: acc.personId, date: data.date, hours: +data.hours, activityId: act ? act.id : null, note: data.note || '', status: 'pending', reviewer: null, submittedAt: nowIso(), log: [] };
    r.log.push({ at: r.submittedAt, by: acc.personId, action: forOther ? 'proxySubmit' : 'submit', hours: r.hours });
    db.attendance.unshift(r); logAudit(acc.personId, 'att.submit', r.id); save(); return r;
  }
  function attendanceFor(acc = session()) { if (can('att.viewAll', acc) || can('att.review', acc)) return db.attendance; return db.attendance.filter(a => a.personId === acc.personId); }
  function reviewAttendance(id, approve, reason, acc = session()) {
    need('att.review', acc);
    const r = db.attendance.find(a => a.id === id); if (!r) fail('notFound');
    if (r.personId === acc.personId) fail('selfReview');
    if (r.correction && r.correction.status === 'pending') {
      const c = r.correction;
      if (approve) { r.log.push({ at: nowIso(), by: acc.personId, action: 'correctApprove', before: { date: r.date, hours: r.hours }, after: { date: c.date, hours: c.hours } }); r.date = c.date; r.hours = c.hours; c.status = 'approved'; }
      else { c.status = 'rejected'; c.rejectReason = reason || ''; r.log.push({ at: nowIso(), by: acc.personId, action: 'correctReject', note: reason || '' }); }
      logAudit(acc.personId, 'att.correction', r.id); save(); return r;
    }
    if (r.status !== 'pending') fail('badState');
    if (!approve && !reason) fail('reasonRequired');
    r.status = approve ? 'approved' : 'rejected'; r.reviewer = acc.personId; r.reviewedAt = nowIso(); r.rejectReason = approve ? '' : reason;
    r.log.push({ at: r.reviewedAt, by: acc.personId, action: approve ? 'approve' : 'reject', note: reason || '' });
    logAudit(acc.personId, approve ? 'att.approve' : 'att.reject', r.id); save(); return r;
  }
  function requestCorrection(id, data, acc = session()) {
    const r = db.attendance.find(a => a.id === id); if (!r) fail('notFound');
    if (r.personId !== acc.personId) fail('forbidden');
    if (r.correction && r.correction.status === 'pending') fail('badState');
    if (!validHours(data.hours) || !data.date) fail('badHours');
    if (!data.note) fail('reasonRequired');
    r.correction = { date: data.date, hours: +data.hours, note: data.note, status: 'pending', at: nowIso() };
    r.log.push({ at: nowIso(), by: acc.personId, action: 'correctRequest', note: data.note });
    save(); return r;
  }
  function editAttendance(id, data, acc = session()) {
    need('att.edit', acc);
    const r = db.attendance.find(a => a.id === id); if (!r) fail('notFound');
    if (r.personId === acc.personId) fail('selfReview');
    if (!data.reason) fail('reasonRequired');
    if (!validHours(data.hours)) fail('badHours');
    const before = { date: r.date, hours: r.hours };
    r.date = data.date; r.hours = +data.hours;
    r.log.push({ at: nowIso(), by: acc.personId, action: 'edit', before, after: { date: r.date, hours: r.hours }, note: data.reason });
    logAudit(acc.personId, 'att.edit', r.id); save(); return r;
  }

  /* ------------------------------------------------------------ content */
  function publishedActivities() { return db.activities.filter(a => a.status === 'published' || a.status === 'archived'); }
  function upcomingActivities() { const t = today(); return db.activities.filter(a => a.status === 'published' && a.end.slice(0, 10) >= t).sort((a, b) => a.start.localeCompare(b.start)); }
  function pastActivities() { const t = today(); return db.activities.filter(a => (a.status === 'archived' || (a.status === 'published' && a.end.slice(0, 10) < t))).sort((a, b) => b.start.localeCompare(a.start)); }
  function saveActivity(data, acc = session()) {
    need('content.activities', acc);
    if (!data.title || !data.start) fail('required');
    if (data.code && db.activities.some(a => a.code.toUpperCase() === data.code.toUpperCase() && a.id !== data.id)) fail('dupCode');
    let a = data.id && activity(data.id);
    if (a) Object.assign(a, data); else { a = Object.assign({ id: uid('e'), staff: [], status: 'draft', cover: 'teal' }, data); db.activities.push(a); }
    logAudit(acc.personId, 'activity.' + (a.status === 'published' ? 'publish' : 'save'), a.title); save(); return a;
  }
  function publishedNews() { return db.news.filter(n => n.status === 'published').sort((a, b) => b.date.localeCompare(a.date)); }
  function saveNews(data, acc = session()) {
    need('content.news', acc);
    if (!data.title) fail('required');
    let n = data.id && db.news.find(x => x.id === data.id);
    if (n) Object.assign(n, data); else { n = Object.assign({ id: uid('n'), date: today(), status: 'draft', column: 'center' }, data); db.news.push(n); }
    logAudit(acc.personId, 'news.' + (n.status === 'published' ? 'publish' : 'save'), n.title); save(); return n;
  }
  function deleteNews(id, acc = session()) { need('content.news', acc); db.news = db.news.filter(n => n.id !== id); save(); }

  /* ------------------------------------------------------------ accounts */
  function saveRole(role, acc = session()) {
    need('accounts.manage', acc);
    const mine = permsOf(acc);
    if (role.perms.some(p => !mine.includes(p))) fail('escalation'); // 防越权
    let r = db.roles.find(x => x.id === role.id);
    if (r && r.system) fail('systemRole');
    if (r) Object.assign(r, role); else { r = Object.assign({ id: uid('r-') }, role); db.roles.push(r); }
    logAudit(acc.personId, 'role.save', r.name); save(); return r;
  }
  function saveAccount(data, acc = session()) {
    need('accounts.manage', acc);
    const mine = permsOf(acc);
    const role = db.roles.find(r => r.id === data.roleId);
    if (!role) fail('required');
    const target = data.id && db.accounts.find(a => a.id === data.id);
    if (target && target.id === acc.id && data.active === false) fail('selfDisable');
    // 防越权：不能把别人设为超过自己权限的角色；不能重置机构管理员的密码，除非自己也是
    if ([...role.perms, ...(data.extra || [])].some(p => !mine.includes(p))) fail('escalation');
    if (target && data.password && target.roleId === 'r-admin' && acc.roleId !== 'r-admin') fail('escalation');
    if (target) { Object.assign(target, data); logAudit(acc.personId, 'account.edit', target.username); }
    else {
      if (!data.username || db.accounts.some(a => a.username.toLowerCase() === data.username.toLowerCase())) fail('dupUser');
      const a = Object.assign({ id: uid('a'), active: true, extra: [], password: 'demo', lastLogin: '' }, data); db.accounts.push(a); logAudit(acc.personId, 'account.create', a.username);
    }
    save();
  }

  function subscribe(name, contact) { if (!name || !contact) fail('required'); db.subscribers.push({ name, contact, at: nowIso() }); save(); }
  function addRequest(kind, data) { db.requests.unshift(Object.assign({ id: uid('q'), kind, at: nowIso(), status: 'new' }, data)); save(); }

  function publicStats() {
    const hours = db.attendance.filter(a => a.status === 'approved').reduce((s, a) => s + a.hours, 0);
    return { founded: ORG.founded, team: db.people.filter(p => p.types.includes('doctor') || p.types.includes('volunteer')).length, hours: Math.round(hours) };
  }

  /* ------------------------------------------------------------ i18n */
  const lang = () => localStorage.getItem(LANG_KEY) || 'zh';
  const setLang = l => { localStorage.setItem(LANG_KEY, l); };
  const L = (obj, field) => { if (!obj) return ''; if (lang() === 'en') return obj[field + 'En'] || obj[field] || ''; return obj[field] || ''; }; // 英文未填写时自动显示中文

  load();
  window.CACHS = {
    ORG, PERMS, PERM_GROUPS, get db() { return db; }, load, save, reset, today, addDays, ymd,
    session, login, logout, permsOf, can, me, person, activity, activityByCode,
    publicPeople, peopleFor, savePerson, personStats,
    reimbsFor, canSeeReceipts, submitReimb, reviewReimb, payReimb, addReceipts, removeReceipt,
    ledgerFor, addLedger, monthlyTotals,
    submitAttendance, attendanceFor, reviewAttendance, requestCorrection, editAttendance, validHours,
    publishedActivities, upcomingActivities, pastActivities, saveActivity, publishedNews, saveNews, deleteNews,
    saveRole, saveAccount, subscribe, addRequest, publicStats, logAudit,
    lang, setLang, L, RuleError,
  };
})();
