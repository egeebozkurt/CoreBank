import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { api } from '../api'
import type { AnalyticsSummaryResponse } from '../types'

const RISK_COLORS: Record<string, string> = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#ef4444',
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#94a3b8',
  AI_REVIEWED: '#3b82f6',
  APPROVED: '#10b981',
  REJECTED: '#ef4444',
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Beklemede',
  AI_REVIEWED: 'AI İncelendi',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
}

export function StaffDashboardPage() {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => api.get<AnalyticsSummaryResponse>('/staff/analytics/summary'),
  })

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-5 h-5 rounded-full bg-blue-400 animate-pulse mr-2" />
        <span className="text-white/70 text-sm">Veriler yükleniyor...</span>
      </div>
    )
  }

  const riskData = Object.entries(data.riskDistribution).map(([name, value]) => ({ name, value }))
  const statusData = Object.entries(data.loanStatusSummary).map(([key, value]) => ({
    name: STATUS_LABELS[key] || key,
    value,
    fill: STATUS_COLORS[key] || '#94a3b8',
  }))

  return (
    <div className="animate-slide-up">

      {/* KPI Cards */}
      <h2 className="text-lg font-bold text-white mb-4">Genel Bakış</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <KpiCard
          title="Toplam Müşteri"
          value={data.totalCustomers}
          sub={`${data.approvedKycCount} onaylı`}
          accent="blue"
        />
        <KpiCard
          title="Bekleyen KYC"
          value={data.pendingKycCount}
          sub="inceleme bekliyor"
          accent="amber"
          onClick={() => navigate('/staff/kyc')}
        />
        <KpiCard
          title="Kredi Başvuruları"
          value={data.totalLoanApplications}
          sub={`${data.loanStatusSummary['AI_REVIEWED'] || 0} inceleme bekliyor`}
          accent="indigo"
          onClick={() => navigate('/staff/loans')}
        />
        <KpiCard
          title="Onaylanan Kredi Hacmi"
          value={data.totalApprovedLoanVolume.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
          sub="TRY"
          accent="emerald"
          isCurrency
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">

        {/* Risk Distribution - Donut */}
        <div className="card overflow-hidden">
          <div className="bg-gray-50 border-b border-gray-100 px-5 py-3">
            <h3 className="text-sm font-bold text-gray-700">Risk Dağılımı</h3>
          </div>
          <div className="p-5">
            {riskData.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">Henüz risk verisi bulunmuyor.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={riskData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {riskData.map(entry => (
                      <Cell key={entry.name} fill={RISK_COLORS[entry.name] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [String(value)]}
                    contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    formatter={(value: string) => <span className="text-xs text-gray-600 font-medium">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Loan Status - Bar Chart */}
        <div className="card overflow-hidden">
          <div className="bg-gray-50 border-b border-gray-100 px-5 py-3">
            <h3 className="text-sm font-bold text-gray-700">Başvuru Durum Analizi</h3>
          </div>
          <div className="p-5">
            {statusData.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">Henüz başvuru verisi bulunmuyor.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={statusData} barCategoryGap="25%">
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value) => [`${value} Adet`]}
                    contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* High Risk Loans Table */}
      <div className="card overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-100 px-5 py-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-700">Yüksek Riskli Kredi Başvuruları</h3>
          <button
            onClick={() => navigate('/staff/loans')}
            className="text-xs text-blue-600 font-medium hover:text-blue-800 transition-colors"
          >
            Tümünü Gör
          </button>
        </div>
        {data.highRiskLoans.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl text-gray-300 mb-3">
              {'✓'}
            </div>
            <p className="text-gray-400 text-sm">Yüksek riskli bekleyen başvuru bulunmuyor.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Müşteri</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tutar</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Vade</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Risk Skoru</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.highRiskLoans.map(loan => (
                  <tr key={loan.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-gray-900">{loan.customerFirstName} {loan.customerLastName}</p>
                      {loan.aiRiskSummary && (
                        <p className="text-xs text-gray-400 mt-0.5 max-w-xs truncate">{loan.aiRiskSummary}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-gray-900">
                      {loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
                    </td>
                    <td className="px-5 py-3.5 text-center text-gray-600">{loan.termMonths} ay</td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-block bg-red-100 text-red-700 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                        {loan.aiRiskScore}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-xs">
                      {new Date(loan.createdAt).toLocaleDateString('tr-TR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function KpiCard({ title, value, sub, accent, isCurrency, onClick }: {
  title: string
  value: number | string
  sub: string
  accent: string
  isCurrency?: boolean
  onClick?: () => void
}) {
  const accentMap: Record<string, { bg: string; text: string; icon: string }> = {
    blue:    { bg: 'bg-blue-50',    text: 'text-blue-600',    icon: 'text-blue-400' },
    amber:   { bg: 'bg-amber-50',   text: 'text-amber-600',   icon: 'text-amber-400' },
    indigo:  { bg: 'bg-indigo-50',  text: 'text-indigo-600',  icon: 'text-indigo-400' },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', icon: 'text-emerald-400' },
  }
  const c = accentMap[accent] || accentMap.blue

  return (
    <div
      className={`card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div className="bg-gray-50 border-b border-gray-100 px-5 py-3">
        <h3 className="text-sm font-bold text-gray-700">{title}</h3>
      </div>
      <div className="p-5 flex items-center justify-between">
        <div>
          <p className={`${isCurrency ? 'text-xl' : 'text-3xl'} font-bold text-gray-900`}>{value}</p>
          <p className="text-xs text-gray-500 mt-1">{sub}</p>
        </div>
        <div className={`w-10 h-10 rounded-full ${c.bg} flex items-center justify-center`}>
          <div className={`w-3 h-3 rounded-full ${c.text} opacity-60`} />
        </div>
      </div>
    </div>
  )
}
