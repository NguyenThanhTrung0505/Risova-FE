import test from 'node:test';
import assert from 'node:assert/strict';
import {checklistPayload, localDateTime, workOrderContentPayload} from '../src/services/workOrders.js';
import {allowedStatuses,canReopenOrder} from '../src/constants/workOrderTransitions.js';
const original = {id:1,title:'Lệnh thử',priority:'MEDIUM',asset_id:2,wo_type:'REPAIR',assigned_to:3,updated_at:'2026-12-02T07:00:00.000Z',scheduled_start:'2026-12-02T07:03:39.000Z',checklists:[{id:5,step_number:1,task_description:'Kiểm tra máy',instructions:'Cắt nguồn',is_completed:true,completed_by:3,completed_at:'2026-12-02T07:00:00Z'}]};
test('checklist editing sends definitions without overwriting completion history',()=>{
  const value=checklistPayload(original.checklists)[0];
  assert.equal(value.id,5); assert.equal(value.instructions,'Cắt nguồn');
  assert.equal(value.isCompleted,undefined); assert.equal(value.completedBy,undefined); assert.equal(value.completedAt,undefined);
});
test('new steps have ordered positions and no database ID',()=>{
  const items=checklistPayload([{task_description:' Bước 1 '},{task_description:'Bước 2'}]);
  assert.deepEqual(items.map(item=>item.stepNumber),[1,2]);assert.equal(items[0].taskDescription,'Bước 1');assert.equal(items[0].id,undefined);
});
test('editing content does not request a status transition or rewrite untouched timestamps',()=>{
  const value=workOrderContentPayload({...original,title:'Nội dung mới',status:'COMPLETED',scheduled_start:localDateTime(original.scheduled_start)},original,true);
  assert.deepEqual(value,{title:'Nội dung mới',expectedUpdatedAt:original.updated_at});
});
test('changing checklist order preserves IDs and sends the current version',()=>{
  const second={id:9,task_description:'Bước mới'};
  const order={...original,checklists:[...original.checklists,second]};
  const value=workOrderContentPayload({...order,checklists:[second,...original.checklists]},order,true);
  assert.deepEqual(value.checklists.map(item=>item.id),[9,5]);assert.equal(value.expectedUpdatedAt,original.updated_at);
});
test('technician edits omit manager fields while retaining execution notes',()=>{
  const value=workOrderContentPayload({...original,title:'Không được đổi',priority:'HIGH',root_cause:'Vòng bi mòn'},original,false);
  assert.deepEqual(value,{rootCause:'Vòng bi mòn',expectedUpdatedAt:original.updated_at});
});
test('admin and manager can reopen a cancelled order to OPEN or ASSIGNED',()=>{
  for(const role of ['ADMIN','MANAGER']){
    assert.equal(canReopenOrder({status:'CANCELLED'},{role}),true);
    assert.deepEqual(allowedStatuses({status:'CANCELLED'},{role}),['OPEN','ASSIGNED']);
  }
});
test('technicians cannot reopen cancelled work even when assigned',()=>{
  const order={status:'CANCELLED',assigned_to:7};const user={id:7,role:'TECHNICIAN'};
  assert.equal(canReopenOrder(order,user),false);assert.deepEqual(allowedStatuses(order,user),[]);
});
test('reopening does not unlock a closed and verified work order',()=>{
  const order={status:'CLOSED'};const user={role:'ADMIN'};
  assert.equal(canReopenOrder(order,user),false);assert.deepEqual(allowedStatuses(order,user),[]);
});
