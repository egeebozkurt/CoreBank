import { useState, useRef, useEffect, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { NotificationResponse } from '../types'

const POLL_INTERVAL = 10_000

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [toasts, setToasts] = useState<NotificationResponse[]>([])
  const panelRef = useRef<HTMLDivElement>(null)
  const prevCountRef = useRef<number | null>(null)
  const queryClient = useQueryClient()

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<NotificationResponse[]>('/notifications'),
    refetchInterval: POLL_INTERVAL,
  })

  const { data: unreadCount } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: () => api.get<number>('/notifications/unread-count'),
    refetchInterval: POLL_INTERVAL,
  })

  useEffect(() => {
    if (unreadCount === undefined) return
    if (prevCountRef.current !== null && unreadCount > prevCountRef.current && notifications) {
      const newOnes = notifications.filter(n => !n.read).slice(0, unreadCount - prevCountRef.current)
      setToasts(prev => [...newOnes, ...prev].slice(0, 3))
    }
    prevCountRef.current = unreadCount
  }, [unreadCount, notifications])

  useEffect(() => {
    if (toasts.length === 0) return
    const timer = setTimeout(() => setToasts(prev => prev.slice(0, -1)), 4000)
    return () => clearTimeout(timer)
  }, [toasts])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen])

  const handleMarkAllRead = useCallback(async () => {
    await api.post('/notifications/read-all')
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
    queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
  }, [queryClient])

  const latest = notifications?.slice(0, 5) ?? []

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(o => !o)}
        className="relative w-10 h-10 rounded-full bg-white shadow-md flex items-center justify-center hover:bg-gray-50 transition-colors"
        aria-label="Bildirimler"
      >
        <svg className="w-5 h-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
        {(unreadCount ?? 0) > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadCount! > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-slide-up">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-800">Bildirimler</h3>
            {(unreadCount ?? 0) > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-orange-600 font-semibold hover:text-orange-700"
              >
                Tümünü okundu işaretle
              </button>
            )}
          </div>

          {latest.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-gray-400">Henüz bildirim yok</p>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
              {latest.map(n => (
                <div
                  key={n.id}
                  className={`px-4 py-3 transition-colors ${n.read ? 'bg-white' : 'bg-orange-50/50'}`}
                >
                  <p className={`text-sm ${n.read ? 'text-gray-600' : 'text-gray-900 font-medium'}`}>
                    {n.message}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-1">
                    {new Date(n.createdAt).toLocaleDateString('tr-TR', {
                      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed top-20 right-4 z-50 space-y-2 pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            className="bg-white rounded-xl shadow-lg border border-gray-100 px-4 py-3 w-72 animate-slide-up pointer-events-auto"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900">{t.message}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Şimdi</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
