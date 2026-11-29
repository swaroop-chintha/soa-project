import React, { useState, useEffect } from 'react';
import { dbaService } from '../../services/dbaService';
import { AuditLog } from '../../types/dba';
import { getErrorMessage } from '../../services/api';
import {
  Search,
  RefreshCw,
  Download
} from 'lucide-react';

export const DbaAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actorFilter, setActorFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dbaService.getAuditLogs({
        actor: actorFilter.trim() || undefined,
        actionType: actionFilter.trim() || undefined,
        limit: 100
      });
      setLogs(res);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actorFilter, actionFilter]);

  const filteredLogs = logs.filter((l) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      (l.actorUsername && l.actorUsername.toLowerCase().includes(s)) ||
      (l.actionType && l.actionType.toLowerCase().includes(s)) ||
      (l.targetId && l.targetId.toLowerCase().includes(s)) ||
      (l.metadata && l.metadata.toLowerCase().includes(s))
    );
  });

  const exportToJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `aegis-audit-logs-${new Date().toISOString()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#211D2B]">Administrative Audit Trail</h1>
          <p className="text-xs text-[#6B6280] mt-1">
            Immutable, append-only security logs recording all sensitive administrator actions, access events, and decisions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchLogs}
            className="p-2.5 bg-white border border-[#E5E1F0] hover:bg-[#F0EDFF] text-[#5B4886] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={exportToJson}
            className="px-4 py-2.5 bg-[#5B4886] hover:bg-[#4A3A70] text-white rounded-xl text-xs font-medium transition-all shadow-sm flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export Audit Trail (JSON)</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E5E1F0] shadow-sm flex flex-col md:flex-row items-center gap-4">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by actor, action type, target ID, metadata..."
            className="w-full pl-10 pr-4 py-2 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886]"
          />
        </div>

        {/* Action Type Filter */}
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3 py-2 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl text-xs text-[#211D2B] focus:outline-none focus:ring-2 focus:ring-[#5B4886] w-full md:w-56"
        >
          <option value="">All Action Types</option>
          <option value="ADMIN_CREATED">ADMIN_CREATED</option>
          <option value="ADMIN_STATUS_CHANGED">ADMIN_STATUS_CHANGED</option>
          <option value="ADMIN_DELETED">ADMIN_DELETED</option>
          <option value="DBA_LOGIN_SUCCESS">DBA_LOGIN_SUCCESS</option>
          <option value="DBA_MFA_CHALLENGE_ISSUED">DBA_MFA_CHALLENGE_ISSUED</option>
          <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
          <option value="LOGIN_FAILED">LOGIN_FAILED</option>
          <option value="CLAIM_APPROVED">CLAIM_APPROVED</option>
          <option value="CLAIM_REJECTED">CLAIM_REJECTED</option>
          <option value="POLICY_CREATED">POLICY_CREATED</option>
        </select>

        {/* Clear Filters */}
        {(actorFilter || actionFilter || search) && (
          <button
            onClick={() => {
              setActorFilter('');
              setActionFilter('');
              setSearch('');
            }}
            className="text-xs text-[#5B4886] hover:underline whitespace-nowrap font-medium"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-2xl border border-[#E5E1F0] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9FC] text-[#8C849E] uppercase font-bold text-[10px] tracking-wider border-b border-[#E5E1F0]">
              <tr>
                <th className="px-6 py-3.5">Log ID</th>
                <th className="px-6 py-3.5">Actor</th>
                <th className="px-6 py-3.5">Action Type</th>
                <th className="px-6 py-3.5">Target</th>
                <th className="px-6 py-3.5">Outcome</th>
                <th className="px-6 py-3.5">Timestamp</th>
                <th className="px-6 py-3.5">Audit Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F5]">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9FC] transition-colors">
                    <td className="px-6 py-3.5 text-[#8C849E] font-mono text-[11px]">
                      #{log.id}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-[#211D2B]">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#F0EDFF] text-[#5B4886] flex items-center justify-center font-bold text-[10px]">
                          {log.actorUsername ? log.actorUsername.charAt(0).toUpperCase() : 'U'}
                        </span>
                        <div>
                          <div>{log.actorUsername}</div>
                          <div className="text-[10px] text-[#8C849E] font-mono font-normal">{log.actorRole}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-[#F0EDFF] text-[#5B4886]">
                        {log.actionType}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#6B6280]">
                      {log.targetType ? (
                        <span>
                          <strong className="text-[#30264A]">{log.targetType}</strong>: {log.targetId || '-'}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.outcome === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {log.outcome}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#8C849E] whitespace-nowrap">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-3.5 text-[#6B6280] max-w-sm truncate" title={log.metadata || ''}>
                      {log.metadata || '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#8C849E]">
                    No audit records match the current criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
