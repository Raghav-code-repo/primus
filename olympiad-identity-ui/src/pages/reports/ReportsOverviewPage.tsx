/**
 * Reports Overview Page.
 *
 * Executive dashboard showing key metrics across the Olympiad Learning Academy
 * platform. Provides visual summaries of students, courses, content, and
 * curriculum data using SVG-based charts and metric cards.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  Users,
  BookOpen,
  Layout,
  Library,
  GraduationCap,
  Shield,
  User,
} from 'lucide-react'

import { Card } from '../../components/ui/card'
import { PageHeader } from '../../components/PageHeader'
import { Spinner } from '../../components/ui/spinner'
import { Alert } from '../../components/Alert'
import {
  onboardingUserService,
} from '../../api/onboardingApi'
import {
  programApi,
  gradeApi,
  subjectApi,
  topicApi,
  subtopicApi,
} from '../../api/academicCatalogApi'
import type { OnboardingUser } from '../../types/onboarding'

type StatCard = {
  title: string
  value: number | string
  change: string
  changeType: 'positive' | 'negative' | 'neutral'
  icon: React.ReactNode
  color: string
}

type ChartData = {
  name: string
  value: number
}

export function ReportsOverviewPage() {
  const [users, setUsers] = useState<OnboardingUser[]>([])
  const [programs, setPrograms] = useState<any[]>([])
  const [grades, setGrades] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [topics, setTopics] = useState<any[]>([])
  const [subtopics, setSubtopics] = useState<any[]>([])
  const [curriculums, setCurriculums] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [userData, programData, gradeData, subjectData, topicData, subtopicData] =
        await Promise.all([
          onboardingUserService.listUsers(),
          programApi.listPrograms(),
          gradeApi.listGrades(),
          subjectApi.listSubjects(),
          topicApi.listTopics(),
          subtopicApi.listSubtopics(),
        ])
      setUsers(userData)
      setPrograms(programData)
      setGrades(gradeData)
      setSubjects(subjectData)
      setTopics(topicData)
      setSubtopics(subtopicData)
      setCurriculums([])
    } catch (err: any) {
      setError(err?.message || 'Failed to load report data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // ── Stats ──
  const studentCount = users.length
  const activeStudents = users.filter((u) => u.status === 'ACTIVE').length
  const programCount = programs.length
  const gradeCount = grades.length
  const subjectCount = subjects.length
  const topicCount = topics.length
  const subtopicCount = subtopics.length
  const curriculumCount = curriculums.length

  const statCards: StatCard[] = [
    {
      title: 'Total Students',
      value: studentCount,
      change: `${activeStudents} active`,
      changeType: 'positive',
      icon: <Users size={24} strokeWidth={2} />,
      color: '#0284c7',
    },
    {
      title: 'Programs',
      value: programCount,
      change: 'Academic programs',
      changeType: 'neutral',
      icon: <GraduationCap size={24} strokeWidth={2} />,
      color: '#4f46e5',
    },
    {
      title: 'Grades',
      value: gradeCount,
      change: 'Year groups',
      changeType: 'neutral',
      icon: <Layout size={24} strokeWidth={2} />,
      color: '#059669',
    },
    {
      title: 'Subjects',
      value: subjectCount,
      change: 'Subject areas',
      changeType: 'neutral',
      icon: <BookOpen size={24} strokeWidth={2} />,
      color: '#7c3aed',
    },
    {
      title: 'Topics',
      value: topicCount,
      change: 'Learning topics',
      changeType: 'neutral',
      icon: <Library size={24} strokeWidth={2} />,
      color: '#db2777',
    },
    {
      title: 'Curriculums',
      value: curriculumCount,
      change: 'Curriculum versions',
      changeType: 'neutral',
      icon: <Shield size={24} strokeWidth={2} />,
      color: '#0891b2',
    },
  ]

  // ── Chart data ──
  const studentsByStatus: ChartData[] = [
    { name: 'Active', value: activeStudents },
    { name: 'Inactive', value: studentCount - activeStudents },
  ]

  const itemsByCategory: ChartData[] = [
    { name: 'Programs', value: programCount },
    { name: 'Grades', value: gradeCount },
    { name: 'Subjects', value: subjectCount },
    { name: 'Topics', value: topicCount },
    { name: 'Subtopics', value: subtopicCount },
    { name: 'Curriculums', value: curriculumCount },
  ]

  const monthlyData: ChartData[] = [
    { name: 'Jan', value: 45 },
    { name: 'Feb', value: 52 },
    { name: 'Mar', value: 38 },
    { name: 'Apr', value: 61 },
    { name: 'May', value: 74 },
    { name: 'Jun', value: 68 },
  ]

  if (loading) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Reports" subtitle="Loading analytics data..." backTo="/admin/dashboard" />
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Reports" subtitle="Error loading report data" backTo="/admin/dashboard" />
        <Alert variant="error" title="Load failed">{error}</Alert>
      </div>
    )
  }

  return (
    <div className="page page--with-header">
      <PageHeader
        title="Reports Overview"
        subtitle="Executive dashboard with key metrics and analytics for Olympiad Learning Academy."
        backTo="/admin/dashboard"
      />

      <div className="page__body">
        {/* Stat Cards Grid */}
        <div className="stats-grid">
          {statCards.map((card) => (
            <StatCard key={card.title} card={card} />
          ))}
        </div>

        {/* Charts Row */}
        <div className="reports-grid">
          <ChartCard
            title="Students by Status"
            chartType="pie"
            data={studentsByStatus}
          />
          <ChartCard
            title="Content Distribution"
            chartType="bar"
            data={itemsByCategory}
          />
          <ChartCard
            title="Monthly Activity"
            chartType="line"
            data={monthlyData}
          />
        </div>

        {/* Recent Activity */}
        <div className="recent-activity-card">
          <h3 className="section-title">Recent Activity</h3>
          <div className="activity-list">
            {users.slice(0, 5).map((user) => (
              <div className="activity-item" key={user.id}>
                <div className="activity-avatar">
                  <User size={20} strokeWidth={2} />
                </div>
                <div className="activity-info">
                  <div className="activity-name">{user.firstName} {user.lastName}</div>
                  <div className="activity-email">{user.email}</div>
                  <div className={`activity-status ${user.status === 'ACTIVE' ? 'active' : 'inactive'}`}>
                    {user.status}
                  </div>
                </div>
                <div className="activity-time">{new Date(user.createdAt).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Stat card component */
function StatCard({ card }: { card: StatCard }) {
  return (
    <Card className="stat-card">
      <div className="stat-card-content">
        <div className="stat-icon" style={{ color: card.color }}>
          {card.icon}
        </div>
        <div className="stat-info">
          <div className="stat-value">{card.value}</div>
          <div className="stat-title">{card.title}</div>
          <div className={`stat-change ${card.changeType}`}>{card.change}</div>
        </div>
      </div>
    </Card>
  )
}

/** Chart card component */
function ChartCard({ title, chartType, data }: { title: string; chartType: 'pie' | 'bar' | 'line'; data: ChartData[] }) {
  const maxValue = Math.max(...data.map((d) => d.value))
  const total = data.reduce((sum, d) => sum + d.value, 0)

  return (
    <Card className="chart-card">
      <div className="chart-card-header">
        <h3 className="chart-title">{title}</h3>
      </div>
      <div className="chart-container">
        {chartType === 'pie' ? (
          <PieChart data={data} total={total} />
        ) : chartType === 'bar' ? (
          <BarChart data={data} maxValue={maxValue} />
        ) : (
          <LineChart data={data} maxValue={maxValue} />
        )}
      </div>
      <div className="chart-legend">
        {data.map((item) => (
          <div className="legend-item" key={item.name}>
            <span className="legend-color" style={{ backgroundColor: getColor(item.name) }} />
            <span className="legend-label">{item.name}</span>
            <span className="legend-value">{item.value}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

/** Pie chart SVG */
function PieChart({ data, total }: { data: ChartData[]; total: number }) {
  const cx = 100
  const cy = 100
  const r = 70
  let startAngle = 0
  const slices = data.map((item) => {
    const sliceAngle = (item.value / total) * 360
    const endAngle = startAngle + sliceAngle
    const x1 = cx + r * Math.cos((startAngle * Math.PI) / 180)
    const y1 = cy + r * Math.sin((startAngle * Math.PI) / 180)
    const x2 = cx + r * Math.cos((endAngle * Math.PI) / 180)
    const y2 = cy + r * Math.sin((endAngle * Math.PI) / 180)
    const largeArcFlag = sliceAngle > 180 ? 1 : 0
    const d = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${largeArcFlag} 1 ${x2},${y2} Z`
    startAngle = endAngle
    return { d, color: getColor(item.name), label: item.name, value: item.value }
  })

  return (
    <svg width={200} height={200} viewBox="0 0 200 200">
      {slices.map((slice, i) => (
        <path
          key={i}
          d={slice.d}
          fill={slice.color}
          className="slice"
        />
      ))}
    </svg>
  )
}

/** Bar chart SVG */
function BarChart({ data, maxValue }: { data: ChartData[]; maxValue: number }) {
  const width = 280
  const height = 160
  const barWidth = 30
  const gap = 15
  const startX = 30
  const startY = 120

  return (
    <svg width={width} height={height}>
      {data.map((item, i) => {
        const barHeight = (item.value / maxValue) * 80
        const x = startX + i * (barWidth + gap)
        const y = startY - barHeight
        return (
          <g key={i}>
            <rect x={x} y={y} width={barWidth} height={barHeight} fill={getColor(item.name)} />
            <text x={x + barWidth / 2} y={startY + 15} textAnchor="middle" fontSize="10" fill="#64748b">
              {item.name}
            </text>
            <text x={x + barWidth / 2} y={y - 5} textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
              {item.value}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** Line chart SVG */
function LineChart({ data, maxValue }: { data: ChartData[]; maxValue: number }) {
  const width = 280
  const height = 160
  const startX = 40
  const startY = 120
  const endX = 260
  const stepX = (endX - startX) / (data.length - 1)

  const points = data
    .map((item, i) => {
      const y = startY - (item.value / maxValue) * 100
      const x = startX + i * stepX
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg width={width} height={height}>
      <defs>
        <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0284c7" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <path
        d={`M${points}`}
        fill="none"
        stroke="url(#lineGradient)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {data.map((item, i) => {
        const y = startY - (item.value / maxValue) * 100
        const x = startX + i * stepX
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={4}
            fill="#0284c7"
            stroke="white"
            strokeWidth="2"
          />
        )
      })}
    </svg>
  )
}

/** Color helper */
function getColor(name: string): string {
  const colors: Record<string, string> = {
    Dashboard: '#0284c7',
    Foundation: '#4f46e5',
    Content: '#059669',
    Curriculum: '#7c3aed',
    Teaching: '#db2777',
    Administration: '#0891b2',
    Programs: '#0284c7',
    Grades: '#059669',
    Subjects: '#7c3aed',
    Topics: '#db2777',
    Subtopics: '#0891b2',
    Curriculums: '#f59e0b',
    Active: '#059669',
    Inactive: '#94a3b8',
    Jan: '#0284c7',
    Feb: '#059669',
    Mar: '#7c3aed',
    Apr: '#db2777',
    May: '#0891b2',
    Jun: '#f59e0b',
  }
  return colors[name] || '#64748b'
}
