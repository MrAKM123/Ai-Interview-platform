import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import BrandMark from '../../components/common/BrandMark';
import Footer from '../../components/common/Footer';
import { Mail, ArrowLeft, CheckCircle2, Copy, AlertCircle } from 'lucide-react';

export const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resetUrl, setResetUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await authService.forgotPassword(email);
      setSubmitted(true);
      if (data.resetUrl) {
        setResetUrl(data.resetUrl);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not process request.');
    } finally {
      setLoading(false);
    }
  };

  const copyResetLink = () => {
    if (resetUrl) {
      navigator.clipboard.writeText(resetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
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
            Reset your password
          </h1>
          <p className="text-sm text-zinc-600">
            Enter the email you used to register and we will generate a reset link.
          </p>
        </div>

        <div className="bg-white border border-[#E5E2DA] rounded-2xl p-6 sm:p-8 shadow-sm">
          {submitted ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <h2 className="text-base font-semibold">Reset link generated</h2>
              </div>
              <p className="text-sm text-zinc-600">
                If an account exists for <span className="font-mono text-zinc-900">{email}</span>, you can use the reset link below.
              </p>

              {resetUrl && (
                <div className="p-3.5 bg-[#F7F6F2] border border-[#E5E2DA] rounded-xl space-y-2.5">
                  <span className="text-[11px] font-medium text-zinc-500 block">
                    Local reset URL
                  </span>
                  <div className="text-xs font-mono text-zinc-800 break-all bg-white p-2.5 rounded-lg border border-[#E5E2DA]">
                    {resetUrl}
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={copyResetLink}
                      className="text-xs font-medium text-zinc-700 hover:text-zinc-900 px-3 py-1.5 rounded-lg bg-white border border-zinc-300 inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copied ? 'Copied' : 'Copy link'}</span>
                    </button>
                    <Link
                      to={resetUrl.replace(/^https?:\/\/[^/]+/, '')}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800 underline underline-offset-4"
                    >
                      Open reset page
                    </Link>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <Link
                  to="/login"
                  className="text-sm text-zinc-600 hover:text-zinc-900 inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to sign in
                </Link>
              </div>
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
                label="Registered email"
                type="email"
                name="email"
                autoComplete="username"
                spellCheck="false"
                enterKeyHint="done"
                placeholder="you@example.com"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                isLoading={loading}
              >
                Send reset link
              </Button>

              <div className="pt-2 text-center">
                <Link
                  to="/login"
                  className="text-sm text-zinc-600 hover:text-zinc-900 inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to sign in
                </Link>
              </div>
            </form>
          )}
        </div>

        <Footer compact />
      </div>
    </div>
  );
};

export default ForgotPassword;
