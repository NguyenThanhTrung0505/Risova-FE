import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import RecoveryCard from '../../components/RecoveryCard';
import { authApi } from '../../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <RecoveryCard title="Đặt lại mật khẩu" backTo="/auth/login" subtitle="Nhập địa chỉ email của bạn và chúng tôi sẽ gửi mã khôi phục để bạn đặt lại mật khẩu">
    <form onSubmit={async event => { event.preventDefault(); setBusy(true); setError(''); try { await authApi.forgotPassword(email); navigate('/auth/verify-otp', { state: { email: email.trim().toLowerCase() } }); } catch (issue) { setError(issue.message); } finally { setBusy(false); } }}>
      <div className="risova-auth-field"><label htmlFor="recovery-email">Địa chỉ Email</label><input id="recovery-email" type="email" name="email" autoComplete="email" required placeholder="Nhập email của bạn" value={email} onChange={event => setEmail(event.target.value)} /></div>
      {error && <p role="alert" className="risova-auth-message">{error}</p>}
      <button className="risova-auth-submit" type="submit" disabled={busy}>Gửi mã khôi phục</button>
    </form>
  </RecoveryCard>;
}
