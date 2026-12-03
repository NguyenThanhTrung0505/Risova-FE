import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Check, Pencil, Plus, Trash2, Upload, UserRound, Wrench } from 'lucide-react';
import { useAuth, useData } from '../context/DataContext';
import Dialog from './Dialog';
import EditWorkOrderDialog from './EditWorkOrderDialog';
import WorkOrderStatusDialog from './WorkOrderStatusDialog';
import AddChecklistDialog from './AddChecklistDialog';
import ReopenWorkOrderDialog from './ReopenWorkOrderDialog';
import { allowedStatuses, canReopenOrder } from '../constants/workOrderTransitions';

const date = value => value && !Number.isNaN(new Date(value).getTime())
  ? new Date(value).toLocaleString('vi-VN') : 'Chưa cập nhật';
const money = value => Number(value || 0).toLocaleString('vi-VN') + ' đ';

function Field({ label, children, wide = false }) {
  return <div className={wide ? 'wo-field wo-field-wide' : 'wo-field'}><dt>{label}</dt><dd>{children ?? '—'}</dd></div>;
}

export default function WorkOrderDetails({ order, onBack }) {
  const { data, ENUMS, hydrateWorkOrder, addToast, saving, toggleChecklist, issuePartForWorkOrder, consumePartForWorkOrder } = useData();
  const { currentUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [statusOpen,setStatusOpen] = useState(false);
  const [addingChecklist,setAddingChecklist] = useState(false);
  const [reopenRequest,setReopenRequest] = useState(null);
  const [loadedId,setLoadedId] = useState(null);
  const [taskId, setTaskId] = useState(null);
  const [draftStatus, setDraftStatus] = useState(null);
  const status = draftStatus ?? order.status;
  const [removeOpen, setRemoveOpen] = useState(false);
  const canManage = ['ADMIN','MANAGER'].includes(currentUser?.role) || (currentUser?.role === 'TECHNICIAN' && order.assigned_to === currentUser.id);
  const canIssue = ['ADMIN', 'MANAGER', 'INVENTORY_STAFF'].includes(currentUser?.role);
  const detailsReady = loadedId===order.id;
  const readonly = ['CLOSED','CANCELLED'].includes(order.status);
  const canReopen=canReopenOrder(order,currentUser);
  const canExecute = canManage && ['ASSIGNED','IN_PROGRESS'].includes(order.status) && detailsReady;
  const checklistManager = ['ADMIN','MANAGER'].includes(currentUser?.role);
  const canDefineChecklist = checklistManager && ['OPEN','ASSIGNED','IN_PROGRESS','ON_HOLD'].includes(order.status) && detailsReady;
  useEffect(() => {
    let active=true;
    hydrateWorkOrder(order.id).then(()=>{if(active)setLoadedId(order.id);}).catch(error => addToast(error.message, 'error'));
    // Load details once on entry; mutations hydrate the same record after saving.
    return ()=>{active=false;};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);
  const targets = allowedStatuses(order, currentUser);
  const asset = data.assets.find(item => item.id === order.asset_id);
  const location = data.locations.find(item => item.id === asset?.location_id);
  const failure = data.failure_codes.find(item => item.id === Number(order.failure_code_id));
  const task = order.checklists?.find(item => item.id === taskId);
  const person = id => data.users.find(item => item.id === id)?.full_name || 'Chưa phân công';
  const checklist = [...(order.checklists || [])].sort((a, b) => a.step_number - b.step_number);
  const completed = checklist.filter(item => item.is_completed).length;
  const statusMeta = ENUMS.WO_STATUSES[order.status] || {};
  const priorityMeta = ENUMS.PRIORITIES[order.priority] || {};
  const statusLabel = key => key === 'COMPLETED' ? 'Chờ nghiệm thu' : ENUMS.WO_STATUSES[key]?.label;
  const downtime = order.actual_start && order.actual_end
    ? Math.max(0, (new Date(order.actual_end) - new Date(order.actual_start)) / 3600000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' giờ' : 'Chưa cập nhật';

  return <div className="wo-detail">
    <button type="button" className="wo-back" onClick={onBack}><ArrowLeft size={15} />Danh sách lệnh việc</button>
    <header className="wo-detail-heading">
      <span className="wo-heading-icon"><Wrench size={28} /></span>
      <div><h1>{order.title}</h1><div className="wo-badges"><span className="risova-status-badge" style={{ color: statusMeta.color, background: statusMeta.bg }}>{statusLabel(order.status)}</span><span className="risova-status-badge" style={{ color: priorityMeta.color, background: priorityMeta.bg }}>{priorityMeta.label}</span></div></div>
      {canManage && <div className="wo-heading-actions"><button type="button" title={canReopen?'Mở lại lệnh để chỉnh sửa':readonly?'Lệnh đã nghiệm thu chỉ được xem':'Chỉnh sửa nội dung và checklist'} disabled={(readonly && !canReopen) || !detailsReady || saving} onClick={() => canReopen?setReopenRequest({intent:'edit'}):setEditing({tab:0,step:0})}><Pencil size={16} />Chỉnh sửa</button><button type="button" className="is-danger" title={order.status==='CANCELLED'?'Lệnh này đã được hủy':undefined} disabled={!targets.includes('CANCELLED') || saving} onClick={() => setRemoveOpen(true)}><Trash2 size={16} />{order.status==='CANCELLED'?'Đã hủy':'Hủy lệnh'}</button></div>}
    </header>
    {readonly && <div className="wo-readonly-notice" role="status">{canReopen?<><span>Lệnh đã hủy. Bạn có thể mở lại để chỉnh sửa và thêm checklist.</span><button type="button" className="wo-link" disabled={!detailsReady || saving} onClick={()=>setReopenRequest({})}>Mở lại lệnh</button></>:<span>Lệnh đã {order.status==='CANCELLED'?'hủy':'đóng/nghiệm thu'} được giữ để xem lịch sử.</span>}</div>}
    <div className="wo-progress">
      <nav className="risova-tabs" aria-label="Trạng thái lệnh việc">
        {Object.keys(ENUMS.WO_STATUSES).map(key => <button type="button" key={key} aria-pressed={status === key} aria-selected={status === key}
          disabled={!targets.includes(key) || saving} title={key===order.status?'Trạng thái hiện tại':!targets.includes(key)?'Không thể chuyển trực tiếp sang trạng thái này':undefined} onClick={() => {if(canReopen)setReopenRequest({status:key});else setDraftStatus(key);}}>{statusLabel(key)}</button>)}
      </nav>
      {canManage && !canReopen && targets.length>0 && <button type="button" className="wo-primary" disabled={status === order.status || !detailsReady || saving} onClick={() => setStatusOpen(true)}>Cập nhật</button>}
    </div>
    <div className="wo-detail-grid">
      <section className="wo-card wo-content"><h2>Nội dung công việc</h2>
        <div className="wo-asset-info">
          <img className="wo-asset-image" src={asset?.details?.image_url || (asset?.asset_code === 'CV-01' ? '/conveyor-cv01.jpg' : '/machine-cnc.jpg')} alt={asset?.name || order.asset_name} />
          <dl className="wo-fields">
            <Field label="Mã lệnh">{order.wo_code}</Field><Field label="Loại">{ENUMS.WO_TYPES[order.wo_type]?.label || order.wo_type}</Field>
            <Field label="Thiết bị"><Link to={'/equipment?asset=' + order.asset_id} className="wo-link">Xem chi tiết <ArrowUpRight size={14} /></Link><span>{asset?.name || order.asset_name} ({order.asset_code})</span></Field><Field label="Model">{asset?.details?.model}</Field>
            <Field label="Vị trí lắp đặt" wide>{location?.name || asset?.location_name}</Field>
            <Field label="Bắt đầu dự kiến">{date(order.scheduled_start)}</Field><Field label="Kết thúc dự kiến">{date(order.scheduled_end)}</Field>
            <Field label="Giờ lao động">{Number(order.labor_hours || 0).toLocaleString('vi-VN')} giờ</Field><Field label="Chi phí">{money(order.actual_cost ?? order.estimated_cost)}</Field>
          </dl>
        </div>
        <div className="wo-people">{[['Người báo hỏng', order.reported_by], ['Kỹ thuật viên phụ trách', order.assigned_to], ['Người nghiệm thu', order.verified_by]].map(([label, id]) => <div key={label}><span className="wo-person-icon"><UserRound size={20} /></span><dl><Field label={label}>{person(id)}</Field></dl></div>)}</div>
      </section>
      <section className="wo-card wo-checklist"><div className="wo-checklist-heading"><h2>Checklist</h2>{checklistManager && <button type="button" disabled={(!canDefineChecklist && !canReopen) || !detailsReady || saving} title={canReopen?'Mở lại lệnh để thêm nhiệm vụ':canDefineChecklist?'Thêm nhiệm vụ vào checklist':'Lệnh ở trạng thái chỉ xem checklist'} onClick={()=>canReopen?setReopenRequest({intent:'checklist'}):setAddingChecklist(true)}><Plus size={15}/> Thêm nhiệm vụ</button>}</div><p>{completed}/{checklist.length} mục hoàn thành</p><div className="wo-task-list">{checklist.map(item => <button key={item.id} type="button" className={item.is_completed ? 'is-completed' : ''} onClick={() => setTaskId(item.id)}>{item.step_number}. {item.task_description}</button>)}{!checklist.length && <p>{detailsReady?'Chưa có nhiệm vụ.':'Đang tải checklist…'}</p>}</div></section>
      <section className="wo-card"><h2>Phân tích và xử lý</h2><dl className="wo-analysis-fields">
        <Field label="Mô tả công việc" wide>{order.description || 'Chưa có mô tả'}</Field>
        <Field label="Mã lỗi">{order.failure_code || (failure ? failure.code + ' – ' + failure.name : 'Chưa xác định')}</Field><Field label="Nhóm lỗi">{order.failure_group || failure?.category}</Field><Field label="Thời gian máy dừng">{downtime}</Field>
        <Field label="Nguyên nhân gốc rễ" wide>{order.root_cause || 'Chưa xác định'}</Field><Field label="Phương án xử lý" wide>{order.resolution_notes || 'Chưa cập nhật'}</Field>
      </dl></section>
      <section className="wo-card"><h2>Nhật ký thời gian</h2><dl className="wo-timeline"><Field label="Tạo lệnh việc">{date(order.created_at)}</Field><Field label="Cập nhật lệnh việc">{date(order.updated_at)}</Field><Field label="Đóng lệnh việc">{date(order.closed_at)}</Field></dl></section>
      {!!order.parts?.length && <section className="wo-card wo-parts"><h2>Vật tư phụ tùng</h2><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Vật tư</th><th>Cần dùng</th><th>Đã xuất</th><th>Đã dùng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{order.parts.map(part => <tr key={part.id}><td><strong>{part.part_name}</strong><small>{part.part_code}</small></td><td>{part.quantity_needed}</td><td>{part.quantity_issued || 0}</td><td>{part.quantity_consumed || 0}</td><td>{ENUMS.WO_PART_STATUSES[part.status]?.label || part.status}</td><td>{part.status === 'RESERVED' && canIssue && <button className="wo-link" onClick={() => issuePartForWorkOrder(order.id, part.part_id, part.quantity_needed, currentUser)}>Xuất kho</button>}{part.status === 'ISSUED' && canExecute && <button className="wo-link" onClick={() => consumePartForWorkOrder(order.id, part.part_id, part.quantity_issued, currentUser)}>Xác nhận đã dùng</button>}</td></tr>)}</tbody></table></div></section>}
    </div>
    {task && <Dialog placement="workspace-left" width={360} title="Chi tiết nhiệm vụ" onClose={() => setTaskId(null)}>
      <h3 className="wo-task-title"><span className="wo-person-icon"><Check size={18} /></span>{task.task_description}</h3>
      <dl className="wo-timeline"><Field label="Hướng dẫn">{task.instructions || task.task_description}</Field><Field label="Ảnh nghiệm thu">{task.image_url ? <img className="wo-task-image" src={task.image_url} alt="Ảnh nghiệm thu nhiệm vụ" /> : <span className="wo-image-placeholder"><Upload size={52} strokeWidth={1.3} /><span>Chưa có ảnh nghiệm thu</span></span>}</Field><Field label="Ghi chú">{task.note || 'Chưa có ghi chú'}</Field><Field label="Hoàn thành bởi">{task.completed_by ? person(task.completed_by) : 'Chưa cập nhật'}</Field><Field label="Thời gian hoàn thành">{date(task.completed_at)}</Field></dl>
      {canDefineChecklist && <button type="button" className="wo-link mb-3" onClick={()=>{setTaskId(null);setEditing({tab:2,step:checklist.findIndex(item=>item.id===task.id)});}}>Chỉnh sửa nhiệm vụ</button>}
      <button type="button" className={'wo-completion ' + (task.is_completed ? 'is-completed' : '')} disabled={!canExecute || saving} onClick={() => toggleChecklist(order.id, task.id, task.note, currentUser)}>{task.is_completed ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}</button>
    </Dialog>}
    {editing && <EditWorkOrderDialog order={order} initialTab={editing.tab} initialStep={editing.step} onClose={() => setEditing(false)} />}
    {statusOpen && <WorkOrderStatusDialog order={order} initialStatus={draftStatus} onClose={() => {setStatusOpen(false);setDraftStatus(null);}} />}
    {removeOpen && <WorkOrderStatusDialog order={order} initialStatus="CANCELLED" title="Hủy lệnh làm việc" onClose={() => setRemoveOpen(false)} />}
    {addingChecklist && <AddChecklistDialog order={order} onClose={()=>setAddingChecklist(false)}/>}
    {reopenRequest && <ReopenWorkOrderDialog order={order} initialStatus={reopenRequest.status} intent={reopenRequest.intent} onClose={()=>setReopenRequest(null)} onReopened={()=>{const intent=reopenRequest.intent;setReopenRequest(null);setDraftStatus(null);if(intent==='edit')setEditing({tab:0,step:0});else if(intent==='checklist')setAddingChecklist(true);}}/>}
  </div>;
}
