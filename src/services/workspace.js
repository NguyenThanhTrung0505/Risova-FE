import { listAll, request } from './api.js';

export const EMPTY_DATA = Object.fromEntries(['users', 'specialties', 'work_shifts', 'locations', 'failure_codes', 'assets', 'asset_thresholds', 'telemetry_logs', 'alerts', 'maintenance_schedules', 'spare_parts', 'work_orders', 'inventory_transactions', 'activities', 'audit_logs'].map(key => [key, []]));
export function toSnake(value) {
  if (Array.isArray(value)) return value.map(toSnake);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`), toSnake(item)]));
}
export function toCamel(value) {
  if (Array.isArray(value)) return value.map(toCamel);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()), toCamel(item)]));
}
export const pick = (object, keys) => Object.fromEntries(keys.filter(key => object[key] !== undefined).map(key => [key, object[key]]));
export function normalizeUser(raw) {
  const user = toSnake(raw);
  const specialty = user.specialties?.[0] || user.user_specialties?.[0];
  const today = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'}).format(new Date());
  const shift = user.user_shifts?.find(item => item.work_date?.slice(0, 10) === today);
  return { ...user, specialty_id: specialty?.specialty_id ?? specialty?.id ?? null, skill_level: specialty?.skill_level ?? 1,
    work_shift_id: shift?.shift_id ?? null, work_date: shift?.work_date?.slice(0, 10) ?? '',
    avatar_initials: (user.full_name || '').trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase() };
}
export function normalizeOrder(raw) {
  const order = toSnake(raw);
  return { ...order, due_date: order.scheduled_end?.slice(0, 10) || null, is_archived: order.status === 'CANCELLED',
    ...(order.checklists ? {checklists: order.checklists.map(item => ({...item, image_url: item.evidence_image_url}))} : {}) };
}

export async function loadWorkspace(user, signal, previous = EMPTY_DATA) {
  const manager = ['ADMIN', 'MANAGER'].includes(user.role);
  const inventory = user.role !== 'STAFF';
  const iot = user.role !== 'INVENTORY_STAFF';
  const sources = {
    assets: '/assets', locations: '/locations', users: manager ? '/users' : '/users/directory',
    specialties: '/specialties', work_shifts: '/work-shifts', failure_codes: '/failure-codes', work_orders: '/work-orders',
    maintenance_schedules: ['ADMIN', 'MANAGER', 'TECHNICIAN'].includes(user.role) ? '/schedules' : null,
    spare_parts: inventory ? '/inventory/parts' : null, inventory_transactions: inventory ? '/inventory/transactions' : null,
    alerts: iot ? '/iot/alerts' : null, audit_logs: user.role === 'ADMIN' ? '/audit-logs' : null,
  };
  const entries = await Promise.all(Object.entries(sources).map(async ([key, path]) => [key, path ? toSnake(await listAll(path, signal)) : []]));
  const data = { ...EMPTY_DATA, ...Object.fromEntries(entries) };
  data.users = data.users.map(normalizeUser);
  if (!data.users.some(item => item.id === user.id)) data.users.push(user);
  data.assets = data.assets.map(asset => ({ ...asset, installed_date: asset.installed_date?.slice(0,10) || null, warranty_expiry: asset.warranty_expiry?.slice(0,10) || null,
    details: {...(asset.asset_details || {}), model: asset.asset_details?._model || '', purchase_date: asset.asset_details?.purchase_date?.slice(0,10) || null},
    parts: (asset.asset_boms || []).map(item => ({ ...item, quantity_needed: Number(item.standard_quantity) })),
    location_name: data.locations.find(item => item.id === asset.location_id)?.name,
    is_archived: asset.status === 'RETIRED', health_score: null,
  }));
  data.asset_thresholds = data.assets.flatMap(asset => asset.asset_thresholds || []);
  data.work_orders = data.work_orders.map(order => {
    const cached = previous.work_orders.find(item => item.id === order.id);
    return normalizeOrder(cached?.updated_at === order.updated_at ? { ...cached, ...order } : order);
  });
  data.spare_parts = data.spare_parts.map(part => ({...part, quantity_in_stock: Number(part.quantity_in_stock), reserved_quantity: Number(part.reserved_quantity || 0), min_stock_level: Number(part.min_stock_level), unit_price: Number(part.unit_price), is_low_stock: Number(part.quantity_in_stock) <= Number(part.min_stock_level)}));
  data.maintenance_schedules = data.maintenance_schedules.map(schedule => ({...schedule, parts: (schedule.schedule_parts || []).map(item => ({...item, quantity_needed: Number(item.quantity)}))}));
  data.alerts = data.alerts.map(alert => {
    const threshold = data.asset_thresholds.find(item => item.id === alert.threshold_id);
    const asset = data.assets.find(item => item.id === alert.asset_id);
    return {...alert, metric_type: threshold?.metric_type, title: `${asset?.asset_code || ''} · ${threshold?.metric_type || 'Cảnh báo'}`, description: `${asset?.name || ''}: ${alert.trigger_value} ${threshold?.unit || ''}`, threshold_val: alert.threshold_value ?? threshold?.[alert.level === 'DANGER' ? 'danger_limit' : 'warning_limit']};
  });
  data.audit_logs = data.audit_logs.map(log => ({...log, user_name: log.user_name || data.users.find(item => item.id === log.user_id)?.full_name}));
  data.inventory_transactions = data.inventory_transactions.map(txn => ({ ...txn, quantity: txn.transaction_type === 'ISSUE' ? Math.abs(Number(txn.quantity)) : Number(txn.quantity), note: txn.note || txn.supplier_name,
    part_name: txn.part_name || data.spare_parts.find(item => item.id === txn.part_id)?.name,
    part_code: txn.part_code || data.spare_parts.find(item => item.id === txn.part_id)?.part_code,
    wo_code: txn.wo_code || data.work_orders.find(item => item.id === txn.work_order_id)?.wo_code,
    performed_by_name: txn.performed_by_name || data.users.find(item => item.id === txn.performed_by)?.full_name,
  }));
  data.activities = data.audit_logs.slice(0, 10).map(log => ({id: log.id, type: log.action, user: data.users.find(item => item.id === log.user_id)?.full_name, title: log.action, detail: `${log.entity_type} #${log.entity_id}`, time_ago: new Date(log.created_at).toLocaleString('vi-VN'), timestamp: log.created_at}));
  // The telemetry API returns the latest 200 readings per asset.
  if (iot && previous === EMPTY_DATA) {
    const logs = [];
    for (let offset = 0; offset < data.assets.length; offset += 5) {
      const batch = await Promise.all(data.assets.slice(offset, offset + 5).map(asset => request(`/iot/assets/${asset.id}/logs?limit=200`, {signal})));
      logs.push(...batch.flat());
    }
    data.telemetry_logs = toSnake(logs).sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  } else data.telemetry_logs = previous.telemetry_logs;
  return data;
}
