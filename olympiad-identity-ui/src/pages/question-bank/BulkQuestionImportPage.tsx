import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Plus, Trash2, Clock } from 'lucide-react'

import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { questionApi } from '../../api/questionApi'
import { questionTagApi } from '../../api/questionTagApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import {
  programApi,
  gradeApi,
  subjectApi,
  curriculumApi,
  curriculumTopicApi,
  curriculumSubtopicApi,
} from '../../api/academicCatalogApi'
import type {
  Program,
  Grade,
  Subject,
  CurriculumVersion,
  CurriculumTopic,
  CurriculumSubtopic,
} from '../../types/academicCatalog'

const MAX_FILE_SIZE_MB = 10
const ALLOWED_EXTENSIONS = ['.csv', '.xlsx', '.xls']

type ImportStatus = 'pending' | 'valid' | 'warning' | 'invalid' | 'duplicate' | 'success' | 'failed'

interface BulkImportRow {
  row: number
  program: string
  grade: string
  subject: string
  curriculumVersion: string
  topic: string
  subtopic: string
  questionType: string
  questionText: string
  difficulty: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correctAnswer: string
  explanation: string
  answerExplanation: string
  tags: string
  status: ImportStatus
  errors: string[]
  questionId?: number
  questionVersionId?: number
  submitted: boolean
}

interface BulkImportState {
  rows: BulkImportRow[]
  totalRecords: number
  validRecords: number
  successful: number
  failed: number
  remaining: number
  isSubmitting: boolean
  submitProgress: number
  errorSummary: string[]
}

export function BulkQuestionImportPage() {
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [state, setState] = useState<BulkImportState>({
    rows: [],
    totalRecords: 0,
    validRecords: 0,
    successful: 0,
    failed: 0,
    remaining: 0,
    isSubmitting: false,
    submitProgress: 0,
    errorSummary: [],
  })

  const [catalog, setCatalog] = useState<{
    programs: Program[]
    grades: Grade[]
    subjects: Subject[]
    curriculums: CurriculumVersion[]
    topics: CurriculumTopic[]
    subtopics: CurriculumSubtopic[]
  }>({
    programs: [],
    grades: [],
    subjects: [],
    curriculums: [],
    topics: [],
    subtopics: [],
  })

  const loadCatalog = useCallback(async () => {
    try {
      const [programs, grades, subjects, curriculums, topics, subtopics] =
        await Promise.all([
          programApi.listPrograms(),
          gradeApi.listGrades(),
          subjectApi.listSubjects(),
          curriculumApi.listCurriculums(),
          curriculumTopicApi.listAllCurriculumTopics(),
          curriculumSubtopicApi.listAllCurriculumSubtopics(),
          questionTagApi.list(),
        ])
      setCatalog({
        programs,
        grades,
        subjects,
        curriculums,
        topics,
        subtopics,
      })
    } catch (err: unknown) {
      toast({
        variant: 'error',
        title: 'Failed to load reference data',
        description: err instanceof ApiError ? err.message : 'Could not load catalog data.',
      })
    }
  }, [toast])

  useEffect(() => {
    void loadCatalog()
  }, [loadCatalog])

  const resolveCurriculumSubtopicUuid = useCallback(
    (
      programName: string,
      gradeName: string,
      subjectName: string,
      versionName: string,
      versionNo: string,
      topicName: string,
    ): { uuid: string | null; error: string | null } => {
      const program = catalog.programs.find((p) => p.programName === programName)
      if (!program) {
        return { uuid: null, error: `Program not found: ${programName}` }
      }

      const gradeMatch = catalog.grades.find((g) => g.gradeName === gradeName)
      if (!gradeMatch) {
        return { uuid: null, error: `Grade not found: ${gradeName}` }
      }

      const subjectMatch = catalog.subjects.find((s) => s.subjectName === subjectName)
      if (!subjectMatch) {
        return { uuid: null, error: `Subject not found: ${subjectName}` }
      }

      const curriculum = catalog.curriculums.find(
        (c) =>
          c.programId === program.id &&
          c.gradeId === gradeMatch.id &&
          c.subjectId === subjectMatch.id &&
          c.versionName === versionName &&
          c.versionNo === versionNo,
      )
      if (!curriculum) {
        return { uuid: null, error: `Curriculum version not found: ${versionName} (${versionNo})` }
      }

      const topicMatch = catalog.topics.find(
        (t) => t.curriculumVersionId === curriculum.id,
      )
      if (!topicMatch) {
        return { uuid: null, error: `No topic found under curriculum version: ${versionName}` }
      }

      const subtopicMatch = catalog.subtopics.find(
        (s) => s.curriculumTopicId === topicMatch.id,
      )
      if (!subtopicMatch) {
        return { uuid: null, error: `No subtopic found under topic for: ${topicName}` }
      }

      return { uuid: subtopicMatch.id, error: null }
    },
    [catalog],
  )

  const handleDownloadTemplate = useCallback(() => {
    const headers = [
      'Program',
      'Grade',
      'Subject',
      'Curriculum Version',
      'Curriculum Version No',
      'Topic',
      'Subtopic',
      'Question Type',
      'Question Text',
      'Difficulty',
      'Option A',
      'Option B',
      'Option C',
      'Option D',
      'Correct Answer',
      'Explanation',
      'Answer Explanation',
      'Tags',
    ]
    const sampleRow = [
      'International Mathematics Olympiad',
      'Grade 9',
      'Mathematics',
      'IMO Grade 9 Mathematics',
      '1.0',
      'Algebra',
      'Quadratic Equations',
      'MCQ',
      'What is 2 + 2?',
      'EASY',
      '3',
      '4',
      '5',
      '6',
      '4',
      'Basic addition',
      '4 is the correct answer',
      'math,algebra',
    ]
    const csvContent = [headers.join(','), sampleRow.join(',')].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', 'question-bank-import-template.csv')
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [])

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const ext = '.' + file.name.split('.').pop()?.toLowerCase()
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        toast({
          variant: 'error',
          title: 'Invalid file type',
          description: `Allowed file types: ${ALLOWED_EXTENSIONS.join(', ')}`,
        })
        return
      }

      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        toast({
          variant: 'error',
          title: 'File too large',
          description: `Maximum file size is ${MAX_FILE_SIZE_MB} MB.`,
        })
        return
      }

      const reader = new FileReader()
      reader.onload = (event) => {
        const text = event.target?.result as string
        const lines = text.split('\n').filter((line) => line.trim().length > 0)
        if (lines.length < 2) {
          toast({
            variant: 'error',
            title: 'Empty file',
            description: 'The uploaded file contains no data rows.',
          })
          return
        }

        const headerLine = lines[0]
        if (!headerLine) return
        const headers = headerLine.split(',').map((h) => h.trim().replace(/"/g, ''))

        const rows: BulkImportRow[] = []

        for (let i = 1; i < lines.length; i++) {
          const values = lines[i]!.split(',').map((v) => v.trim().replace(/"/g, ''))
          const rowData: Record<string, string> = {}
          headers.forEach((h, idx) => {
            rowData[h] = values[idx] ?? ''
          })

          const row: BulkImportRow = {
            row: i + 1,
            program: rowData['Program'] ?? '',
            grade: rowData['Grade'] ?? '',
            subject: rowData['Subject'] ?? '',
            curriculumVersion: rowData['Curriculum Version'] ?? '',
            topic: rowData['Topic'] ?? '',
            subtopic: rowData['Subtopic'] ?? '',
            questionType: rowData['Question Type'] ?? '',
            questionText: rowData['Question Text'] ?? '',
            difficulty: rowData['Difficulty'] ?? '',
            optionA: rowData['Option A'] ?? '',
            optionB: rowData['Option B'] ?? '',
            optionC: rowData['Option C'] ?? '',
            optionD: rowData['Option D'] ?? '',
            correctAnswer: rowData['Correct Answer'] ?? '',
            explanation: rowData['Explanation'] ?? '',
            answerExplanation: rowData['Answer Explanation'] ?? '',
            tags: rowData['Tags'] ?? '',
            status: 'pending',
            errors: [],
            submitted: false,
          }

          // Validate mandatory fields
          if (!row.program) row.errors.push('Program is required')
          if (!row.grade) row.errors.push('Grade is required')
          if (!row.subject) row.errors.push('Subject is required')
          if (!row.curriculumVersion) row.errors.push('Curriculum Version is required')
          if (!row.topic) row.errors.push('Topic is required')
          if (!row.subtopic) row.errors.push('Subtopic is required')
          if (!row.questionType) row.errors.push('Question Type is required')
          if (!row.questionText) row.errors.push('Question Text is required')
          if (!row.difficulty) row.errors.push('Difficulty is required')

          // Validate question type
          if (row.questionType && !['MCQ', 'SHORT_ANSWER', 'ESSAY', 'TRUE_FALSE'].includes(row.questionType)) {
            row.errors.push(`Invalid question type: ${row.questionType}`)
          }

          // Validate difficulty
          if (row.difficulty && !['EASY', 'MEDIUM', 'HARD'].includes(row.difficulty)) {
            row.errors.push(`Invalid difficulty: ${row.difficulty}`)
          }

          // Resolve curriculum mapping
          const curriculumError = row.errors.find((e) =>
            e.includes('Program') || e.includes('Grade') || e.includes('Subject') || e.includes('Curriculum Version') || e.includes('Topic') || e.includes('Subtopic'),
          )
          if (!curriculumError) {
            const { uuid, error } = resolveCurriculumSubtopicUuid(
              row.program,
              row.grade,
              row.subject,
              row.curriculumVersion,
              rowData['Curriculum Version No'] ?? '',
              row.topic,
            )
            if (!uuid || error) {
              row.errors.push(error ?? 'Curriculum resolution failed')
            }
          }

          // Check for duplicate question text within the import
          const isDuplicate = rows.some((r) => r.questionText === row.questionText)
          if (isDuplicate) {
            row.status = 'duplicate'
            row.errors.push('Duplicate question text within import')
          }

          if (row.errors.length > 0 && row.status !== 'duplicate') {
            row.status = 'invalid'
          } else {
            row.status = 'valid'
          }

          rows.push(row)
        }

        const validRecords = rows.filter((r) => r.status === 'valid').length

        setState({
          rows,
          totalRecords: rows.length,
          validRecords,
          successful: 0,
          failed: 0,
          remaining: rows.length,
          isSubmitting: false,
          submitProgress: 0,
          errorSummary: [],
        })
      }
      reader.readAsText(file)
    },
    [resolveCurriculumSubtopicUuid, toast],
  )

  const handleSubmitAll = useCallback(async () => {
    const validRows = state.rows.filter((r) => r.status === 'valid' && !r.submitted)
    if (validRows.length === 0) {
      toast({
        variant: 'error',
        title: 'No valid questions to submit',
        description: 'Please correct invalid rows before submitting.',
      })
      return
    }

    setState((prev) => ({
      ...prev,
      isSubmitting: true,
      submitProgress: 0,
      errorSummary: [],
    }))

    let successful = 0
    let failed = 0
    const errorSummary: string[] = []
    const newRows = [...state.rows]

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i]
      if (!row) continue
      const rowIndex = newRows.findIndex((r) => r.row === row.row)
      if (rowIndex < 0) continue

      const { uuid, error } = resolveCurriculumSubtopicUuid(
        row.program,
        row.grade,
        row.subject,
        row.curriculumVersion,
        '',
        row.topic,
      )

      if (!uuid || error) {
        const targetRow = newRows[rowIndex]!
        targetRow.status = 'failed'
        targetRow.errors = [error ?? 'Curriculum resolution failed']
        targetRow.submitted = true
        failed += 1
        errorSummary.push(`Row ${row.row}: ${error ?? 'Curriculum resolution failed'}`)
        setState((prev) => ({
          ...prev,
          rows: newRows,
          submitProgress: Math.round(((i + 1) / validRows.length) * 100),
          successful,
          failed,
          remaining: validRows.length - successful - failed,
          errorSummary,
        }))
        continue
      }

      const options = [row.optionA, row.optionB, row.optionC, row.optionD].filter(Boolean)
      const correctOptionIndex = options.findIndex((o) => o === row.correctAnswer)
      const answerData = correctOptionIndex >= 0 ? options[correctOptionIndex] : row.correctAnswer

      try {
        const created = await questionApi.createQuestion({
          questionType: row.questionType,
          curriculumSubtopicIds: [uuid],
          questionText: row.questionText,
          difficulty: row.difficulty,
          explanation: row.explanation ?? undefined,
          options: options.map((opt, idx) => ({
            optionText: opt,
            displayOrder: idx + 1,
          })),
          answerData,
          answerExplanation: row.answerExplanation ?? undefined,
          tagIds: [],
        })

        const targetRow = newRows[rowIndex]!
        targetRow.status = 'success'
        targetRow.questionId = created.questionId ? parseInt(created.questionId, 10) : undefined
        targetRow.questionVersionId = created.questionVersionId ? parseInt(created.questionVersionId, 10) : undefined
        targetRow.submitted = true
        successful += 1
      } catch (err: unknown) {
        const msg = err instanceof ApiError ? err.message : 'Submission failed'
        const targetRow = newRows[rowIndex]!
        targetRow.status = 'failed'
        targetRow.errors = [msg]
        targetRow.submitted = true
        failed += 1
        errorSummary.push(`Row ${row.row}: ${msg}`)
      }

      setState((prev) => ({
        ...prev,
        rows: newRows,
        submitProgress: Math.round(((i + 1) / validRows.length) * 100),
        successful,
        failed,
        remaining: validRows.length - successful - failed,
        errorSummary,
      }))
    }

    setState((prev) => ({
      ...prev,
      isSubmitting: false,
      submitProgress: 100,
    }))

    toast({
      variant: failed === 0 ? 'success' : 'warning',
      title: 'Bulk import completed',
      description: `${successful} question(s) created, ${failed} failed.`,
    })
  }, [state.rows, resolveCurriculumSubtopicUuid, toast])

  const handleRetryRow = useCallback((rowIndex: number) => {
    const row = state.rows[rowIndex]
    if (!row || row.status !== 'failed') return

    setState((prev) => {
      const rows = [...prev.rows]
      if (rows[rowIndex]) {
        rows[rowIndex] = {
          ...rows[rowIndex],
          status: 'pending',
          errors: [],
          submitted: false,
        }
      }
      return {
        ...prev,
        rows,
      }
    })
  }, [state.rows])

  const StatusLabel: Record<ImportStatus, string> = {
    pending: 'Pending',
    valid: 'Valid',
    warning: 'Warning',
    invalid: 'Invalid',
    duplicate: 'Duplicate',
    success: 'Success',
    failed: 'Failed',
  }

  return (
    <div className="page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Question Bank' },
          { label: 'Bulk Question Import' },
        ]}
      />

      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Bulk Question Import</h1>
        </div>
        <div className="card__actions">
          <Link className="button button--ghost" to="/admin/question-bank">
            Cancel
          </Link>
        </div>
      </header>

      <section className="card" aria-labelledby="bulk-import-heading">
        <h2 className="card__title" id="bulk-import-heading">Import Method</h2>

        <div className="form-grid">
          <div className="form-section" style={{ flex: 1 }}>
            <div className="import-card">
              <h3>Excel / CSV Upload</h3>
              <p className="card__text">
                Download the template, fill in your questions, and upload the file.
              </p>
              <div className="card__actions">
                <button
                  className="button button--ghost button--small"
                  type="button"
                  onClick={handleDownloadTemplate}
                  disabled={state.isSubmitting}
                >
                  <Download size={14} strokeWidth={2} />
                  {' '}Download Template
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ALLOWED_EXTENSIONS.join(',')}
                  onChange={handleFileChange}
                  disabled={state.isSubmitting}
                  className="sr-only"
                />
                <button
                  className="button button--primary button--small"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={state.isSubmitting}
                >
                  <Plus size={14} strokeWidth={2} />
                  {' '}Upload File
                </button>
              </div>
            </div>
          </div>
          <div className="form-section" style={{ flex: 1 }}>
            <div className="import-card">
              <h3>Manual Bulk Entry</h3>
              <p className="card__text">
                Add multiple questions using the repeatable editor.
              </p>
              <Alert variant="info" title="Coming soon">
                Manual bulk entry will be available in the next release. Use the
                CSV upload method for now.
              </Alert>
            </div>
          </div>
        </div>
      </section>

      {state.rows.length > 0 ? (
        <>
          <section className="card" aria-labelledby="import-summary-heading">
            <h2 className="card__title" id="import-summary-heading">
              Import Summary
            </h2>
            <div className="form-grid">
              <div className="form-section">
                <div className="stat-card">
                  <div className="stat-value">{state.totalRecords}</div>
                  <div className="stat-label">Total Records</div>
                </div>
              </div>
              <div className="form-section">
                <div className="stat-card">
                  <div className="stat-value">{state.validRecords}</div>
                  <div className="stat-label">Valid Records</div>
                </div>
              </div>
              <div className="form-section">
                <div className="stat-card">
                  <div className="stat-value">{state.successful}</div>
                  <div className="stat-label">Successful</div>
                </div>
              </div>
              <div className="form-section">
                <div className="stat-card">
                  <div className="stat-value">{state.failed}</div>
                  <div className="stat-label">Failed</div>
                </div>
              </div>
              <div className="form-section">
                <div className="stat-card">
                  <div className="stat-value">{state.remaining}</div>
                  <div className="stat-label">Remaining</div>
                </div>
              </div>
            </div>

            {state.errorSummary.length > 0 && (
              <div className="form-section">
                <Alert variant="error" title="Import Errors">
                  <ul>
                    {state.errorSummary.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </Alert>
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="import-validation-heading">
            <h2 className="card__title" id="import-validation-heading">
              Import Validation Table
            </h2>
            <p className="card__text">
              Review each row. Invalid rows must be corrected before submission.
            </p>

            <div className="table-wrapper">
              <table className="table">
                <caption className="sr-only">
                  Import validation results
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Row</th>
                    <th scope="col">Question</th>
                    <th scope="col">Curriculum</th>
                    <th scope="col">Validation</th>
                    <th scope="col">Errors</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {state.rows.map((row, idx) => (
                    <tr key={row.row}>
                      <td className="detail-list__mono">#{row.row}</td>
                      <td>{row.questionText}</td>
                      <td>
                        {row.program} / {row.grade} / {row.subject} /{' '}
                        {row.curriculumVersion} / {row.topic} / {row.subtopic}
                      </td>
                      <td>
                        <span
                          className={`badge badge--${row.status}`}
                        >
                          {StatusLabel[row.status]}
                        </span>
                      </td>
                      <td>{row.errors.length > 0 ? row.errors.join('; ') : '—'}</td>
                      <td className="card__actions">
                        {row.status === 'invalid' && !row.submitted ? (
                          <>
                            <button
                              className="button button--ghost button--small"
                              type="button"
                              onClick={() => {
                                const corrected = window.prompt('Correct question text:', row.questionText)
                                if (corrected !== null) {
                                  // Mark as pending for re-validation
                                  setState((prev) => {
                                    const rows = [...prev.rows]
                                    const r = rows.find((x) => x.row === row.row)
                                    if (r) {
                                      r.questionText = corrected
                                      r.status = 'pending'
                                      r.errors = []
                                    }
                                    return { ...prev, rows }
                                  })
                                }
                              }}
                              disabled={state.isSubmitting}
                            >
                              Edit
                            </button>
                            <button
                              className="button button--ghost button--small"
                              type="button"
                              onClick={() => {
                                setState((prev) => {
                                  const rows = prev.rows.filter((_, i) => i !== idx)
                                  return {
                                    ...prev,
                                    rows,
                                    totalRecords: rows.length,
                                    validRecords: rows.filter((r) => r.status === 'valid').length,
                                    remaining: rows.length,
                                  }
                                })
                              }}
                              disabled={state.isSubmitting}
                            >
                              <Trash2 size={14} strokeWidth={2} />
                            </button>
                          </>
                        ) : row.status === 'failed' ? (
                          <button
                            className="button button--ghost button--small"
                            type="button"
                            onClick={() => handleRetryRow(idx)}
                            disabled={state.isSubmitting}
                          >
                            <Clock size={14} strokeWidth={2} />
                            {' '}Retry
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card__actions">
              <button
                className="button button--primary"
                type="button"
                onClick={handleSubmitAll}
                disabled={
                  state.isSubmitting ||
                  state.validRecords === 0 ||
                  state.rows.every((r) => r.submitted)
                }
              >
                {state.isSubmitting
                  ? `Submitting… ${state.submitProgress}%`
                  : 'Submit Valid Questions'}
              </button>
            </div>
          </section>
        </>
      ) : null}

      {state.rows.length === 0 && !state.isSubmitting && (
        <EmptyState
          title="No import data"
          description={
            'Upload a CSV file to begin bulk import. Download the template first, then fill in your questions.'
          }
          action={
            <button
              className="button button--primary button--small"
              type="button"
              onClick={handleDownloadTemplate}
            >
              <Download size={14} strokeWidth={2} />
              {' '}Download Template
            </button>
          }
        />
      )}
    </div>
  )
}
