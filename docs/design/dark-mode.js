// use_figma script: add Dark mode to "tokens", bind scrims to overlay/scrim, and build "08 Dark mode" preview section.
// File: 1PLMgNYpSb16K9VY7EgbFH  (run once Figma MCP quota is available)
const col = (await figma.variables.getLocalVariableCollectionsAsync()).find(c => c.name === 'tokens');
col.renameMode(col.modes[0].modeId, 'Light');
const lightId = col.modes[0].modeId;
const darkId = (col.modes.find(m => m.name === 'Dark') || {}).modeId || col.addMode('Dark');
const h = x => ({ r: parseInt(x.slice(1, 3), 16) / 255, g: parseInt(x.slice(3, 5), 16) / 255, b: parseInt(x.slice(5, 7), 16) / 255 });
const D = {
  'bg/base': '#1E1B24', 'surface/card': '#2A2633', 'surface/sunk': '#24202C', 'border/subtle': '#3D3748',
  'text/primary': '#F3EEF8', 'text/secondary': '#C9C1D6', 'text/on-brand': '#1E1B24',
  'brand/primary': '#A897E6', 'brand/soft': '#3A3252', 'brand/line': '#4D4466',
  'status/overdue-ink': '#E36A7C', 'status/urgent-bg': '#5A2A33', 'status/urgent-ink': '#FF8A8A',
  'status/soon-bg': '#4D3A22', 'status/soon-ink': '#F0A64A', 'status/ok-bg': '#1F4A33', 'status/ok-ink': '#5FD08E',
  'status/none-bg': '#343B47', 'status/none-ink': '#A3B1C6'
};
const vars = (await figma.variables.getLocalVariablesAsync()).filter(v => v.variableCollectionId === col.id);
for (const v of vars) {
  if (D[v.name]) v.setValueForMode(darkId, h(D[v.name]));
  else if (v.resolvedType === 'FLOAT') v.setValueForMode(darkId, v.valuesByMode[lightId]);
}
let scrimVar = vars.find(v => v.name === 'overlay/scrim');
if (!scrimVar) { scrimVar = figma.variables.createVariable('overlay/scrim', col, 'COLOR'); scrimVar.scopes = ['FRAME_FILL']; }
scrimVar.setValueForMode(lightId, h('#2D2A32')); scrimVar.setValueForMode(darkId, h('#000000'));
for (const s of figma.currentPage.findAll(n => n.name === 'scrim' && n.type === 'FRAME'))
  s.fills = [figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.5 }, 'color', scrimVar)];
const draft = await figma.getNodeByIdAsync('13:188');
const ds = figma.createSection(); ds.name = '08 Dark mode'; figma.currentPage.appendChild(ds);
ds.x = 0; ds.y = draft.y + draft.height + 200;
let x = 80; const ids = [];
for (const id of ['10:177', '10:205', '13:189', '15:2366', '10:288']) {
  const c = (await figma.getNodeByIdAsync(id)).clone(); ds.appendChild(c); c.x = x; c.y = 120; x += c.width + 80;
  c.setExplicitVariableModeForCollection(col, darkId); c.name += ' · Dark'; ids.push(c.id);
}
ds.resizeWithoutConstraints(x, 1260);
return { darkId, section: ds.id, ids };
