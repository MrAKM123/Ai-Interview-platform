import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Radio, Mail, ArrowLeft, CheckCircle2, Copy } from 'lucide-react';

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
      setError('Please provide your email address.');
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
      setError(err.response?.data?.error || err.message || 'Request failed.');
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
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mb-1">
          <Radio className="w-5 h-5" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          Reset your password
        </h1>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Enter your registered email address and we will generate a secure reset link.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
          {submitted ? (
            <div className="space-y-4 text-center">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">Reset Link Ready</h3>
              <p className="text-xs text-slate-400">
                If an account exists for <span className="text-slate-200 font-mono">{email}</span>, the reset link has been created.
              </p>

              {resetUrl && (
                <div className="mt-4 p-3 bg-slate-950 border border-slate-800 rounded-xl text-left space-y-2">
                  <span className="text-[11px] font-mono text-slate-500 block">Development Instant Reset URL:</span>
                  <div className="text-[11px] font-mono text-emerald-400 break-all bg-slate-900 p-2 rounded border border-slate-800">
                    {resetUrl}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={copyResetLink}
                      className="text-xs text-slate-300 hover:text-white px-2.5 py-1 rounded bg-slate-800 border border-slate-700 flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copied ? 'Copied Link!' : 'Copy Link'}</span>
                    </button>
                    <Link
                      to={resetUrl.replace('http://localhost:5173', '')}
                      className="text-xs text-emerald-400 hover:text-emerald-300 underline font-medium"
                    >
                      Click to Open Reset Page
                    </Link>
                  </div>
                </div>
              )}

              <div className="pt-3">
                <Link
                  to="/login"
                  className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <Input
                label="Registered Email"
                type="email"
                placeholder="you@domain.com"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                isLoading={loading}
              >
                Generate Reset Link
              </Button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
