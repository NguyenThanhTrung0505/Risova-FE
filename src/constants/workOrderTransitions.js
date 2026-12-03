const transitions = {OPEN: ['ASSIGNED','CANCELLED'], ASSIGNED: ['ASSIGNED','IN_PROGRESS','CANCELLED'], IN_PROGRESS: ['ON_HOLD','COMPLETED','CANCELLED'], ON_HOLD: ['IN_PROGRESS','CANCELLED'], COMPLETED: ['CLOSED','IN_PROGRESS'], CLOSED: [], CANCELLED: ['OPEN','ASSIGNED']};
export function canReopenOrder(order, user) {return order.status==='CANCELLED' && ['ADMIN','MANAGER'].includes(user?.role);}
export function allowedStatuses(order, user) {
  const values = transitions[order.status] || [];
  if (['ADMIN','MANAGER'].includes(user?.role)) return values;
  return user?.role === 'TECHNICIAN' && order.assigned_to === user.id ? values.filter(status => ['IN_PROGRESS','ON_HOLD','COMPLETED'].includes(status)) : [];
}
