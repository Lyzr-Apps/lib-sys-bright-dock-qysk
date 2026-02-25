'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  MdDashboard,
  MdSwapHoriz,
  MdBookmarkBorder,
  MdWarning,
  MdMenuBook,
  MdSearch,
  MdSend,
  MdClose,
  MdChat,
  MdPerson,
  MdCheckCircle,
  MdError,
  MdTrendingUp,
  MdTrendingDown,
  MdArrowForward,
  MdAccessTime,
  MdQrCode,
  MdDelete,
  MdRefresh,
  MdFilterList,
  MdArrowUpward,
  MdArrowDownward,
  MdInfo,
} from 'react-icons/md'

// ── Agent IDs ──
const CIRCULATION_AGENT_ID = '699f481c7bc083b7c8698410'
const RESERVATION_AGENT_ID = '699f481c2dab7a71fbe17e24'
const LIBRARY_ASSISTANT_AGENT_ID = '699f481df2130afa9fdb131b'
const RAG_ID = '699f47e8f572c99c0ffb748c'

// ── Theme Variables ──
const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '35 29% 95%',
  '--foreground': '30 22% 14%',
  '--card': '35 29% 92%',
  '--card-foreground': '30 22% 14%',
  '--primary': '27 61% 26%',
  '--primary-foreground': '35 29% 98%',
  '--secondary': '35 20% 88%',
  '--secondary-foreground': '30 22% 14%',
  '--accent': '43 75% 38%',
  '--accent-foreground': '35 29% 98%',
  '--muted': '35 15% 85%',
  '--muted-foreground': '30 20% 45%',
  '--border': '27 61% 26%',
  '--input': '35 15% 80%',
  '--ring': '27 61% 26%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 100%',
  '--sidebar-background': '35 25% 90%',
  '--radius': '0.5rem',
}

// ── TypeScript Interfaces ──
interface CirculationResponse {
  transaction_type?: string
  status?: string
  book_id?: string
  book_title?: string
  member_id?: string
  member_name?: string
  checkout_date?: string
  due_date?: string
  return_date?: string
  is_overdue?: boolean
  days_overdue?: number
  fine_amount?: number
  has_pending_holds?: boolean
  active_loans_count?: number
  message?: string
  warnings?: string
}

interface ReservationResponse {
  action_type?: string
  status?: string
  book_title?: string
  author?: string
  isbn?: string
  availability?: string
  queue_position?: number
  total_in_queue?: number
  estimated_wait_days?: number
  current_due_date?: string
  hold_placed_date?: string
  pickup_deadline?: string
  message?: string
  search_results_count?: number
}

interface LibraryAssistantResponse {
  answer?: string
  policy_reference?: string
  category?: string
  related_topics?: string
  confidence?: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  policyRef?: string
  category?: string
  relatedTopics?: string[]
  confidence?: string
  timestamp: string
}

interface StatusMessage {
  type: 'success' | 'error' | 'info'
  text: string
  id: number
}

interface OverdueItem {
  id: string
  bookTitle: string
  memberName: string
  dueDate: string
  daysOverdue: number
  fineAmount: number
  status: string
}

type ScreenType = 'dashboard' | 'circulation' | 'reservations' | 'overdue' | 'catalog'
type SortField = 'bookTitle' | 'memberName' | 'dueDate' | 'daysOverdue' | 'fineAmount'
type SortDir = 'asc' | 'desc'

// ── Mock Data ──
const MOCK_RECENT_TRANSACTIONS = [
  { id: '1', bookTitle: 'The Great Gatsby', member: 'Sarah Johnson', type: 'Checkout', time: '10:32 AM' },
  { id: '2', bookTitle: '1984', member: 'Michael Chen', type: 'Return', time: '10:15 AM' },
  { id: '3', bookTitle: 'Pride and Prejudice', member: 'Emily Rodriguez', type: 'Checkout', time: '9:58 AM' },
  { id: '4', bookTitle: 'Lord of the Flies', member: 'James Wilson', type: 'Return', time: '9:42 AM' },
  { id: '5', bookTitle: 'Brave New World', member: 'Aisha Patel', type: 'Checkout', time: '9:20 AM' },
  { id: '6', bookTitle: 'Animal Farm', member: 'David Kim', type: 'Return', time: '9:05 AM' },
]

const MOCK_UPCOMING_HOLDS = [
  { id: '1', member: 'Sarah Johnson', bookTitle: 'Dune', deadline: '2026-03-01' },
  { id: '2', member: 'Michael Chen', bookTitle: 'The Hobbit', deadline: '2026-03-02' },
  { id: '3', member: 'Emily Rodriguez', bookTitle: 'Fahrenheit 451', deadline: '2026-03-03' },
  { id: '4', member: 'James Wilson', bookTitle: 'Catch-22', deadline: '2026-03-04' },
  { id: '5', member: 'David Kim', bookTitle: 'Slaughterhouse-Five', deadline: '2026-03-05' },
]

const MOCK_ACTIVE_LOANS = [
  { id: '1', bookTitle: 'The Great Gatsby', checkoutDate: '2026-02-10', dueDate: '2026-03-10', status: 'Active' },
  { id: '2', bookTitle: 'Moby Dick', checkoutDate: '2026-02-05', dueDate: '2026-03-05', status: 'Active' },
  { id: '3', bookTitle: 'Hamlet', checkoutDate: '2026-01-20', dueDate: '2026-02-20', status: 'Overdue' },
]

const MOCK_CATALOG_BOOKS = [
  { id: '1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', availability: 'available', genre: 'Classic', initials: 'GG', color: 'bg-emerald-700' },
  { id: '2', title: 'To Kill a Mockingbird', author: 'Harper Lee', availability: 'checked_out', genre: 'Classic', initials: 'TM', color: 'bg-amber-700' },
  { id: '3', title: '1984', author: 'George Orwell', availability: 'on_hold', genre: 'Dystopian', initials: '19', color: 'bg-red-800' },
  { id: '4', title: 'Pride and Prejudice', author: 'Jane Austen', availability: 'available', genre: 'Romance', initials: 'PP', color: 'bg-pink-700' },
  { id: '5', title: 'The Catcher in the Rye', author: 'J.D. Salinger', availability: 'available', genre: 'Classic', initials: 'CR', color: 'bg-blue-800' },
  { id: '6', title: 'Brave New World', author: 'Aldous Huxley', availability: 'checked_out', genre: 'Dystopian', initials: 'BN', color: 'bg-violet-800' },
  { id: '7', title: 'Lord of the Flies', author: 'William Golding', availability: 'available', genre: 'Classic', initials: 'LF', color: 'bg-teal-700' },
  { id: '8', title: 'Animal Farm', author: 'George Orwell', availability: 'on_hold', genre: 'Satire', initials: 'AF', color: 'bg-orange-800' },
]

const MOCK_ACTIVE_USER_HOLDS = [
  { id: '1', bookTitle: '1984', author: 'George Orwell', queuePosition: 2, totalInQueue: 4, estimatedWait: 12 },
  { id: '2', bookTitle: 'Brave New World', author: 'Aldous Huxley', queuePosition: 1, totalInQueue: 2, estimatedWait: 5 },
]

const INITIAL_OVERDUE_ITEMS: OverdueItem[] = [
  { id: '1', bookTitle: 'Hamlet', memberName: 'Sarah Johnson', dueDate: '2026-02-10', daysOverdue: 15, fineAmount: 3.75, status: 'Overdue' },
  { id: '2', bookTitle: 'War and Peace', memberName: 'Michael Chen', dueDate: '2026-02-12', daysOverdue: 13, fineAmount: 3.25, status: 'Overdue' },
  { id: '3', bookTitle: 'The Odyssey', memberName: 'Emily Rodriguez', dueDate: '2026-02-15', daysOverdue: 10, fineAmount: 2.50, status: 'Overdue' },
  { id: '4', bookTitle: 'Jane Eyre', memberName: 'James Wilson', dueDate: '2026-02-17', daysOverdue: 8, fineAmount: 2.00, status: 'Overdue' },
  { id: '5', bookTitle: 'Wuthering Heights', memberName: 'Aisha Patel', dueDate: '2026-02-18', daysOverdue: 7, fineAmount: 1.75, status: 'Overdue' },
  { id: '6', bookTitle: 'Don Quixote', memberName: 'David Kim', dueDate: '2026-02-20', daysOverdue: 5, fineAmount: 1.25, status: 'Overdue' },
  { id: '7', bookTitle: 'The Iliad', memberName: 'Sarah Johnson', dueDate: '2026-02-22', daysOverdue: 3, fineAmount: 0.75, status: 'Overdue' },
  { id: '8', bookTitle: 'Crime and Punishment', memberName: 'Michael Chen', dueDate: '2026-02-23', daysOverdue: 2, fineAmount: 0.50, status: 'Overdue' },
]

// ── Markdown Renderer ──
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Error Boundary ──
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Inline Status Message Component ──
function InlineStatus({ messages, onDismiss }: { messages: StatusMessage[]; onDismiss: (id: number) => void }) {
  if (!Array.isArray(messages) || messages.length === 0) return null
  return (
    <div className="space-y-2">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium ${msg.type === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : msg.type === 'error' ? 'bg-red-100 text-red-800 border border-red-300' : 'bg-blue-100 text-blue-800 border border-blue-300'}`}
        >
          {msg.type === 'success' && <MdCheckCircle className="w-5 h-5 flex-shrink-0" />}
          {msg.type === 'error' && <MdError className="w-5 h-5 flex-shrink-0" />}
          {msg.type === 'info' && <MdInfo className="w-5 h-5 flex-shrink-0" />}
          <span className="flex-1">{msg.text}</span>
          <button onClick={() => onDismiss(msg.id)} className="hover:opacity-70">
            <MdClose className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

// ── Availability Badge ──
function AvailabilityBadge({ availability }: { availability: string }) {
  if (availability === 'available') {
    return <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 border-0">Available</Badge>
  }
  if (availability === 'checked_out') {
    return <Badge className="bg-amber-600 text-white hover:bg-amber-700 border-0">Checked Out</Badge>
  }
  if (availability === 'on_hold') {
    return <Badge className="bg-red-600 text-white hover:bg-red-700 border-0">On Hold</Badge>
  }
  return <Badge variant="outline">{availability ?? 'Unknown'}</Badge>
}

// ── Status Badge ──
function StatusBadge({ status }: { status: string }) {
  if (status === 'success') {
    return <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 border-0">Success</Badge>
  }
  if (status === 'error') {
    return <Badge className="bg-red-600 text-white hover:bg-red-700 border-0">Error</Badge>
  }
  if (status === 'warning') {
    return <Badge className="bg-amber-600 text-white hover:bg-amber-700 border-0">Warning</Badge>
  }
  return <Badge variant="outline">{status ?? 'Unknown'}</Badge>
}

// ── Dashboard Screen ──
function DashboardScreen({
  sampleData,
  onNavigate,
}: {
  sampleData: boolean
  onNavigate: (screen: ScreenType) => void
}) {
  const stats = [
    { label: "Today's Checkouts", value: sampleData ? 24 : 0, trend: 'up' as const, icon: MdSwapHoriz },
    { label: 'Returns', value: sampleData ? 18 : 0, trend: 'up' as const, icon: MdRefresh },
    { label: 'Overdue Items', value: sampleData ? 7 : 0, trend: 'down' as const, icon: MdWarning },
    { label: 'Active Holds', value: sampleData ? 15 : 0, trend: 'up' as const, icon: MdBookmarkBorder },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-bold text-foreground">Dashboard</h2>
          <p className="text-muted-foreground text-sm mt-1">Library overview and quick actions</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => (
          <Card key={idx} className="bg-card border-border/30">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <stat.icon className="w-5 h-5 text-primary" />
                </div>
                {sampleData && (
                  <div className={`flex items-center gap-1 text-xs font-medium ${stat.trend === 'up' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {stat.trend === 'up' ? <MdTrendingUp className="w-4 h-4" /> : <MdTrendingDown className="w-4 h-4" />}
                    {stat.trend === 'up' ? '+12%' : '-5%'}
                  </div>
                )}
              </div>
              <div className="text-3xl font-bold text-foreground font-serif">{stat.value}</div>
              <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-serif">Recent Transactions</CardTitle>
            <CardDescription>Latest checkout and return activity</CardDescription>
          </CardHeader>
          <CardContent>
            {sampleData ? (
              <div className="space-y-0">
                <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider pb-2 border-b border-border/30">
                  <span>Book Title</span>
                  <span>Member</span>
                  <span>Type</span>
                  <span>Time</span>
                </div>
                {MOCK_RECENT_TRANSACTIONS.map((tx) => (
                  <div key={tx.id} className="grid grid-cols-4 gap-2 py-3 border-b border-border/20 text-sm items-center">
                    <span className="font-medium text-foreground truncate">{tx.bookTitle}</span>
                    <span className="text-muted-foreground truncate">{tx.member}</span>
                    <span>
                      <Badge className={`border-0 text-white text-xs ${tx.type === 'Checkout' ? 'bg-primary' : 'bg-emerald-600'}`}>
                        {tx.type}
                      </Badge>
                    </span>
                    <span className="text-muted-foreground text-xs">{tx.time}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <MdSwapHoriz className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm">No transactions yet today</p>
                <p className="text-xs mt-1">Enable Sample Data to see examples</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-serif">Upcoming Hold Pickups</CardTitle>
            <CardDescription>Books ready for member pickup</CardDescription>
          </CardHeader>
          <CardContent>
            {sampleData ? (
              <div className="space-y-3">
                {MOCK_UPCOMING_HOLDS.map((hold) => (
                  <div key={hold.id} className="flex items-center justify-between p-3 bg-background/50 rounded-lg border border-border/20">
                    <div>
                      <p className="font-medium text-foreground text-sm">{hold.bookTitle}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <MdPerson className="w-3 h-3" /> {hold.member}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MdAccessTime className="w-3 h-3" /> {hold.deadline}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <MdBookmarkBorder className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm">No upcoming pickups</p>
                <p className="text-xs mt-1">Enable Sample Data to see examples</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3">
        <Button onClick={() => onNavigate('circulation')} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <MdSwapHoriz className="w-4 h-4 mr-2" /> New Checkout
        </Button>
        <Button onClick={() => onNavigate('circulation')} variant="outline" className="border-primary text-primary hover:bg-primary/10">
          <MdRefresh className="w-4 h-4 mr-2" /> New Return
        </Button>
      </div>
    </div>
  )
}

// ── Circulation Screen ──
function CirculationScreen({ sampleData }: { sampleData: boolean }) {
  const [bookId, setBookId] = useState(sampleData ? 'BK-001' : '')
  const [memberId, setMemberId] = useState(sampleData ? 'MEM-042' : '')
  const [loading, setLoading] = useState(false)
  const [circulationResult, setCirculationResult] = useState<CirculationResponse | null>(null)
  const [statusMessages, setStatusMessages] = useState<StatusMessage[]>([])
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const statusIdRef = useRef(0)

  useEffect(() => {
    if (sampleData) {
      setBookId('BK-001')
      setMemberId('MEM-042')
    } else {
      setBookId('')
      setMemberId('')
      setCirculationResult(null)
    }
  }, [sampleData])

  const addStatus = useCallback((type: StatusMessage['type'], text: string) => {
    const id = ++statusIdRef.current
    setStatusMessages((prev) => [...prev, { type, text, id }])
    setTimeout(() => {
      setStatusMessages((prev) => prev.filter((m) => m.id !== id))
    }, 5000)
  }, [])

  const dismissStatus = useCallback((id: number) => {
    setStatusMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const handleTransaction = async (transactionType: 'CHECKOUT' | 'RETURN') => {
    if (!bookId.trim() || !memberId.trim()) {
      addStatus('error', 'Please enter both Book ID and Member ID')
      return
    }
    setLoading(true)
    setActiveAgentId(CIRCULATION_AGENT_ID)
    setCirculationResult(null)
    try {
      const message = `Process ${transactionType} for Book ID: ${bookId.trim()}, Member ID: ${memberId.trim()}`
      const result = await callAIAgent(message, CIRCULATION_AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result as CirculationResponse | undefined
        setCirculationResult(data ?? null)
        const st = data?.status ?? ''
        if (st === 'success') {
          addStatus('success', data?.message ?? `${transactionType} processed successfully`)
        } else if (st === 'error') {
          addStatus('error', data?.message ?? `${transactionType} failed`)
        } else {
          addStatus('info', data?.message ?? `${transactionType} completed with warnings`)
        }
      } else {
        addStatus('error', result?.error ?? 'Agent call failed')
      }
    } catch (err) {
      addStatus('error', 'An unexpected error occurred')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const resultBorderColor = circulationResult?.status === 'success'
    ? 'border-emerald-500'
    : circulationResult?.status === 'error'
      ? 'border-red-500'
      : 'border-amber-500'

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold text-foreground">Circulation</h2>
        <p className="text-muted-foreground text-sm mt-1">Process book checkouts and returns</p>
      </div>

      <InlineStatus messages={statusMessages} onDismiss={dismissStatus} />

      <Card className="bg-card border-border/30">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Book ID</Label>
              <div className="relative">
                <MdQrCode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Enter Book ID (e.g., BK-001)"
                  value={bookId}
                  onChange={(e) => setBookId(e.target.value)}
                  className="pl-10 bg-background border-border/50"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Member ID</Label>
              <div className="relative">
                <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Enter Member ID (e.g., MEM-042)"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="pl-10 bg-background border-border/50"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={() => handleTransaction('CHECKOUT')}
              disabled={loading}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {loading && activeAgentId === CIRCULATION_AGENT_ID ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing...</span>
              ) : (
                <span className="flex items-center gap-2"><MdArrowForward className="w-4 h-4" /> Checkout</span>
              )}
            </Button>
            <Button
              onClick={() => handleTransaction('RETURN')}
              disabled={loading}
              variant="outline"
              className="border-primary text-primary hover:bg-primary/10"
            >
              {loading && activeAgentId === CIRCULATION_AGENT_ID ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /> Processing...</span>
              ) : (
                <span className="flex items-center gap-2"><MdRefresh className="w-4 h-4" /> Return</span>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {circulationResult && (
        <Card className={`bg-card border-2 ${resultBorderColor}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-serif">Transaction Result</CardTitle>
              <StatusBadge status={circulationResult?.status ?? 'unknown'} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Transaction Type</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.transaction_type ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Book Title</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.book_title ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Book ID</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.book_id ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Member Name</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.member_name ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Member ID</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.member_id ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Checkout Date</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.checkout_date ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Due Date</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.due_date ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Return Date</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.return_date ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Overdue</p>
                <p className="font-semibold text-foreground mt-1">
                  {circulationResult?.is_overdue ? (
                    <span className="text-red-600">Yes ({circulationResult?.days_overdue ?? 0} days)</span>
                  ) : (
                    <span className="text-emerald-600">No</span>
                  )}
                </p>
              </div>
              {(circulationResult?.fine_amount ?? 0) > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Fine Amount</p>
                  <p className="font-semibold text-red-600 mt-1">${(circulationResult?.fine_amount ?? 0).toFixed(2)}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Pending Holds</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.has_pending_holds ? 'Yes' : 'No'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Active Loans</p>
                <p className="font-semibold text-foreground mt-1">{circulationResult?.active_loans_count ?? 0}</p>
              </div>
            </div>
            {circulationResult?.message && (
              <div className="mt-4 p-3 bg-background/50 rounded-lg">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Message</p>
                <div className="text-sm text-foreground">{renderMarkdown(circulationResult.message)}</div>
              </div>
            )}
            {circulationResult?.warnings && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs text-amber-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <MdWarning className="w-3 h-3" /> Warnings
                </p>
                <div className="text-sm text-amber-800">{renderMarkdown(circulationResult.warnings)}</div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="bg-card border-border/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-serif">Active Loans</CardTitle>
          <CardDescription>Current outstanding loans for member</CardDescription>
        </CardHeader>
        <CardContent>
          {sampleData ? (
            <div className="space-y-0">
              <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider pb-2 border-b border-border/30">
                <span>Book Title</span>
                <span>Checkout Date</span>
                <span>Due Date</span>
                <span>Status</span>
              </div>
              {MOCK_ACTIVE_LOANS.map((loan) => (
                <div key={loan.id} className="grid grid-cols-4 gap-2 py-3 border-b border-border/20 text-sm items-center">
                  <span className="font-medium text-foreground">{loan.bookTitle}</span>
                  <span className="text-muted-foreground">{loan.checkoutDate}</span>
                  <span className="text-muted-foreground">{loan.dueDate}</span>
                  <span>
                    <Badge className={`border-0 text-white text-xs ${loan.status === 'Active' ? 'bg-emerald-600' : 'bg-red-600'}`}>
                      {loan.status}
                    </Badge>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <MdMenuBook className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Process a transaction to see active loans</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ── Reservations / Catalog Screen ──
function ReservationsScreen({ sampleData }: { sampleData: boolean }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [authorFilter, setAuthorFilter] = useState('')
  const [genreFilter, setGenreFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [reservationResult, setReservationResult] = useState<ReservationResponse | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [statusMessages, setStatusMessages] = useState<StatusMessage[]>([])
  const statusIdRef = useRef(0)

  const addStatus = useCallback((type: StatusMessage['type'], text: string) => {
    const id = ++statusIdRef.current
    setStatusMessages((prev) => [...prev, { type, text, id }])
    setTimeout(() => {
      setStatusMessages((prev) => prev.filter((m) => m.id !== id))
    }, 5000)
  }, [])

  const dismissStatus = useCallback((id: number) => {
    setStatusMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const filteredBooks = sampleData
    ? MOCK_CATALOG_BOOKS.filter((book) => {
        const matchSearch = !searchQuery || book.title.toLowerCase().includes(searchQuery.toLowerCase()) || book.author.toLowerCase().includes(searchQuery.toLowerCase())
        const matchAuthor = !authorFilter || book.author === authorFilter
        const matchGenre = !genreFilter || book.genre === genreFilter
        const matchAvail = !availabilityFilter || book.availability === availabilityFilter
        return matchSearch && matchAuthor && matchGenre && matchAvail
      })
    : []

  const uniqueAuthors = [...new Set(MOCK_CATALOG_BOOKS.map((b) => b.author))]
  const uniqueGenres = [...new Set(MOCK_CATALOG_BOOKS.map((b) => b.genre))]

  const handlePlaceHold = async (bookTitle: string, author: string) => {
    setLoading(true)
    setReservationResult(null)
    try {
      const message = `Place hold on book: "${bookTitle}" by ${author}`
      const result = await callAIAgent(message, RESERVATION_AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result as ReservationResponse | undefined
        setReservationResult(data ?? null)
        setShowResult(true)
        const st = data?.status ?? ''
        if (st === 'success') {
          addStatus('success', data?.message ?? 'Hold placed successfully')
        } else if (st === 'error') {
          addStatus('error', data?.message ?? 'Failed to place hold')
        } else {
          addStatus('info', data?.message ?? 'Hold request processed')
        }
      } else {
        addStatus('error', result?.error ?? 'Agent call failed')
      }
    } catch (err) {
      addStatus('error', 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold text-foreground">Reservations & Catalog</h2>
        <p className="text-muted-foreground text-sm mt-1">Search the catalog and place holds</p>
      </div>

      <InlineStatus messages={statusMessages} onDismiss={dismissStatus} />

      <Card className="bg-card border-border/30">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search by title or author..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-background border-border/50"
              />
            </div>
            <select
              value={authorFilter}
              onChange={(e) => setAuthorFilter(e.target.value)}
              className="h-10 px-3 rounded-md border border-border/50 bg-background text-sm text-foreground"
            >
              <option value="">All Authors</option>
              {uniqueAuthors.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              className="h-10 px-3 rounded-md border border-border/50 bg-background text-sm text-foreground"
            >
              <option value="">All Genres</option>
              {uniqueGenres.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="h-10 px-3 rounded-md border border-border/50 bg-background text-sm text-foreground"
            >
              <option value="">All Availability</option>
              <option value="available">Available</option>
              <option value="checked_out">Checked Out</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {sampleData ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredBooks.map((book) => (
            <Card key={book.id} className="bg-card border-border/30 hover:shadow-lg transition-shadow duration-200 overflow-hidden">
              <div className={`${book.color} h-32 flex items-center justify-center`}>
                <span className="text-3xl font-serif font-bold text-white/90">{book.initials}</span>
              </div>
              <CardContent className="p-4 space-y-3">
                <div>
                  <h3 className="font-semibold text-foreground text-sm leading-tight">{book.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{book.author}</p>
                </div>
                <div className="flex items-center justify-between">
                  <AvailabilityBadge availability={book.availability} />
                  <Badge variant="outline" className="text-xs">{book.genre}</Badge>
                </div>
                <Button
                  onClick={() => handlePlaceHold(book.title, book.author)}
                  disabled={loading}
                  size="sm"
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
                >
                  {loading ? (
                    <span className="flex items-center gap-2"><span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Placing...</span>
                  ) : (
                    <span className="flex items-center gap-1"><MdBookmarkBorder className="w-3 h-3" /> Place Hold</span>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-muted-foreground">
          <MdMenuBook className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Enable Sample Data to browse the catalog</p>
          <p className="text-xs mt-1">Or search for a book to find it in the system</p>
        </div>
      )}

      {showResult && reservationResult && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowResult(false)}>
          <Card className="bg-card max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-serif">Hold Confirmation</CardTitle>
                <button onClick={() => setShowResult(false)} className="p-1 hover:bg-muted rounded">
                  <MdClose className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <StatusBadge status={reservationResult?.status ?? 'unknown'} />
                <Badge variant="outline" className="text-xs">{reservationResult?.action_type ?? 'N/A'}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Book Title</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.book_title ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Author</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.author ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">ISBN</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.isbn ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Availability</p>
                  <AvailabilityBadge availability={reservationResult?.availability ?? 'unknown'} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Queue Position</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.queue_position ?? 'N/A'} of {reservationResult?.total_in_queue ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Estimated Wait</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.estimated_wait_days != null ? `${reservationResult.estimated_wait_days} days` : 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Current Due Date</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.current_due_date ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Hold Placed</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.hold_placed_date ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Pickup Deadline</p>
                  <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult?.pickup_deadline ?? 'N/A'}</p>
                </div>
                {reservationResult?.search_results_count != null && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Search Results</p>
                    <p className="font-semibold text-foreground mt-1 text-sm">{reservationResult.search_results_count}</p>
                  </div>
                )}
              </div>
              {reservationResult?.message && (
                <div className="p-3 bg-background/50 rounded-lg mt-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Message</p>
                  <div className="text-sm text-foreground">{renderMarkdown(reservationResult.message)}</div>
                </div>
              )}
            </CardContent>
            <CardFooter className="pt-2">
              <Button onClick={() => setShowResult(false)} variant="outline" className="w-full border-primary text-primary">Close</Button>
            </CardFooter>
          </Card>
        </div>
      )}

      {sampleData && (
        <Card className="bg-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-serif">My Active Holds</CardTitle>
            <CardDescription>Your current hold reservations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {MOCK_ACTIVE_USER_HOLDS.map((hold) => (
                <div key={hold.id} className="flex items-center justify-between p-4 bg-background/50 rounded-lg border border-border/20">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-primary font-bold text-lg">#{hold.queuePosition}</span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-sm">{hold.bookTitle}</p>
                      <p className="text-xs text-muted-foreground">{hold.author}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Queue: {hold.queuePosition}/{hold.totalInQueue}</p>
                    <p className="text-xs text-muted-foreground">~{hold.estimatedWait} day wait</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ── Overdue Management Screen ──
function OverdueScreen({ sampleData }: { sampleData: boolean }) {
  const [overdueItems, setOverdueItems] = useState<OverdueItem[]>(INITIAL_OVERDUE_ITEMS)
  const [searchFilter, setSearchFilter] = useState('')
  const [sortField, setSortField] = useState<SortField>('daysOverdue')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [statusMessages, setStatusMessages] = useState<StatusMessage[]>([])
  const statusIdRef = useRef(0)

  const addStatus = useCallback((type: StatusMessage['type'], text: string) => {
    const id = ++statusIdRef.current
    setStatusMessages((prev) => [...prev, { type, text, id }])
    setTimeout(() => {
      setStatusMessages((prev) => prev.filter((m) => m.id !== id))
    }, 5000)
  }, [])

  const dismissStatus = useCallback((id: number) => {
    setStatusMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const handleMarkReturned = (id: string, bookTitle: string) => {
    setOverdueItems((prev) => prev.filter((item) => item.id !== id))
    addStatus('success', `"${bookTitle}" marked as returned`)
  }

  const handleWaiveFine = (id: string, bookTitle: string) => {
    setOverdueItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, fineAmount: 0 } : item
      )
    )
    addStatus('info', `Fine waived for "${bookTitle}"`)
  }

  const items = sampleData ? overdueItems : []
  const filteredItems = items
    .filter((item) => {
      if (!searchFilter) return true
      const q = searchFilter.toLowerCase()
      return item.bookTitle.toLowerCase().includes(q) || item.memberName.toLowerCase().includes(q)
    })
    .sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal
      }
      return 0
    })

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <MdFilterList className="w-3 h-3 opacity-40" />
    return sortDir === 'asc' ? <MdArrowUpward className="w-3 h-3" /> : <MdArrowDownward className="w-3 h-3" />
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold text-foreground">Overdue Management</h2>
        <p className="text-muted-foreground text-sm mt-1">Track and manage overdue items and fines</p>
      </div>

      <InlineStatus messages={statusMessages} onDismiss={dismissStatus} />

      <Card className="bg-card border-border/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-serif">Overdue Items</CardTitle>
            {sampleData && (
              <Badge variant="outline" className="text-xs">{filteredItems.length} items</Badge>
            )}
          </div>
          <div className="relative mt-2">
            <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Filter by book title or member name..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="pl-10 bg-background border-border/50"
            />
          </div>
        </CardHeader>
        <CardContent>
          {sampleData && filteredItems.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/30">
                    <th className="text-left py-2 pr-3">
                      <button onClick={() => handleSort('bookTitle')} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground">
                        Book Title <SortIcon field="bookTitle" />
                      </button>
                    </th>
                    <th className="text-left py-2 pr-3">
                      <button onClick={() => handleSort('memberName')} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground">
                        Member <SortIcon field="memberName" />
                      </button>
                    </th>
                    <th className="text-left py-2 pr-3">
                      <button onClick={() => handleSort('dueDate')} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground">
                        Due Date <SortIcon field="dueDate" />
                      </button>
                    </th>
                    <th className="text-left py-2 pr-3">
                      <button onClick={() => handleSort('daysOverdue')} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground">
                        Days Overdue <SortIcon field="daysOverdue" />
                      </button>
                    </th>
                    <th className="text-left py-2 pr-3">
                      <button onClick={() => handleSort('fineAmount')} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground">
                        Fine ($) <SortIcon field="fineAmount" />
                      </button>
                    </th>
                    <th className="text-left py-2 pr-3">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</span>
                    </th>
                    <th className="text-right py-2">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="border-b border-border/15 hover:bg-muted/30 transition-colors">
                      <td className="py-3 pr-3 text-sm font-medium text-foreground">{item.bookTitle}</td>
                      <td className="py-3 pr-3 text-sm text-muted-foreground">{item.memberName}</td>
                      <td className="py-3 pr-3 text-sm text-muted-foreground">{item.dueDate}</td>
                      <td className="py-3 pr-3">
                        <Badge className={`border-0 text-white text-xs ${item.daysOverdue > 10 ? 'bg-red-600' : item.daysOverdue > 5 ? 'bg-amber-600' : 'bg-yellow-600'}`}>
                          {item.daysOverdue} days
                        </Badge>
                      </td>
                      <td className="py-3 pr-3 text-sm font-semibold text-foreground">${item.fineAmount.toFixed(2)}</td>
                      <td className="py-3 pr-3">
                        <Badge className="bg-red-600 text-white border-0 text-xs">{item.status}</Badge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="outline" className="text-xs border-emerald-600 text-emerald-700 hover:bg-emerald-50 h-7 px-2" onClick={() => handleMarkReturned(item.id, item.bookTitle)}>
                            <MdCheckCircle className="w-3 h-3 mr-1" /> Return
                          </Button>
                          <Button size="sm" variant="outline" className="text-xs border-amber-600 text-amber-700 hover:bg-amber-50 h-7 px-2" onClick={() => handleWaiveFine(item.id, item.bookTitle)}>
                            <MdDelete className="w-3 h-3 mr-1" /> Waive
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <MdWarning className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">{sampleData ? 'No overdue items match your filter' : 'No overdue items to display'}</p>
              {!sampleData && <p className="text-xs mt-1">Enable Sample Data to see overdue items</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ── Chat Widget ──
function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const suggestedQuestions = [
    "What's the loan limit?",
    'How are fines calculated?',
    "What's the hold pickup window?",
    'How many renewals?',
  ]

  const handleSend = async (messageText?: string) => {
    const text = messageText ?? inputValue.trim()
    if (!text) return

    const now = new Date()
    const timeStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`

    const userMessage: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: timeStr,
    }
    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const result = await callAIAgent(text, LIBRARY_ASSISTANT_AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result as LibraryAssistantResponse | undefined
        const answer = data?.answer ?? result?.response?.message ?? 'I received your question but could not generate a response.'
        const topics = data?.related_topics
          ? data.related_topics.split(',').map((t) => t.trim()).filter(Boolean)
          : []
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: answer,
          policyRef: data?.policy_reference,
          category: data?.category,
          relatedTopics: topics,
          confidence: data?.confidence,
          timestamp: timeStr,
        }
        setMessages((prev) => [...prev, assistantMessage])
      } else {
        const errMessage: ChatMessage = {
          role: 'assistant',
          content: result?.error ?? 'Sorry, I encountered an error. Please try again.',
          timestamp: timeStr,
        }
        setMessages((prev) => [...prev, errMessage])
      }
    } catch (err) {
      const errMessage: ChatMessage = {
        role: 'assistant',
        content: 'Sorry, I encountered an unexpected error. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setMessages((prev) => [...prev, errMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 flex items-center justify-center"
          aria-label="Open Library Assistant"
        >
          <MdChat className="w-6 h-6" />
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[560px] flex flex-col bg-card rounded-xl shadow-2xl border border-border/50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground">
            <div className="flex items-center gap-2">
              <MdMenuBook className="w-5 h-5" />
              <div>
                <h3 className="font-semibold text-sm">Library Assistant</h3>
                <p className="text-xs opacity-80">Powered by AI</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/20 rounded">
              <MdClose className="w-5 h-5" />
            </button>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-6">
                  <MdMenuBook className="w-10 h-10 mx-auto text-primary/40 mb-3" />
                  <p className="text-sm text-muted-foreground mb-4">
                    Ask me about library policies, loan limits, fines, and more.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {suggestedQuestions.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(q)}
                        className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'} rounded-xl px-3 py-2.5`}>
                    <div className="text-sm">{msg.role === 'assistant' ? renderMarkdown(msg.content) : msg.content}</div>
                    {msg.role === 'assistant' && msg.policyRef && (
                      <div className="mt-2 pt-2 border-t border-border/30">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Policy Reference</p>
                        <p className="text-xs mt-0.5">{msg.policyRef}</p>
                      </div>
                    )}
                    {msg.role === 'assistant' && msg.category && (
                      <div className="mt-1">
                        <Badge variant="outline" className="text-[10px] h-5">{msg.category}</Badge>
                        {msg.confidence && (
                          <Badge variant="outline" className={`text-[10px] h-5 ml-1 ${msg.confidence === 'high' ? 'border-emerald-500 text-emerald-700' : msg.confidence === 'medium' ? 'border-amber-500 text-amber-700' : 'border-red-500 text-red-700'}`}>
                            {msg.confidence} confidence
                          </Badge>
                        )}
                      </div>
                    )}
                    {msg.role === 'assistant' && Array.isArray(msg.relatedTopics) && msg.relatedTopics.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {msg.relatedTopics.map((topic, ti) => (
                          <button
                            key={ti}
                            onClick={() => handleSend(topic)}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                          >
                            {topic}
                          </button>
                        ))}
                      </div>
                    )}
                    <p className={`text-[10px] mt-1.5 ${msg.role === 'user' ? 'text-white/60' : 'text-muted-foreground'}`}>
                      {msg.timestamp}
                    </p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-xl px-4 py-3">
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="p-3 border-t border-border/30 bg-card">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Ask a question..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                className="flex-1 bg-background border-border/50 text-sm"
              />
              <Button
                onClick={() => handleSend()}
                disabled={loading || !inputValue.trim()}
                size="icon"
                className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 w-10 flex-shrink-0"
              >
                <MdSend className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ── Agent Info Panel ──
function AgentInfoPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    {
      id: CIRCULATION_AGENT_ID,
      name: 'Circulation Agent',
      purpose: 'Processes checkouts and returns',
    },
    {
      id: RESERVATION_AGENT_ID,
      name: 'Reservation Agent',
      purpose: 'Manages holds and availability',
    },
    {
      id: LIBRARY_ASSISTANT_AGENT_ID,
      name: 'Library Assistant',
      purpose: 'Answers policy questions via KB',
    },
  ]

  return (
    <Card className="bg-card border-border/30">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm font-serif">Powered By</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="space-y-2">
          {agents.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2 text-xs">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
              <span className="font-medium text-foreground">{agent.name}</span>
              <span className="text-muted-foreground hidden xl:inline">- {agent.purpose}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main Page ──
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<ScreenType>('dashboard')
  const [sampleData, setSampleData] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const navItems: { id: ScreenType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: MdDashboard },
    { id: 'circulation', label: 'Circulation', icon: MdSwapHoriz },
    { id: 'reservations', label: 'Reservations', icon: MdBookmarkBorder },
    { id: 'overdue', label: 'Overdue', icon: MdWarning },
    { id: 'catalog', label: 'Catalog', icon: MdMenuBook },
  ]

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className="w-64 bg-[hsl(35,25%,90%)] border-r border-border/30 flex flex-col flex-shrink-0">
          <div className="p-5 border-b border-border/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
                <MdMenuBook className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-serif font-bold text-foreground tracking-tight">LibraFlow</h1>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Library Management</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            {navItems.map((item) => {
              const isActive = activeScreen === item.id || (activeScreen === 'catalog' && item.id === 'reservations')
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveScreen(item.id === 'catalog' ? 'reservations' : item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div className="p-3 space-y-3">
            <AgentInfoPanel activeAgentId={activeAgentId} />
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Header */}
          <header className="h-16 border-b border-border/30 bg-card flex items-center justify-between px-6 flex-shrink-0">
            <div className="relative w-80">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search across the library..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="pl-10 bg-background border-border/50 h-9 text-sm"
              />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                  Sample Data
                </Label>
                <Switch
                  id="sample-toggle"
                  checked={sampleData}
                  onCheckedChange={setSampleData}
                />
              </div>
              <Separator orientation="vertical" className="h-6" />
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                <MdPerson className="w-5 h-5 text-primary" />
              </div>
            </div>
          </header>

          {/* Content Area */}
          <main className="flex-1 overflow-y-auto p-6">
            {activeScreen === 'dashboard' && (
              <DashboardScreen sampleData={sampleData} onNavigate={setActiveScreen} />
            )}
            {activeScreen === 'circulation' && (
              <CirculationScreen sampleData={sampleData} />
            )}
            {activeScreen === 'reservations' && (
              <ReservationsScreen sampleData={sampleData} />
            )}
            {activeScreen === 'overdue' && (
              <OverdueScreen sampleData={sampleData} />
            )}
          </main>
        </div>

        {/* Chat Widget */}
        <ChatWidget />
      </div>
    </ErrorBoundary>
  )
}
