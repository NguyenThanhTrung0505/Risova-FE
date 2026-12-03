const definitionKeys = ['task_description', 'instructions', 'note', 'image_url'];
export const checklistPayload = (items = []) => items.map((item, index) => ({
  ...(typeof item.id === 'number' ? {id: item.id} : {}),
  stepNumber: index + 1,
  taskDescription: item.task_description?.trim() || '',
  instructions: item.instructions?.trim() || null,
  note: item.note?.trim() || null,
  evidenceImageUrl: item.image_url?.trim() || item.evidence_image_url?.trim() || null,
}));
export function localDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16);
}
const iso = value => value ? new Date(value).toISOString() : null;
const nullableText = value => value?.trim() || null;
export function workOrderContentPayload(input, order, manager) {
  const body = {};
  const fields = manager ? ['title','description','asset_id','wo_type','priority','assigned_to','scheduled_start','scheduled_end','estimated_cost','failure_code_id','root_cause','resolution_notes','labor_hours'] : ['description','failure_code_id','root_cause','resolution_notes','labor_hours'];
  for (const key of fields) {
    if (!(key in input)) continue;
    if (['scheduled_start','scheduled_end'].includes(key) && input[key] === localDateTime(order[key])) continue;
    const convert = ['scheduled_start','scheduled_end'].includes(key) ? iso
      : ['asset_id','assigned_to','failure_code_id','estimated_cost'].includes(key) ? value => value === '' || value == null ? null : Number(value)
      : key === 'labor_hours' ? value => Number(value || 0)
      : nullableText;
    const value = convert(input[key]);
    if (value !== convert(order[key])) body[key.replace(/_([a-z])/g, (_,letter) => letter.toUpperCase())] = value;
  }
  if (manager && input.checklists && JSON.stringify(checklistPayload(input.checklists)) !== JSON.stringify(checklistPayload(order.checklists))) body.checklists = checklistPayload(input.checklists);
  if (Object.keys(body).length) body.expectedUpdatedAt = order.updated_at ?? null;
  return body;
}
export function newChecklist() { return Object.fromEntries(definitionKeys.map(key => [key, ''])); }
