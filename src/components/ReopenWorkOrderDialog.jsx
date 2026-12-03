import { useState } from 'react';
import { useData } from '../context/DataContext';
import Dialog from './Dialog';

export default function ReopenWorkOrderDialog({order, initialStatus, intent, onClose, onReopened}) {
  const {data, reopenWorkOrder, saving, mutationError}=useData();
  const technicians=data.users.filter(user=>user.role==='TECHNICIAN' && user.is_active!==false);
  const oldAssignee=technicians.find(user=>user.id===order.assigned_to);
  const [form,setForm]=useState({status:initialStatus || (oldAssignee?'ASSIGNED':'OPEN'),assigned_to:oldAssignee?.id || '',reason:''});
  const [submitted,setSubmitted]=useState(false);
  const change=event=>setForm({...form,[event.target.name]:event.target.value});
  const action=intent==='edit'?'Mở lại và chỉnh sửa':intent==='checklist'?'Mở lại và thêm nhiệm vụ':'Mở lại lệnh';
  return <Dialog title="Mở lại lệnh làm việc" width={600} onClose={onClose}><form className="space-y-4" onSubmit={async event=>{
    event.preventDefault();setSubmitted(true);
    const result=await reopenWorkOrder(order.id,form,order);
    if(result)onReopened(result);
  }}>
    <p className="text-sm text-slate-600">Lệnh <strong>{order.wo_code}</strong> đã hủy. Mở lại lệnh để tiếp tục chỉnh sửa, bổ sung checklist và thực hiện công việc. Lịch sử hủy và các nhiệm vụ đã hoàn thành vẫn được lưu.</p>
    {order.cancel_reason && <p className="wo-readonly-notice">Lý do hủy trước đó: {order.cancel_reason}</p>}
    <div><label htmlFor="reopen-status">Trạng thái sau khi mở lại</label><select id="reopen-status" name="status" value={form.status} onChange={change}><option value="OPEN">Mới mở</option><option value="ASSIGNED">Đã giao</option></select></div>
    {form.status==='ASSIGNED' && <div><label htmlFor="reopen-assignee">Kỹ thuật viên phụ trách</label><select id="reopen-assignee" name="assigned_to" required value={form.assigned_to} onChange={change}><option value="">Chọn kỹ thuật viên</option>{technicians.map(user=><option key={user.id} value={user.id}>{user.full_name}</option>)}</select></div>}
    <div><label htmlFor="reopen-reason">Lý do mở lại</label><textarea id="reopen-reason" name="reason" required minLength={3} maxLength={1000} rows={3} value={form.reason} onChange={change} placeholder="Ví dụ: Tiếp tục xử lý và bổ sung nhiệm vụ bảo trì"/></div>
    {submitted && mutationError && <p role="alert" className="text-sm text-red-600">{mutationError}</p>}
    <div className="risova-form-actions"><button type="button" onClick={onClose}>Quay lại</button><button type="submit" disabled={saving}>{action}</button></div>
  </form></Dialog>;
}
