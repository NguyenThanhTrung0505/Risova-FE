import { useState } from 'react';
import { useData } from '../context/DataContext';
import { newChecklist } from '../services/workOrders';
import { ChecklistTaskFields } from './ChecklistEditor';
import Dialog from './Dialog';

export default function AddChecklistDialog({order, onClose}) {
  const {addWorkOrderChecklist, saving, mutationError} = useData();
  const [value,setValue] = useState(newChecklist);
  const [uploading,setUploading] = useState(false);
  const [submitted,setSubmitted] = useState(false);
  return <Dialog title="Thêm nhiệm vụ checklist" onClose={onClose} width={640}><form className="space-y-4" onSubmit={async event => {event.preventDefault();setSubmitted(true);if(await addWorkOrderChecklist(order.id,value))onClose();}}>
    <ChecklistTaskFields value={value} onChange={setValue} onBusyChange={setUploading}/>
    {submitted && mutationError && <p role="alert" className="text-red-600">{mutationError}</p>}
    <div className="risova-form-actions"><button type="button" onClick={onClose}>Hủy</button><button type="submit" disabled={saving || uploading}>Thêm nhiệm vụ</button></div>
  </form></Dialog>;
}
