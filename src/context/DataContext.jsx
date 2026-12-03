/* eslint-disable react-refresh/only-export-components -- Shared context providers and hooks. */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ENUMS } from '../constants/enums';
import { authApi, getToken, request, setToken } from '../services/api';
import { EMPTY_DATA, loadWorkspace, normalizeOrder, normalizeUser, pick, toCamel, toSnake } from '../services/workspace';
import { checklistPayload, workOrderContentPayload } from '../services/workOrders';

const DataContext = createContext(null);
const AuthContext = createContext(null);
const assetFields = ['name','locationId','parentAssetId','priority','requiredSpecialtyId','status','currentMeter','meterUnit','qrCodeUrl','installedDate','warrantyExpiry','details'];
const detailFields = ['manufacturer','model','serialNumber','description','purchaseDate','purchasePrice','imageUrl','documentUrl'];
const today = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'}).format(new Date());

export function DataProvider({ children }) {
  const [data, setData] = useState(EMPTY_DATA);
  const dataRef = useRef(EMPTY_DATA);
  const [currentUser, setCurrentUser] = useState(null);
  const userRef = useRef(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const [dataError, setDataError] = useState('');
  const [toasts, setToasts] = useState([]);
  const pending = useRef(false);
  const epoch = useRef(0);
  const controller = useRef(null);
  const timers = useRef(new Set());
  const addToast = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID();
    setToasts(previous => [...previous, {id, message, type}]);
    const timer = setTimeout(() => { setToasts(previous => previous.filter(item => item.id !== id)); timers.current.delete(timer); }, 5000);
    timers.current.add(timer);
  }, []);
  const applyData = useCallback(next => { dataRef.current = next; setData(next); }, []);
  const applyUser = useCallback(user => { userRef.current = user; setCurrentUser(user); }, []);
  const logout = useCallback(() => {
    epoch.current++; controller.current?.abort();
    setToken(null); applyUser(null); applyData(EMPTY_DATA); setLoading(false); setDataError('');
    for (const key of ['risova_cmms_current_user','risova_cmms_is_authenticated','risova_cmms_database_v1']) localStorage.removeItem(key);
  }, [applyData, applyUser]);
  const refreshData = useCallback(async (user = userRef.current, forceTelemetry = false) => {
    if (!user || user.must_change_password) return;
    controller.current?.abort();
    const active = new AbortController(); controller.current = active;
    const session = epoch.current;
    setLoading(true); setDataError('');
    try {
      const next = await loadWorkspace(user, active.signal, forceTelemetry ? EMPTY_DATA : dataRef.current);
      if (session === epoch.current && !active.signal.aborted) applyData(next);
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (session === epoch.current) setDataError(error.message);
      throw error;
    } finally { if (controller.current === active) setLoading(false); }
  }, [applyData]);
  useEffect(() => {
    let mounted = true;
    const expired = () => { logout(); addToast('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'warning'); };
    window.addEventListener('risova:session-expired', expired);
    (async () => {
      try {
        if (getToken()) {
          const user = normalizeUser(await request('/users/me'));
          if (!mounted) return;
          applyUser(user); await refreshData(user);
        }
      } catch (error) { if (mounted && error.status !== 401) setDataError(error.message); }
      finally { if (mounted) setAuthReady(true); }
    })();
    const activeTimers = timers.current;
    return () => { mounted = false; controller.current?.abort(); window.removeEventListener('risova:session-expired', expired); for (const timer of activeTimers) clearTimeout(timer); };
  }, [addToast, applyUser, logout, refreshData]);

  const loginWithCredentials = async (email, password) => {
    try { const result = await authApi.login(email, password); return {ok: true, ...result, user: normalizeUser(result.user)}; }
    catch (error) { return {ok: false, error: error.message}; }
  };
  const completeLogin = result => {
    epoch.current++; setToken(result.token); applyUser(result.user); applyData(EMPTY_DATA);
    refreshData(result.user).catch(() => {});
  };
  const updateProfile = async updates => {
    try {
      await request('/users/me', {method: 'PATCH', body: pick(toCamel(updates), ['fullName','email','phone'])});
      applyUser(normalizeUser(await request('/users/me'))); addToast('Đã cập nhật hồ sơ cá nhân.'); return true;
    } catch (error) { addToast(error.message, 'error'); return false; }
  };
  const changePassword = async (oldPassword, newPassword) => {
    await authApi.changePassword(oldPassword, newPassword);
    const user = normalizeUser(await request('/users/me')); applyUser(user); await refreshData(user); return true;
  };
  const perform = async (operation, message) => {
    if (pending.current) { addToast('Đang lưu thay đổi, vui lòng chờ.', 'info'); return false; }
    const session = epoch.current;
    pending.current = true; setSaving(true); setMutationError('');
    try {
      const result = await operation();
      if (session !== epoch.current) return false;
      if (message) addToast(message);
      try { await refreshData(); } catch { addToast('Đã lưu trên máy chủ. Hãy tải lại dữ liệu để xem thay đổi.', 'warning'); }
      return result ?? true;
    } catch (error) { if (session === epoch.current) {setMutationError(error.message); addToast(error.message, 'error');} return false; }
    finally { pending.current = false; setSaving(false); }
  };
  const unsupported = feature => { addToast(`Chức năng ${feature} chưa được máy chủ hỗ trợ.`, 'warning'); return false; };
  const hydrateWorkOrder = async id => {
    const session = epoch.current;
    const order = normalizeOrder(await request(`/work-orders/${id}`));
    if (session === epoch.current) applyData({...dataRef.current, work_orders: dataRef.current.work_orders.map(item => item.id === Number(id) ? order : item)});
    return order;
  };
  const createAsset = input => perform(async () => {
    const created = [];
    for (const item of Array.isArray(input) ? input : [input]) {
      const body = pick(toCamel(item), ['assetCode', ...assetFields]);
      body.requiredSpecialtyId = Number(body.requiredSpecialtyId);
      body.locationId = Number(body.locationId);
      body.currentMeter = Number(body.currentMeter || 0);
      body.details = body.details || pick(toCamel(item), detailFields);
      for (const key of ['installedDate','warrantyExpiry']) if (!body[key]) delete body[key];
      if (body.details) body.details = pick(body.details, detailFields);
      if (!body.requiredSpecialtyId) throw new Error('Vui lòng chọn chuyên môn yêu cầu cho thiết bị.');
      created.push(await request('/assets', {method: 'POST', body}));
    }
    return Array.isArray(input) ? created : created[0];
  }, 'Đã thêm thiết bị.');
  const updateAsset = (id, updates) => perform(async () => {
    const body = pick(toCamel(updates), assetFields);
    if (body.details) body.details = pick(body.details, detailFields);
    if (Object.keys(body).length) await request(`/assets/${id}`, {method: 'PATCH', body});
    if (updates.parts) await request(`/assets/${id}/bom`, {method: 'PATCH', body: updates.parts.map(part => ({partId: Number(part.part_id), standardQuantity: Number(part.quantity_needed)}))});
    return true;
  }, 'Đã cập nhật thiết bị.');
  const createWorkOrder = input => perform(() => {
    const body = pick(toCamel(input), ['assetId','title','description','woType','priority','assignedTo','scheduledStart','scheduledEnd','estimatedCost','laborHours']);
    if (input.schedule_id) body.scheduleId = Number(input.schedule_id);
    body.assetId = Number(body.assetId); body.assignedTo = body.assignedTo ? Number(body.assignedTo) : null;
    body.estimatedCost = Number(body.estimatedCost || 0); body.autoAssign = !body.assignedTo;
    body.laborHours = Number(body.laborHours || 0);
    for (const key of ['scheduledStart','scheduledEnd']) { if (body[key]) body[key] = new Date(body[key]).toISOString(); else delete body[key]; }
    body.parts = (input.parts || []).map(part => ({partId: Number(part.part_id), quantityNeeded: Number(part.quantity_needed)}));
    body.checklists = checklistPayload(input.checklists || []);
    return request('/work-orders', {method: 'POST', body});
  }, 'Đã tạo lệnh làm việc.');
  const rememberOrder = raw => {
    const order=normalizeOrder(raw);
    applyData({...dataRef.current,work_orders:dataRef.current.work_orders.map(item=>item.id===order.id?order:item)});
    return order;
  };
  const updateWorkOrder = (id,input,original = dataRef.current.work_orders.find(item=>item.id===id)) => perform(async () => {
    const body=workOrderContentPayload(input,original,['ADMIN','MANAGER'].includes(userRef.current?.role));
    if(!Object.keys(body).length)return original;
    return rememberOrder(await request(`/work-orders/${id}`,{method:'PATCH',body}));
  }, 'Đã lưu nội dung lệnh làm việc.');
  const addWorkOrderChecklist = (id,input) => perform(async () => {
    const order=dataRef.current.work_orders.find(item=>item.id===id);
    const body=checklistPayload([input])[0]; delete body.stepNumber;
    body.expectedUpdatedAt=order?.updated_at ?? null;
    return rememberOrder(await request(`/work-orders/${id}/checklists`,{method:'POST',body}));
  }, 'Đã thêm nhiệm vụ checklist.');
  const reopenWorkOrder = (id,input,original) => perform(async () => {
    const body={status:input.status,reason:input.reason.trim(),expectedUpdatedAt:original.updated_at ?? null};
    if(input.status==='ASSIGNED' && input.assigned_to)body.assignedTo=Number(input.assigned_to);
    return rememberOrder(await request(`/work-orders/${id}/reopen`,{method:'POST',body}));
  }, 'Đã mở lại lệnh làm việc.');
  const updateWorkOrderStatus = (id, status, _user, note = '', extra = {}) => perform(async () => {
    const body = {status, ...pick(toCamel(extra), ['assignedTo','failureCodeId','rootCause','resolutionNotes','laborHours'])};
    if (status === 'ON_HOLD') body.holdReason = note;
    else if (status === 'CANCELLED') body.cancelReason = note;
    else if (note) body.resolutionNotes = note;
    await request(`/work-orders/${id}/status`, {method: 'PATCH', body}); return hydrateWorkOrder(id);
  }, 'Đã cập nhật trạng thái lệnh việc.');
  const toggleChecklist = (id, stepId, note = '') => perform(async () => {
    const step = dataRef.current.work_orders.find(item => item.id === id)?.checklists?.find(item => item.id === stepId);
    await request(`/work-orders/${id}/checklists/${stepId}`, {method: 'PATCH', body: {isCompleted: !step?.is_completed, note: note || ''}});
    return hydrateWorkOrder(id);
  }, 'Đã cập nhật nhiệm vụ.');
  const changeWoPart = (id, partId, action, body) => perform(async () => {
    const part = dataRef.current.work_orders.find(item => item.id === id)?.parts?.find(item => item.part_id === partId);
    if (!part) throw new Error('Không tìm thấy vật tư trong lệnh việc.');
    await request(`/inventory/wo-parts/${part.id}/${action}`, {method: 'PATCH', body}); return hydrateWorkOrder(id);
  }, 'Đã cập nhật vật tư lệnh việc.');
  const simulateIoTMeasurement = (assetId, metricType, value, unit, source = 'IOT_SENSOR') => perform(async () => {
    const result = await request('/iot/logs', {method: 'POST', body: {assetId, metricType, value: Number(value), unit, source}});
    if (result.log) applyData({...dataRef.current, telemetry_logs: [toSnake(result.log), ...dataRef.current.telemetry_logs]});
    return result;
  }, 'Đã ghi nhận số đo.');
  const changeAlert = (id, status) => perform(() => request(`/iot/alerts/${id}`, {method: 'PATCH', body: {status}}), 'Đã cập nhật cảnh báo.');
  const saveLocation = (id, input) => perform(() => request(`/locations${id ? `/${id}` : ''}`, {method: id ? 'PATCH' : 'POST', body: pick(toCamel(input), id ? ['name','locationType','parentId','description','isActive'] : ['code','name','locationType','parentId','description'])}), 'Đã lưu vị trí.');
  const createSparePart = input => perform(async () => {
    const created = [];
    for (const part of Array.isArray(input) ? input : [input]) created.push(await request('/inventory/parts', {method: 'POST', body: pick(toCamel(part), ['partCode','name','unit','quantityInStock','minStockLevel','unitPrice'])}));
    return created;
  }, 'Đã thêm vật tư.');
  const adjustStock = (partId, amount, reason, type = 'RECEIPT') => perform(() => request('/inventory/transactions', {method: 'POST', body: {partId, transactionType: type === 'ISSUE' ? 'ADJUSTMENT' : type, quantity: (type === 'ISSUE' ? -1 : 1) * Number(amount), supplierName: reason || undefined}}), 'Đã cập nhật tồn kho.');
  const createMaintenanceSchedule = input => perform(() => {
    const body = pick(toCamel(input), ['assetId','title','scheduleType','assignedSpecialtyId','frequencyDays','nextDueDate','generateLeadDays','meterInterval','nextDueMeter','generateLeadMeter','estimatedDurationHours']);
    body.assetId = Number(body.assetId);
    for (const key of ['assignedSpecialtyId','frequencyDays','generateLeadDays','meterInterval','nextDueMeter','generateLeadMeter','estimatedDurationHours']) { if (body[key] === '' || body[key] == null) delete body[key]; else if (body[key] !== undefined) body[key] = Number(body[key]); }
    if (!body.nextDueDate) delete body.nextDueDate;
    body.parts = (input.parts || []).map(part => ({partId: Number(part.part_id), quantity: Number(part.quantity_needed ?? part.quantity)}));
    return request('/schedules', {method: 'POST', body});
  }, 'Đã tạo lịch bảo trì.');
  const saveUser = async (id, input) => {
    const body = pick(toCamel(input), ['employeeCode','fullName','email','phone','role','isAvailable','password']);
    if ('phone' in body) body.phone = body.phone?.trim() || null;
    if (input.specialty_id !== undefined) {
      const existing = dataRef.current.users.find(item => item.id === id);
      const others = (existing?.user_specialties || existing?.specialties || []).slice(1).map(item => ({specialtyId: item.specialty_id || item.id, skillLevel: item.skill_level || 1}));
      body.specialties = [...(input.specialty_id ? [{specialtyId: Number(input.specialty_id), skillLevel: Number(input.skill_level || 1)}] : []), ...others.filter(item => item.specialtyId !== Number(input.specialty_id))];
    }
    const result = await request(id ? `/users/${id}` : '/users/register', {method: id ? 'PATCH' : 'POST', body});
    const userId = id || result.id || result.user?.id;
    if (input.work_shift_id) await request('/users/shifts', {method: 'POST', body: {userId, shiftId: Number(input.work_shift_id), workDate: input.work_date || today()}});
    else if (id && input.work_shift_id === null) {
      const old = dataRef.current.users.find(item => item.id === id);
      if (old?.work_shift_id) await request(`/work-shifts/${old.work_shift_id}/members/${id}`, {method: 'DELETE'});
    }
    return result;
  };
  const savePersonnel = (collection, input) => perform(() => {
    if (collection === 'users') return saveUser(input.id, input);
    const path = collection === 'specialties' ? '/specialties' : '/work-shifts';
    return request(`${path}${input.id ? `/${input.id}` : ''}`, {method: input.id ? 'PATCH' : 'POST', body: pick(toCamel(input), collection === 'specialties' ? ['name'] : ['name','startTime','endTime'])});
  }, 'Đã lưu thông tin.');
  const saveThreshold = (id, input) => perform(() => request(`/assets/${input.asset_id}/thresholds${id ? `/${id}` : ''}`, {method: id ? 'PATCH' : 'POST', body: pick(toCamel(input), ['metricType','unit','warningLimit','dangerLimit'])}), 'Đã lưu ngưỡng cảnh báo.');
  const actions = {
    createAsset, updateAsset, createWorkOrder, updateWorkOrderStatus, toggleChecklist, hydrateWorkOrder,
    issuePartForWorkOrder: (id, partId, quantity) => changeWoPart(id, partId, 'issue', {quantityIssued: Number(quantity)}),
    consumePartForWorkOrder: (id, partId) => changeWoPart(id, partId, 'return', {quantityReturned: 0}),
    simulateIoTMeasurement, acknowledgeAlert: id => changeAlert(id, 'ACKNOWLEDGED'), resolveAlert: id => changeAlert(id, 'RESOLVED'),
    createLocation: input => saveLocation(null, input), updateLocation: saveLocation,
    deleteLocation: id => perform(() => request(`/locations/${id}`, {method: 'DELETE'}), 'Đã xóa vị trí.'),
    deleteAsset: id => updateAsset(id, {status: 'RETIRED'}), createSparePart, adjustStock,
    updateSparePart: () => unsupported('sửa danh mục vật tư'),
    createMaintenanceSchedule, updateMaintenanceSchedule: () => unsupported('sửa lịch bảo trì'),
    updateWorkOrder, addWorkOrderChecklist, reopenWorkOrder,
    updateUser: (id, input) => perform(() => saveUser(id, input), 'Đã cập nhật nhân sự.'), savePersonnel,
    removePersonnel: (collection, id) => perform(() => request(`/${collection === 'specialties' ? 'specialties' : 'work-shifts'}/${id}`, {method: 'DELETE'}), 'Đã xóa danh mục.'),
    createThreshold: input => saveThreshold(null, input), updateThreshold: saveThreshold,
    resetToDefault: () => refreshData(userRef.current, true).catch(() => {}),
  };
  return <DataContext.Provider value={{data, ENUMS, loading, saving, mutationError, dataError, refreshData, toasts, addToast, removeToast: id => setToasts(previous => previous.filter(item => item.id !== id)), ...actions}}>
    <AuthContext.Provider value={{currentUser, isAuthenticated: Boolean(currentUser), authReady, loginWithCredentials, completeLogin, updateProfile, changePassword, logout}}>{children}</AuthContext.Provider>
  </DataContext.Provider>;
}
export function AuthProvider({children}) { return children; }
export function useData() { const context = useContext(DataContext); if (!context) throw new Error('useData requires DataProvider'); return context; }
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth requires DataProvider'); return context; }
