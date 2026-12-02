// use_figma script: wire prototype for Flow 1 (add task) and Flow 2 (complete task) in section "06 States & Flows".
// File: 1PLMgNYpSb16K9VY7EgbFH (run once Figma MCP quota is available)
const get = id => figma.getNodeByIdAsync(id);
const nav = (dest, t = 'DISSOLVE', dur = 0.25) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: { type: t, easing: { type: 'EASE_OUT' }, duration: dur }, preserveScrollPosition: false });
const byText = (root, txt) => {
  const t = root.findOne(n => n.type === 'TEXT' && n.characters.trim().startsWith(txt)); if (!t) return null;
  let p = t.parent; while (p && p.type !== 'INSTANCE' && !['btn', 'nv', 'inp', 'Button'].includes(p.name) && p.parent && p.parent.type !== 'SECTION') p = p.parent;
  return p || t;
};
const wired = [], miss = [];
async function wire(frameId, label, dest, trigger = { type: 'ON_CLICK' }) {
  const f = await get(frameId); const n = label ? byText(f, label) : f;
  if (!n) { miss.push(frameId + ':' + label); return; }
  await n.setReactionsAsync([{ trigger, actions: [nav(dest)] }]); wired.push(n.id + ' ' + n.name + ' -> ' + dest);
}
// Flow 1 · add task
await wire('15:3644', 'ให้ AI ช่วยแยก', '15:3796');
await wire('15:3796', 'ส่งรายงานวิทย์', '15:3948');
await wire('15:3948', 'บันทึกงาน', '15:4100');
await wire('15:4100', null, '15:3644', { type: 'AFTER_TIMEOUT', timeout: 3 });
// Flow 2 · complete task
await wire('15:4236', 'เสร็จงานแล้ว', '15:4464');
await wire('15:4464', 'เลิกทำ', '15:4236');
const f2 = await get('15:4464');
const mbNav = f2.findOne(n => n.name === 'nv' && n.findOne(t => t.type === 'TEXT' && t.characters === 'Memory Box'));
await mbNav.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [nav('15:4372')] }]);
await wire('15:4372', 'กู้คืน', '15:4410');
const f4 = await get('15:4410');
const homeNav = f4.findOne(n => n.name === 'nv' && n.findOne(t => t.type === 'TEXT' && t.characters === 'หน้าหลัก'));
await homeNav.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [nav('15:4236')] }]);
figma.currentPage.flowStartingPoints = [
  { nodeId: '15:3644', name: 'Flow 1 · เพิ่มงาน' },
  { nodeId: '15:4236', name: 'Flow 2 · เสร็จงาน' }
];
return { wired, miss };
