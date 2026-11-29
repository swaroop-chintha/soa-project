import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { policyService } from '../../services/policyService';
import { PolicyRequest } from '../../types/policy';
import { getErrorMessage } from '../../services/api';
import {
  ShieldPlus,
  ArrowLeft,
  AlertCircle
} from 'lucide-react';

export const AdminCreatePolicyPage: React.FC = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<PolicyRequest>({
    policyNumber: `POL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    customerName: '',
    policyType: 'HEALTH',
    coverageAmount: 50000,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'ACTIVE'
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await policyService.createPolicy(formData);
      navigate('/admin/policies');
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#EAE6F2]">
        <div>
          <Link
            to="/admin/policies"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B4886] hover:text-[#4E3C75] mb-2"
          >
            <ArrowLeft size={14} />
            <span>Back to Policy Portfolio</span>
          </Link>
          <h1 className="text-2xl font-bold text-[#30264A]">Issue Insurance Policy</h1>
          <p className="text-xs text-[#777181] mt-0.5">
            Administered underwriting contract creation and registration.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Form Card */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-[#EAE6F2] shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-[#30264A] uppercase tracking-wider mb-1.5">
                Policy Number
              </label>
              <input
                type="text"
                required
                value={formData.policyNumber}
                onChange={(e) => setFormData({ ...formData, policyNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D4C7F5] bg-[#F7F6FA] text-[#30264A] font-semibold focus:outline-none focus:border-[#5B4886]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#30264A] uppercase tracking-wider mb-1.5">
                Policy Type
              </label>
              <select
                value={formData.policyType}
                onChange={(e) => setFormData({ ...formData, policyType: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D4C7F5] bg-white text-[#211D2B] focus:outline-none focus:border-[#5B4886]"
              >
                <option value="HEALTH">HEALTH</option>
                <option value="COMPREHENSIVE">COMPREHENSIVE</option>
                <option value="PROPERTY">PROPERTY</option>
                <option value="TRAVEL">TRAVEL</option>
                <option value="LIFE">LIFE</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#30264A] uppercase tracking-wider mb-1.5">
              Customer / Policyholder Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Clark Kent or user"
              value={formData.customerName}
              onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D4C7F5] bg-white text-[#211D2B] focus:outline-none focus:border-[#5B4886]"
            />
            <p className="text-[11px] text-[#777181] mt-1">
              Matches customer username or full name for role-based account mapping.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#30264A] uppercase tracking-wider mb-1.5">
              Maximum Coverage Amount ($)
            </label>
            <input
              type="number"
              min="1000"
              step="1000"
              required
              value={formData.coverageAmount}
              onChange={(e) => setFormData({ ...formData, coverageAmount: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D4C7F5] bg-white text-[#211D2B] focus:outline-none focus:border-[#5B4886]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-[#30264A] uppercase tracking-wider mb-1.5">
                Effective Start Date
              </label>
              <input
                type="date"
                required
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D4C7F5] bg-white text-[#211D2B] focus:outline-none focus:border-[#5B4886]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#30264A] uppercase tracking-wider mb-1.5">
                Expiry End Date
              </label>
              <input
                type="date"
                required
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D4C7F5] bg-white text-[#211D2B] focus:outline-none focus:border-[#5B4886]"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#EAE6F2]">
            <Link
              to="/admin/policies"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#777181] hover:bg-[#F7F6FA]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B4886] hover:bg-[#4E3C75] text-white text-xs font-semibold shadow transition-all cursor-pointer"
            >
              <ShieldPlus size={16} />
              <span>{submitting ? 'Registering Policy...' : 'Issue & Activate Policy'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminCreatePolicyPage;
