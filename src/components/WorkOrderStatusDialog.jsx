import { useState } from 'react';
import { useAuth, useData } from '../context/DataContext';
import { allowedStatuses } from '../constants/workOrderTransitions';
import Dialog from './Dialog';

export default function WorkOrderStatusDialog({order, onClose, initialStatus, title = 'Cập nhật trạng thái lệnh việc'}) {
  const {data, ENUMS, updateWorkOrderStatus, saving, mutationError} = useData();
  const {currentUser} = useAuth();
  const statuses = allowedStatuses(order, currentUser);
  const [form, setForm] = useState({status: initialStatus || statuses[0] || '', assigned_to: order.assigned_to || '', note: '', root_cause: order.root_cause || '', resolution_notes: order.resolution_notes || '', failure_code_id: order.failure_code_id || '', labor_hours: order.labor_hours || 0});
  const change = event => setForm({...form, [event.target.name]: event.target.value});
  const [submitted,setSubmitted] = useState(false);
  return <Dialog title={title} width={580} onClose={onClose}>
    <form className="space-y-4" onSubmit={async event => {
      event.preventDefault();
      setSubmitted(true);
      const extra = {assigned_to: form.assigned_to ? Number(form.assigned_to) : undefined, root_cause: form.root_cause, resolution_notes: form.resolution_notes, labor_hours: Number(form.labor_hours), failure_code_id: form.failure_code_id ? Number(form.failure_code_id) : undefined};
      if (await updateWorkOrderStatus(order.id, form.status, currentUser, form.note, extra)) onClose();
    }}>
      <div><label htmlFor="wo-status">Trạng thái</label><select id="wo-status" name="status" value={form.status} onChange={change} required>{statuses.map(status => <option key={status} value={status}>{ENUMS.WO_STATUSES[status]?.label}</option>)}</select></div>
      {form.status === 'ASSIGNED' && <div><label htmlFor="wo-assignee">Kỹ thuật viên</label><select id="wo-assignee" name="assigned_to" required value={form.assigned_to} onChange={change}><option value="">Chọn kỹ thuật viên</option>{data.users.filter(user => user.role === 'TECHNICIAN' && user.is_active !== false).map(user => <option key={user.id} value={user.id}>{user.full_name}</option>)}</select></div>}
      {['ON_HOLD','CANCELLED'].includes(form.status) && <div><label htmlFor="wo-reason">Lý do</label><textarea id="wo-reason" name="note" required value={form.note} onChange={change} /></div>}
      {form.status === 'COMPLETED' && <>
        <div><label htmlFor="wo-failure">Mã lỗi</label><select id="wo-failure" name="failure_code_id" value={form.failure_code_id} onChange={change}><option value="">Chưa xác định</option>{data.failure_codes.map(item => <option key={item.id} value={item.id}>{item.code} – {item.name}</option>)}</select></div>
        {[['root_cause','Nguyên nhân gốc rễ'],['resolution_notes','Phương án xử lý'],['labor_hours','Giờ công']].map(([key,label]) => <div key={key}><label htmlFor={'wo-' + key}>{label}</label><input id={'wo-' + key} name={key} type={key === 'labor_hours' ? 'number' : 'text'} min={0} step="any" value={form[key]} onChange={change} /></div>)}
      </>}
      {submitted && mutationError && <p role="alert" className="text-red-600 text-sm">{mutationError}</p>}
      <div className="risova-form-actions"><button type="button" onClick={onClose}>Hủy</button><button type="submit" disabled={saving || !statuses.length}>Lưu thay đổi</button></div>
    </form>
  </Dialog>;
}
