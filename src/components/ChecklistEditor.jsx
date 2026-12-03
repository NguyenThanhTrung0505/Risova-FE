import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { readEquipmentImage } from '../utils/equipmentImage';
import { newChecklist } from '../services/workOrders';
import '../styles/work-orders-editor.css';

export function ChecklistTaskFields({value, onChange, disabled = false, onBusyChange = () => {}}) {
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(''); setUploading(true); onBusyChange(true);
    try { onChange({...value, image_url: await readEquipmentImage(file)}); }
    catch (issue) {setError(issue.message);} finally {setUploading(false); onBusyChange(false);}
  }
  return <div className="wo-checklist-fields">
    <label>Tên nhiệm vụ *<input aria-label="Tên nhiệm vụ" required maxLength={255} value={value.task_description || ''} readOnly={disabled || value.is_completed} onChange={event => onChange({...value,task_description:event.target.value})} /></label>
    <label>Hướng dẫn<textarea aria-label="Hướng dẫn nhiệm vụ" rows={3} maxLength={10000} value={value.instructions || ''} readOnly={disabled || value.is_completed} onChange={event => onChange({...value,instructions:event.target.value})} /></label>
    <label>Ghi chú<textarea aria-label="Ghi chú nhiệm vụ" rows={2} maxLength={10000} value={value.note || ''} readOnly={disabled} onChange={event => onChange({...value,note:event.target.value})} /></label>
    <label>Ảnh nghiệm thu<input aria-label="Ảnh nghiệm thu" type="url" maxLength={255} placeholder="https://..." value={value.image_url || value.evidence_image_url || ''} readOnly={disabled} onChange={event => onChange({...value,image_url:event.target.value,evidence_image_url:null})} /></label>
    {!disabled && <label>Tải ảnh lên<input aria-label="Tải ảnh nghiệm thu" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading} onChange={upload} /></label>}
    {(value.image_url || value.evidence_image_url) && <img className="wo-checklist-preview" src={value.image_url || value.evidence_image_url} alt="Ảnh nghiệm thu nhiệm vụ" />}
    {value.is_completed && <p className="text-xs text-slate-500">Nhiệm vụ đã hoàn thành. Tên và hướng dẫn được giữ để bảo toàn lịch sử.</p>}
    {uploading && <p role="status">Đang tải ảnh…</p>}{error && <p role="alert" className="text-red-600">{error}</p>}
  </div>;
}

export default function ChecklistEditor({value = [], onChange, disabled = false, initialStep = 0, onBusyChange}) {
  const [selected, setSelected] = useState(initialStep);
  const index = Math.min(selected, Math.max(0,value.length - 1));
  const current = value[index];
  const move = offset => {
    const next=[...value]; [next[index], next[index+offset]]=[next[index+offset],next[index]];
    onChange(next); setSelected(index+offset);
  };
  return <section className="wo-checklist-editor">
    <div className="wo-checklist-editor-heading"><strong>Danh sách nhiệm vụ ({value.length})</strong>{!disabled && <button type="button" className="wo-primary" disabled={value.length >= 100} onClick={() => {onChange([...value,newChecklist()]);setSelected(value.length);}}><Plus size={15} /> Thêm nhiệm vụ</button>}</div>
    <div className="wo-checklist-editor-grid">
      <ol aria-label="Danh sách nhiệm vụ checklist">{value.map((item,step) => <li key={item.id || step}><button type="button" aria-current={index===step?'step':undefined} onClick={() => setSelected(step)}>{step+1}. {item.task_description || 'Nhiệm vụ mới'}{item.is_completed && ' ✓'}</button></li>)}</ol>
      {current ? <div><div className="wo-checklist-position"><span>Vị trí hiển thị: {index+1}</span>{!disabled && <div><button type="button" aria-label="Đưa nhiệm vụ lên" disabled={index===0} onClick={() => move(-1)}><ArrowUp size={16}/></button><button type="button" aria-label="Đưa nhiệm vụ xuống" disabled={index===value.length-1} onClick={() => move(1)}><ArrowDown size={16}/></button><button type="button" aria-label="Xóa nhiệm vụ" disabled={Boolean(current.is_completed)} onClick={() => {onChange(value.filter((_,step)=>step!==index));setSelected(Math.max(0,index-1));}}><Trash2 size={16}/></button></div>}</div>
        <ChecklistTaskFields value={current} disabled={disabled} onBusyChange={onBusyChange} onChange={next => onChange(value.map((item,step)=>step===index?next:item))} />
      </div> : <p className="wo-checklist-empty">Chưa có nhiệm vụ. Chọn “Thêm nhiệm vụ” để tạo checklist cho lệnh việc.</p>}
    </div>
  </section>;
}
