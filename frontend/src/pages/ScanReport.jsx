/**
 * ScanReport.jsx
 * Detailed scan report page with vulnerabilities, score, and recommendations
 * Route: /report/:scanId
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const ScanReport = () => {
  const { scanId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [copiedCommand, setCopiedCommand] = useState(null);

  const API_URL = 'http://localhost:5000/api';
  const authToken = localStorage.getItem('token');

  // Fetch report data
  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`${API_URL}/scans/${scanId}/report`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch report: ${response.statusText}`);
        }

        const data = await response.json();
        if (!data.data) {
          throw new Error('Invalid report data');
        }

        setReport(data.data);
      } catch (err) {
        console.error('Error fetching report:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (authToken && scanId) {
      fetchReport();
    } else if (!authToken) {
      navigate('/');
    }
  }, [scanId, authToken, navigate]);

  // Copy command to clipboard
  const copyCommand = (command) => {
    navigator.clipboard.writeText(command);
    setCopiedCommand(command);
    setTimeout(() => setCopiedCommand(null), 2000);
  };

  // Filter vulnerabilities
  const filteredVulnerabilities =
    severityFilter === 'all'
      ? report?.vulnerabilities || []
      : (report?.vulnerabilities || []).filter(
          (v) => v.severity === severityFilter
        );

  // Get severity color
  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'bg-red-100 text-red-800 border-red-300',
      high: 'bg-orange-100 text-orange-800 border-orange-300',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      low: 'bg-green-100 text-green-800 border-green-300',
      unknown: 'bg-gray-100 text-gray-800 border-gray-300',
    };
    return colors[severity?.toLowerCase()] || colors.unknown;
  };

  // Get severity badge
  const getSeverityBadge = (severity) => {
    const badges = {
      critical: '🔴 CRITICAL',
      high: '🟠 HIGH',
      medium: '🟡 MEDIUM',
      low: '🟢 LOW',
      unknown: '⚪ UNKNOWN',
    };
    return badges[severity?.toLowerCase()] || 'UNKNOWN';
  };

  // Get score color
  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading scan report...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
        >
          ← Back
        </button>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h2 className="text-red-800 font-bold text-lg mb-2">Error</h2>
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <p className="text-gray-600">No report data available</p>
      </div>
    );
  }

  const { scan, score, summary, vulnerabilities, recommendations, dockerfile } = report;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-6 shadow-sm">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 text-blue-600 hover:text-blue-800 flex items-center gap-2"
        >
          ← Back to Scans
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Scan Report</h1>
        <p className="text-gray-600 mt-1">{scan.imageName}</p>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Security Score Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Score Card */}
          <div className="bg-white rounded-lg shadow p-6 col-span-1">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Security Score
            </h2>
            <div className={`text-6xl font-bold ${getScoreColor(score)} text-center mb-4`}>
              {score}%
            </div>
            <div className="text-center text-gray-600 text-sm">
              {score >= 80 && '✓ Good security posture'}
              {score >= 60 && score < 80 && '⚠ Review recommended'}
              {score >= 40 && score < 60 && '⚠ Action required'}
              {score < 40 && '✗ Critical issues'}
            </div>
          </div>

          {/* Summary Cards */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Vulnerability Count</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-gray-700">Critical</span>
                <span className="text-red-600 font-bold text-lg">
                  {summary?.critical || 0}
                </span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-gray-700">High</span>
                <span className="text-orange-600 font-bold text-lg">
                  {summary?.high || 0}
                </span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-gray-700">Medium</span>
                <span className="text-yellow-600 font-bold text-lg">
                  {summary?.medium || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Low</span>
                <span className="text-green-600 font-bold text-lg">
                  {summary?.low || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Scan Info */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Scan Details</h3>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-gray-600">Scanned</p>
                <p className="text-gray-900 font-medium">
                  {new Date(scan.createdAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Completed</p>
                <p className="text-gray-900 font-medium">
                  {new Date(scan.completedAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Status</p>
                <span className="inline-block mt-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                  {scan.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Vulnerabilities Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Vulnerabilities ({filteredVulnerabilities.length})
            </h2>

            {/* Filter */}
            <div className="flex gap-2 flex-wrap">
              {['all', 'critical', 'high', 'medium', 'low'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setSeverityFilter(filter)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    severityFilter === filter
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Package
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Severity
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    CVE ID
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Fixed Version
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredVulnerabilities.length > 0 ? (
                  filteredVulnerabilities.map((vuln) => (
                    <tr key={vuln.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">
                            {vuln.packageName}
                          </p>
                          <p className="text-sm text-gray-600">
                            v{vuln.installedVersion}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold border ${getSeverityColor(
                            vuln.severity
                          )}`}
                        >
                          {getSeverityBadge(vuln.severity)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                          {vuln.cveId}
                        </code>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 max-w-xs">
                        {vuln.description}
                      </td>
                      <td className="px-6 py-4">
                        {vuln.fixedVersion ? (
                          <span className="text-green-700 font-medium">
                            v{vuln.fixedVersion}
                          </span>
                        ) : (
                          <span className="text-gray-500">N/A</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-600">
                      No vulnerabilities found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recommendations Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            Security Recommendations
          </h2>

          <div className="grid grid-cols-1 gap-4">
            {recommendations?.map((rec, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-lg border-l-4 ${
                  rec.priority === 'CRITICAL'
                    ? 'bg-red-50 border-l-red-500'
                    : rec.priority === 'HIGH'
                      ? 'bg-orange-50 border-l-orange-500'
                      : rec.priority === 'MEDIUM'
                        ? 'bg-yellow-50 border-l-yellow-500'
                        : 'bg-blue-50 border-l-blue-500'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {rec.title}
                    </h3>
                    <p className="text-sm text-gray-700 mb-2">{rec.description}</p>
                    <p className="text-sm text-gray-600 mb-3">{rec.action}</p>
                    {rec.command && (
                      <div className="bg-gray-900 text-gray-100 p-3 rounded font-mono text-sm mb-3 flex items-center justify-between">
                        <code>{rec.command}</code>
                        <button
                          onClick={() => copyCommand(rec.command)}
                          className={`ml-2 px-2 py-1 rounded text-xs font-medium transition-colors ${
                            copiedCommand === rec.command
                              ? 'bg-green-600 text-white'
                              : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                          }`}
                        >
                          {copiedCommand === rec.command ? '✓ Copied' : 'Copy'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dockerfile Section (if available) */}
        {dockerfile && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Dockerfile</h2>
            </div>
            <div className="bg-gray-900 text-gray-100 p-6 overflow-x-auto">
              <pre className="font-mono text-sm whitespace-pre-wrap">
                {dockerfile}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScanReport;
