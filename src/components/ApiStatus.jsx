import { useData } from '../context/DataContext';

export default function ApiStatus() {
  const {loading, saving, dataError, refreshData} = useData();
  if (!loading && !saving && !dataError) return null;
  return <div role={dataError ? 'alert' : 'status'} className="px-5 py-3 text-sm bg-blue-50 text-slate-700 border-b border-slate-200">
    {dataError || (saving ? 'Đang lưu thay đổi…' : 'Đang tải dữ liệu từ máy chủ…')}
    {dataError && <button className="ml-4 underline" onClick={() => refreshData().catch(() => {})}>Thử tải lại</button>}
  </div>;
}
