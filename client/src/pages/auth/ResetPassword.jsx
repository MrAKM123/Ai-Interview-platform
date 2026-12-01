import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import BrandMark from '../../components/common/BrandMark';
import Footer from '../../components/common/Footer';
import { Lock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

export const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { checkAuth } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await authService.resetPassword(token, password);
      await checkAuth();
      setSuccess(true);
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1200);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-zinc-900 flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="flex items-center gap-2.5">
          <BrandMark className="w-7 h-7" />
          <span className="font-semibold text-base text-zinc-900">HireYou</span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Choose a new password
          </h1>
          <p className="text-sm text-zinc-600">
            Enter a new password for your account below.
          </p>
        </div>

        <div className="bg-white border border-[#E5E2DA] rounded-2xl p-6 sm:p-8 shadow-sm">
          {success ? (
            <div className="text-center space-y-3 py-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
              <h2 className="text-base font-semibold text-zinc-900">Password updated</h2>
              <p className="text-sm text-zinc-600">
                Taking you back to your workspace...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <Input
                label="New password"
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={6}
                enterKeyHint="next"
                placeholder="At least 6 characters"
                icon={Lock}
                showPasswordToggle
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />

              <Input
                label="Confirm new password"
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                minLength={6}
                enterKeyHint="done"
                placeholder="Re-enter password"
                icon={Lock}
                showPasswordToggle
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                isLoading={loading}
              >
                Update password <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          )}
        </div>

        <Footer compact />
      </div>
    </div>
  );
};

export default ResetPassword;
