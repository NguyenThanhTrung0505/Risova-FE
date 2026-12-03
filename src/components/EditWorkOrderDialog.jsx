import { useState } from 'react';
import { useAuth, useData } from '../context/DataContext';
import { localDateTime } from '../services/workOrders';
import ChecklistEditor from './ChecklistEditor';
import Dialog from './Dialog';

const tabs = ['Thông tin công việc', 'Thông tin xử lý', 'Checklist'];
export default function EditWorkOrderDialog({order, onClose, initialTab = 0, initialStep = 0}) {
  const {data, ENUMS, updateWorkOrder, saving, mutationError} = useData();
  const {currentUser} = useAuth();
  const manager = ['ADMIN','MANAGER'].includes(currentUser?.role);
  const canDefineChecklist = manager && ['OPEN','ASSIGNED','IN_PROGRESS','ON_HOLD'].includes(order.status);
  const [tab,setTab] = useState(initialTab);
  const [form,setForm] = useState(() => ({...order, title:order.title || '', description:order.description || '', root_cause:order.root_cause || '', resolution_notes:order.resolution_notes || '', assigned_to:order.assigned_to || '', failure_code_id:order.failure_code_id || '', estimated_cost:order.estimated_cost ?? '', labor_hours:order.labor_hours ?? 0,
    scheduled_start:localDateTime(order.scheduled_start), scheduled_end:localDateTime(order.scheduled_end),
    checklists:(order.checklists || []).map(item=>({...item}))}));
  const [error,setError] = useState('');
  const [submitted,setSubmitted] = useState(false);
  const [uploading,setUploading] = useState(false);
  const change = (key,value) => {setForm(previous=>({...previous,[key]:value}));setError('');};
  const canChangeAsset = manager && order.status==='OPEN' && !order.schedule_id && !order.parts?.length;
  const canChangeType = manager && order.status==='OPEN' && !order.schedule_id && order.wo_type!=='EMERGENCY';
  const people = data.users.filter(user=>user.role==='TECHNICIAN' && user.is_active!==false);
  function field(key,label,type='text',{disabled=false,options}={}) {
    return <label className="wo-edit-field" key={key}>{label}{options ? <select aria-label={label} disabled={disabled} value={form[key] ?? ''} onChange={event=>change(key,event.target.value)}><option value="">Chọn...</option>{options.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select>
      : <input aria-label={label} type={type} readOnly={disabled} required={key==='title'} minLength={key==='title'?3:undefined} min={type==='number'?0:undefined} step={type==='number'?'any':undefined} value={form[key] ?? ''} onChange={event=>change(key,event.target.value)}/>}</label>;
  }
  async function submit(event) {
    event.preventDefault(); setError(''); setSubmitted(true);
    if(form.title.trim().length<3){setTab(0);setError('Tiêu đề cần ít nhất 3 ký tự.');return;}
    if(form.scheduled_start && form.scheduled_end && form.scheduled_end<form.scheduled_start){setTab(0);setError('Thời gian kết thúc phải sau thời gian bắt đầu.');return;}
    if(form.checklists.some(item=>!item.task_description?.trim())){setTab(2);setError('Nhập tên cho tất cả nhiệm vụ trước khi lưu.');return;}
    if(await updateWorkOrder(order.id,form,order))onClose();
  }
  return <Dialog title="Chỉnh sửa lệnh làm việc" width={1000} onClose={onClose}>
    <div className="risova-tabs mb-5" role="tablist" aria-label="Chỉnh sửa lệnh việc">{tabs.map((label,index)=><button type="button" role="tab" key={label} aria-selected={tab===index} onClick={()=>setTab(index)}>{label}{index===2?` (${form.checklists.length})`:''}</button>)}</div>
    <form className="wo-edit-form space-y-4" onSubmit={submit}>
      {tab===0 && <div className="wo-edit-grid">
        <div className="wo-edit-wide">{field('title','Tiêu đề công việc','text',{disabled:!manager})}</div>
        {field('wo_type','Loại công việc','text',{disabled:!canChangeType,options:Object.entries(ENUMS.WO_TYPES).filter(([key])=>key!=='EMERGENCY'||order.wo_type==='EMERGENCY').map(([key,item])=>[key,item.label])})}
        {field('priority','Mức độ ưu tiên','text',{disabled:!manager,options:Object.entries(ENUMS.PRIORITIES).map(([key,item])=>[key,item.label])})}
        {field('asset_id','Thiết bị','text',{disabled:!canChangeAsset,options:data.assets.filter(asset=>!asset.is_archived||asset.id===order.asset_id).map(asset=>[asset.id,`${asset.asset_code} · ${asset.name}`])})}
        <label className="wo-edit-field">Trạng thái<input readOnly value={ENUMS.WO_STATUSES[order.status]?.label || order.status}/><small>Đổi trạng thái bằng nút “Cập nhật” ở trang chi tiết.</small></label>
        {field('scheduled_start','Thời gian bắt đầu dự kiến','datetime-local',{disabled:!manager})}
        {field('scheduled_end','Thời gian kết thúc dự kiến','datetime-local',{disabled:!manager})}
        {field('labor_hours','Giờ công','number')}{field('estimated_cost','Chi phí dự kiến','number',{disabled:!manager})}
        {field('assigned_to','Kỹ thuật viên phụ trách','text',{disabled:!manager,options:people.map(user=>[user.id,user.full_name])})}
        <label className="wo-edit-field">Người nghiệm thu<input readOnly value={data.users.find(user=>user.id===order.verified_by)?.full_name || 'Chưa nghiệm thu'}/></label>
      </div>}
      {tab===1 && <div className="wo-edit-grid">
        <label className="wo-edit-wide wo-edit-field">Mô tả công việc<textarea aria-label="Mô tả công việc" rows={3} value={form.description} onChange={event=>change('description',event.target.value)}/></label>
        {field('failure_code_id','Mã lỗi','text',{options:data.failure_codes.map(item=>[item.id,`${item.code} · ${item.name}`])})}
        <label className="wo-edit-field">Nhóm lỗi<input readOnly value={data.failure_codes.find(item=>item.id===Number(form.failure_code_id))?.category || 'Chưa xác định'}/></label>
        <label className="wo-edit-field">Thời gian máy dừng<input type="datetime-local" readOnly value={localDateTime(order.actual_start)}/></label>
        <label className="wo-edit-field">Thời gian hoạt động lại<input type="datetime-local" readOnly value={localDateTime(order.actual_end)}/></label>
        <div className="wo-edit-wide">{field('root_cause','Nguyên nhân gốc rễ')}</div><div className="wo-edit-wide">{field('resolution_notes','Phương án xử lý')}</div>
      </div>}
      {tab===2 && <ChecklistEditor value={form.checklists} disabled={!canDefineChecklist} initialStep={initialStep} onBusyChange={setUploading} onChange={value=>change('checklists',value)}/>}
      {(error || (submitted && mutationError)) && <p role="alert" className="text-red-600 text-sm">{error || mutationError}</p>}
      <div className="risova-form-actions"><button type="button" onClick={onClose}>Hủy</button><button type="submit" disabled={saving || uploading}>Lưu thay đổi</button></div>
    </form>
  </Dialog>;
}
