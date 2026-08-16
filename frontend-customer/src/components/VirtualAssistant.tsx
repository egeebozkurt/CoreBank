import { useState, useRef, useEffect, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import type { AccountResponse, CustomerResponse, LoanResponse } from '../types'

interface ChatAction {
  type: 'copy' | 'navigate'
  label: string
  value: string
}

interface ChatMessage {
  id: string
  sender: 'user' | 'bot'
  text: string
  timestamp: Date
  actions?: ChatAction[]
}

const quickActions = [
  { label: 'Bakiyemi Göster', query: 'bakiye' },
  { label: 'IBAN Kopyala', query: 'iban' },
  { label: 'Kredi Durumum', query: 'kredi durumu' },
  { label: 'Transfer Yap', query: 'transfer' },
]

export function VirtualAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const greetedRef = useRef(false)
  const navigate = useNavigate()

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get<CustomerResponse>('/customers/me'),
    retry: false,
  })

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api.get<AccountResponse[]>('/accounts/my-accounts'),
    enabled: profile?.kycStatus === 'APPROVED',
  })

  const { data: loans } = useQuery({
    queryKey: ['loans'],
    queryFn: () => api.get<LoanResponse[]>('/loans/my-loans'),
    enabled: profile?.kycStatus === 'APPROVED',
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    if (!greetedRef.current) {
      greetedRef.current = true
      const name = profile?.firstName || ''
      setMessages([{
        id: crypto.randomUUID(),
        sender: 'bot',
        text: `Merhaba${name ? ' ' + name : ''}! Size nasıl yardımcı olabilirim?`,
        timestamp: new Date(),
      }])
    }
  }, [profile?.firstName])

  const addBotMessage = useCallback((text: string, actions?: ChatAction[]) => {
    setIsTyping(true)
    const delay = 500 + Math.random() * 500
    setTimeout(() => {
      setIsTyping(false)
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        sender: 'bot',
        text,
        timestamp: new Date(),
        actions,
      }])
    }, delay)
  }, [])

  const processIntent = useCallback((userInput: string) => {
    const q = userInput.toLowerCase()

    if (/bakiye|param|ne kadar|hesab[ıi]m/.test(q)) {
      if (!accounts || accounts.length === 0) {
        addBotMessage('Henüz aktif bir hesabınız bulunmuyor. KYC onayınız tamamlandıktan sonra hesabınız otomatik olarak oluşturulacaktır.')
        return
      }
      const acc = accounts[0]
      const formatted = acc.balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })
      addBotMessage(`Güncel bakiyeniz: ${formatted} ${acc.currency}`)
      return
    }

    if (/iban|hesap\s*no/.test(q)) {
      if (!accounts || accounts.length === 0) {
        addBotMessage('Henüz aktif bir hesabınız bulunmuyor.')
        return
      }
      const acc = accounts[0]
      addBotMessage(
        `IBAN numaranız:\n${acc.iban}`,
        [{ type: 'copy', label: 'IBAN Kopyala', value: acc.iban }],
      )
      return
    }

    if (/kredi|ba[şs]vuru|durum/.test(q)) {
      if (!loans || loans.length === 0) {
        addBotMessage('Henüz kredi başvurunuz bulunmuyor. Krediler sayfasından başvuru yapabilirsiniz.', [
          { type: 'navigate', label: 'Krediler Sayfasına Git', value: '/loans' },
        ])
        return
      }

      const statusMap: Record<string, string> = {
        APPROVED: 'Onaylandı',
        REJECTED: 'Reddedildi',
        AI_REVIEWED: 'AI tarafından incelendi, onay bekliyor',
        PENDING: 'Beklemede',
      }

      const formatLoan = (loan: LoanResponse, label: string) => {
        const statusText = statusMap[loan.loanStatus] || loan.loanStatus
        const amount = loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })
        let response = `${label}:\n• Tutar: ${amount} TRY\n• Durum: ${statusText}\n• Vade: ${loan.termMonths} ay`
        if (loan.aiRiskScore !== null) {
          response += `\n• Risk Skoru: ${loan.aiRiskScore}`
          if (loan.aiRiskLevel) response += ` (${loan.aiRiskLevel})`
        }
        return response
      }

      if (/ilk|birinci|en\s*eski/.test(q)) {
        const first = loans[loans.length - 1]
        addBotMessage(formatLoan(first, 'İlk kredi başvurunuz'))
        return
      }

      if (/ka[çc]\s*(tane|adet)|toplam|t[üu]m|hepsi|listele/.test(q)) {
        let response = `Toplam ${loans.length} kredi başvurunuz var:\n`
        loans.forEach((loan, i) => {
          const statusText = statusMap[loan.loanStatus] || loan.loanStatus
          const amount = loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })
          response += `\n${i + 1}. ${amount} TRY - ${statusText} (${loan.termMonths} ay)`
        })
        addBotMessage(response)
        return
      }

      if (/onayl[ıi]|onaylanan/.test(q)) {
        const approved = loans.filter(l => l.loanStatus === 'APPROVED')
        if (approved.length === 0) {
          addBotMessage('Onaylanmış kredi başvurunuz bulunmuyor.')
        } else {
          let response = `${approved.length} onaylanmış krediniz var:\n`
          approved.forEach((loan, i) => {
            const amount = loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })
            response += `\n${i + 1}. ${amount} TRY - ${loan.termMonths} ay`
          })
          addBotMessage(response)
        }
        return
      }

      if (/reddedil|red/.test(q)) {
        const rejected = loans.filter(l => l.loanStatus === 'REJECTED')
        if (rejected.length === 0) {
          addBotMessage('Reddedilmiş kredi başvurunuz bulunmuyor.')
        } else {
          let response = `${rejected.length} reddedilmiş başvurunuz var:\n`
          rejected.forEach((loan, i) => {
            const amount = loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })
            response += `\n${i + 1}. ${amount} TRY - ${loan.termMonths} ay`
          })
          addBotMessage(response)
        }
        return
      }

      if (/bekle|pending|s[ıi]rada/.test(q)) {
        const pending = loans.filter(l => l.loanStatus === 'PENDING' || l.loanStatus === 'AI_REVIEWED')
        if (pending.length === 0) {
          addBotMessage('Beklemede olan kredi başvurunuz bulunmuyor.')
        } else {
          let response = `${pending.length} beklemedeki başvurunuz var:\n`
          pending.forEach((loan, i) => {
            const amount = loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })
            response += `\n${i + 1}. ${amount} TRY - ${loan.termMonths} ay`
          })
          addBotMessage(response)
        }
        return
      }

      const latest = loans[0]
      addBotMessage(formatLoan(latest, 'Son kredi başvurunuz'))
      return
    }

    if (/transfer|para\s*(g[öo]nder|at)|havale|eft/.test(q)) {
      addBotMessage('Sizi transfer sayfasına yönlendiriyorum.', [
        { type: 'navigate', label: 'Transfer Sayfasına Git', value: '/transfer' },
      ])
      return
    }

    if (/merhaba|selam|hello|hi|hey|nasilsin/.test(q)) {
      const name = profile?.firstName || ''
      addBotMessage(
        `Merhaba${name ? ' ' + name : ''}! Size nasıl yardımcı olabilirim?\n\n• Hesap bakiyesi sorgulama\n• IBAN bilgisi\n• Kredi başvuru durumu\n• Para transferi`,
      )
      return
    }

    if (/yard[ıi]m|ne yapabilirsin|neler yapabilirsin|destek/.test(q)) {
      addBotMessage(
        'Size şu konularda yardımcı olabilirim:\n\n• Hesap bakiyenizi sorgulama\n• IBAN numaranızı görüntüleme ve kopyalama\n• Kredi başvuru durumunuzu kontrol etme\n• Transfer sayfasına hızlı yönlendirme\n\nAşağıdaki butonları kullanabilir veya mesaj yazabilirsiniz.',
      )
      return
    }

    addBotMessage(
      'Üzgünüm, bu konuda yardımcı olamıyorum. Şu konularda destek verebilirim:\n\n• Bakiye sorgulama\n• IBAN bilgisi\n• Kredi durumu\n• Transfer işlemleri',
    )
  }, [accounts, loans, profile, addBotMessage])

  const handleSend = useCallback((text?: string) => {
    const msg = (text || input).trim()
    if (!msg || isTyping) return

    setMessages(prev => [...prev, {
      id: crypto.randomUUID(),
      sender: 'user',
      text: msg,
      timestamp: new Date(),
    }])
    setInput('')
    processIntent(msg)
  }, [input, isTyping, processIntent])

  const handleCopy = async (value: string, msgId: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedId(msgId)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // clipboard API may fail
    }
  }

  const handleNavigate = (to: string) => navigate(to)

  const greeting = profile
    ? `Hoşgeldin, ${profile.firstName} ${profile.lastName || ''}`
    : 'Hoşgeldiniz'

  return (
    <div className="bg-white rounded-2xl shadow-xl p-5 flex flex-col h-[calc(100vh-280px)] min-h-[420px] max-h-[560px]">

      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-gray-100 flex-shrink-0">
        <div className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-800">CoreBank Akıllı Finans Asistanı</p>
          <p className="text-xs text-gray-500 truncate">{greeting}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-2 py-4">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] ${
              msg.sender === 'user'
                ? 'bg-gray-900 text-white rounded-2xl rounded-br-sm'
                : 'bg-gray-50 text-gray-800 rounded-2xl rounded-bl-sm border border-gray-100'
            } px-3.5 py-2.5`}>
              <p className="text-[13px] leading-relaxed whitespace-pre-line">{msg.text}</p>
              {msg.actions && msg.actions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {msg.actions.map((action, i) => (
                    <button
                      key={i}
                      onClick={() =>
                        action.type === 'copy'
                          ? handleCopy(action.value, msg.id)
                          : handleNavigate(action.value)
                      }
                      className="text-xs font-semibold px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 hover:bg-orange-200 transition-colors"
                    >
                      {action.type === 'copy' && copiedId === msg.id
                        ? 'Kopyalandı!'
                        : action.type === 'navigate'
                          ? `${action.label} →`
                          : action.label}
                    </button>
                  ))}
                </div>
              )}
              <p className={`text-[10px] mt-1.5 ${
                msg.sender === 'user' ? 'text-white/50' : 'text-gray-400'
              }`}>
                {msg.timestamp.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-50 rounded-2xl rounded-bl-sm border border-gray-100 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      {messages.length <= 1 && !isTyping && (
        <div className="flex flex-wrap gap-2 pb-3 border-b border-gray-100 flex-shrink-0">
          {quickActions.map(qa => (
            <button
              key={qa.query}
              onClick={() => handleSend(qa.query)}
              className="text-xs font-semibold px-3 py-1.5 rounded-full border border-orange-300 text-orange-600 hover:bg-orange-50 transition-colors"
            >
              {qa.label}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex items-center gap-2 pt-3 flex-shrink-0">
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSend() }}
          placeholder="Mesajınızı yazın..."
          className="flex-1 text-sm bg-gray-100 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300 text-gray-700 placeholder-gray-400"
          disabled={isTyping}
        />
        <button
          onClick={() => handleSend()}
          disabled={!input.trim() || isTyping}
          className="w-10 h-10 rounded-xl bg-gray-900 text-white flex items-center justify-center hover:bg-gray-800 transition-colors disabled:opacity-40 flex-shrink-0"
          aria-label="Gönder"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
          </svg>
        </button>
      </div>
    </div>
  )
}
