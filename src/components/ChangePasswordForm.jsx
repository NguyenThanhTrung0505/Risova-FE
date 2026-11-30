import { useState } from 'react';
import { useAuth } from '../context/DataContext';

export default function ChangePasswordForm({required = false}) {
  const {changePassword, logout} = useAuth();
  const [form, setForm] = useState({oldPassword: '', newPassword: '', confirm: ''});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return <form className="risova-personal-form p-6 bg-white rounded-lg" onSubmit={async event => {
    event.preventDefault(); setError(''); setMessage('');
    if (form.newPassword !== form.confirm) {setError('Mật khẩu xác nhận không khớp.'); return;}
    setBusy(true);
    try {await changePassword(form.oldPassword, form.newPassword); setMessage('Đã đổi mật khẩu.'); setForm({oldPassword: '',newPassword: '',confirm: ''});}
    catch (issue) {setError(issue.message);} finally {setBusy(false);}
  }}>
    <h2 className="text-lg font-semibold mb-4">{required ? 'Đổi mật khẩu để tiếp tục' : 'Đổi mật khẩu'}</h2>
    <div className="risova-personal-fields">{[['oldPassword','Mật khẩu hiện tại'],['newPassword','Mật khẩu mới'],['confirm','Xác nhận mật khẩu mới']].map(([key,label]) => <div key={key}><label htmlFor={'change-' + key}>{label}</label><input id={'change-' + key} type="password" autoComplete={key === 'oldPassword' ? 'current-password' : 'new-password'} minLength={key === 'oldPassword' ? 1 : 6} maxLength={72} required value={form[key]} onChange={event => setForm({...form,[key]:event.target.value})} /></div>)}</div>
    {error && <p role="alert" className="text-red-600 mt-3">{error}</p>}{message && <p role="status">{message}</p>}
    <footer className="mt-4"><button type="submit" disabled={busy}>Lưu mật khẩu</button>{required && <button type="button" onClick={logout}>Đăng xuất</button>}</footer>
  </form>;
}
