import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dbaService } from '../../services/dbaService';
import { AdminUser } from '../../types/dba';
import { getErrorMessage } from '../../services/api';
import {
  UserPlus,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  AlertTriangle,
  RefreshCw,
  Eye
} from 'lucide-react';

export const DbaAdminsPage: React.FC = () => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Confirmation Modal State
  const [actionModal, setActionModal] = useState<{
    type: 'DEACTIVATE' | 'ACTIVATE' | 'DELETE';
    admin: AdminUser;
  } | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dbaService.getAdmins({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: search.trim() ? search.trim() : undefined
      });
      setAdmins(res);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAdmins();
  };

  const handleConfirmAction = async () => {
    if (!actionModal) return;
    const { type, admin } = actionModal;
    setModalLoading(true);
    setError(null);

    try {
      if (type === 'DEACTIVATE') {
        await dbaService.updateAdminStatus(admin.id, 'DEACTIVATED');
      } else if (type === 'ACTIVATE') {
        await dbaService.updateAdminStatus(admin.id, 'ACTIVE');
      } else if (type === 'DELETE') {
        await dbaService.deleteAdmin(admin.id);
      }
      setActionModal(null);
      await fetchAdmins();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#211D2B]">Administrators Directory</h1>
          <p className="text-xs text-[#6B6280] mt-1">
            Manage provisioned insurance management administrators, status lifecycles, and access credentials.
          </p>
        </div>
        <Link
          to="/dba/admins/create"
          className="px-4 py-2.5 bg-[#5B4886] hover:bg-[#4A3A70] text-white rounded-xl text-xs font-medium transition-all shadow-sm hover:shadow flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create Administrator</span>
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* Toolbar / Search & Filter */}
      <div className="bg-white p-4 rounded-2xl border border-[#E5E1F0] shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, username, email..."
            className="w-full pl-10 pr-4 py-2 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
          />
        </form>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
          {['ALL', 'ACTIVE', 'DEACTIVATED'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === status
                  ? 'bg-[#5B4886] text-white'
                  : 'bg-[#FAF9FC] text-[#6B6280] hover:bg-[#F0EDFF] hover:text-[#5B4886] border border-[#E5E1F0]'
              }`}
            >
              {status}
            </button>
          ))}
          <button
            onClick={fetchAdmins}
            className="p-2 border border-[#E5E1F0] text-[#6B6280] hover:text-[#5B4886] hover:bg-[#F0EDFF] rounded-lg transition-colors ml-2"
            title="Refresh directory"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Admins Table */}
      <div className="bg-white rounded-2xl border border-[#E5E1F0] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9FC] text-[#8C849E] uppercase font-bold text-[10px] tracking-wider border-b border-[#E5E1F0]">
              <tr>
                <th className="px-6 py-3.5">Administrator</th>
                <th className="px-6 py-3.5">Role</th>
                <th className="px-6 py-3.5">Created Date</th>
                <th className="px-6 py-3.5">Last Login</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Audit Actions</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F5]">
              {admins.length > 0 ? (
                admins.map((admin) => {
                  const isDbaIdentity = admin.role === 'ROLE_DBA_ADMIN';
                  return (
                    <tr key={admin.id} className="hover:bg-[#FAF9FC] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                            isDbaIdentity ? 'bg-[#30264A] text-[#8B7CE8]' : 'bg-[#F0EDFF] text-[#5B4886]'
                          }`}>
                            {admin.fullName ? admin.fullName.charAt(0).toUpperCase() : 'A'}
                          </div>
                          <div>
                            <div className="font-semibold text-[#211D2B]">{admin.fullName || admin.username}</div>
                            <div className="text-[11px] text-[#6B6280] font-mono">{admin.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold ${
                          isDbaIdentity
                            ? 'bg-[#1E192D] text-[#8B7CE8] border border-[#5B4886]'
                            : 'bg-[#F0EDFF] text-[#5B4886]'
                        }`}>
                          {admin.role}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-[#6B6280] whitespace-nowrap">
                        {admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : '-'}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {admin.lastLoginAt ? (
                          <div className="text-[#211D2B] font-medium">
                            {new Date(admin.lastLoginAt).toLocaleDateString()}
                          </div>
                        ) : (
                          <span className="text-[#A9A2BA] italic">Never</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          admin.accountStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {admin.accountStatus}
                        </span>
                      </td>

                      <td className="px-6 py-4 font-semibold text-[#30264A]">
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-mono text-[11px]">
                          {admin.totalActions} actions
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/dba/admins/${admin.id}`}
                            className="p-1.5 text-[#5B4886] hover:bg-[#F0EDFF] rounded-lg transition-colors"
                            title="View Activity & Performance"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>

                          {!isDbaIdentity && (
                            <>
                              {admin.accountStatus === 'ACTIVE' ? (
                                <button
                                  onClick={() => setActionModal({ type: 'DEACTIVATE', admin })}
                                  className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Deactivate Administrator"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => setActionModal({ type: 'ACTIVATE', admin })}
                                  className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                  title="Reactivate Administrator"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                              )}

                              <button
                                onClick={() => setActionModal({ type: 'DELETE', admin })}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Safely Deactivate & Retain History"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#8C849E]">
                    No administrators match your search filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Safeguard Action Confirmation Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-[#E5E1F0] overflow-hidden">
            <div className="p-6">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#211D2B]">
                {actionModal.type === 'DELETE'
                  ? 'Safely Deactivate Administrator'
                  : actionModal.type === 'DEACTIVATE'
                  ? 'Deactivate Administrator'
                  : 'Reactivate Administrator'}
              </h3>
              <p className="text-xs text-[#6B6280] mt-1.5 leading-relaxed">
                You are about to modify access for administrator{' '}
                <strong className="text-[#211D2B]">{actionModal.admin.fullName}</strong> ({actionModal.admin.email}).
              </p>

              <div className="mt-4 p-3 bg-[#FAF9FC] rounded-xl border border-[#ECE8F5] text-xs space-y-1.5">
                <div className="flex justify-between text-[#6B6280]">
                  <span>Total Associated Actions:</span>
                  <span className="font-semibold text-[#211D2B]">{actionModal.admin.totalActions}</span>
                </div>
                <div className="flex justify-between text-[#6B6280]">
                  <span>Audit Trail Status:</span>
                  <span className="font-semibold text-emerald-600">Retained Permanently</span>
                </div>
              </div>

              {actionModal.type === 'DEACTIVATE' || actionModal.type === 'DELETE' ? (
                <p className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200 mt-4">
                  <strong>Notice:</strong> The administrator will immediately be blocked from logging in.
                  All historical claim sanctioning and policy records remain attributed in the audit trail.
                </p>
              ) : null}

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  disabled={modalLoading}
                  className="px-4 py-2 border border-[#D5CCF5] text-[#6B6280] hover:bg-[#F0EDFF] rounded-xl text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  disabled={modalLoading}
                  className={`px-5 py-2 text-white rounded-xl text-xs font-medium shadow-sm ${
                    actionModal.type === 'ACTIVATE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {modalLoading ? 'Processing...' : 'Confirm Action'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
