import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dbaService } from '../../services/dbaService';
import { CreateAdminRequest } from '../../types/dba';
import { getErrorMessage } from '../../services/api';
import {
  UserPlus,
  Shield,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  User,
  Phone,
  AlertCircle
} from 'lucide-react';

export const DbaCreateAdminPage: React.FC = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<CreateAdminRequest>({
    fullName: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    phoneNumber: '',
    role: 'ROLE_ADMIN'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Frontend validation
    if (!formData.fullName.trim() || !formData.email.trim() || !formData.username.trim() || !formData.password) {
      setError('Please fill out all required fields.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters in length.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    try {
      setLoading(true);
      const res = await dbaService.createAdmin(formData);
      setSuccess(`Administrator account '${res.username}' successfully provisioned with ROLE_ADMIN authority.`);
      setTimeout(() => {
        navigate('/dba/admins');
      }, 1500);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Navigation & Header */}
      <div>
        <Link
          to="/dba/admins"
          className="text-xs font-semibold text-[#5B4886] hover:text-[#30264A] flex items-center gap-1.5 mb-3 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Administrators Directory</span>
        </Link>
        <h1 className="text-2xl font-bold text-[#211D2B]">Create Administrator Account</h1>
        <p className="text-xs text-[#6B6280] mt-1">
          Authorized Database Administrator provision of insurance management personnel with ROLE_ADMIN authority.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E5E1F0] shadow-sm p-8 space-y-6">
        {/* Role Enforcement Notice */}
        <div className="p-4 bg-[#F0EDFF] rounded-xl border border-[#D5CCF5] flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#5B4886] shrink-0 mt-0.5" />
          <div className="text-xs text-[#30264A]">
            <span className="font-bold">Privilege Boundary: </span>
            This account will be provisioned strictly with <strong className="font-mono text-[#5B4886]">ROLE_ADMIN</strong>.
            Ordinary administrators can adjudicate claims and configure policies, but cannot create accounts or access the DBA Console.
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-[#30264A] uppercase tracking-wider mb-2">
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="e.g. Sarah Connor"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-[#30264A] uppercase tracking-wider mb-2">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="sarah.connor@aegis.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
              />
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-semibold text-[#30264A] uppercase tracking-wider mb-2">
              Username *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="sarah_admin"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] font-mono focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
              />
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-xs font-semibold text-[#30264A] uppercase tracking-wider mb-2">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-[#30264A] uppercase tracking-wider mb-2">
              Initial Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
              />
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-semibold text-[#30264A] uppercase tracking-wider mb-2">
              Confirm Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-[#ECE8F5] flex items-center justify-end gap-3">
          <Link
            to="/dba/admins"
            className="px-5 py-2.5 border border-[#D5CCF5] text-[#6B6280] hover:bg-[#F0EDFF] rounded-xl text-xs font-medium transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-[#5B4886] hover:bg-[#4A3A70] text-white rounded-xl text-xs font-medium transition-all shadow-sm hover:shadow disabled:opacity-50 flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Creating...' : 'Provision Administrator'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
