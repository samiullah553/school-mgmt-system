import { useEffect, useMemo, useState } from 'react'
import { fetchClasses, fetchStudents } from './studentApi.js'
import { fetchTeachers } from './teacherApi.js'
import { fetchFinanceRecords, financeRequest } from './financeApi.js'

const tabs = [
  { id: 'overview', label: 'Overview', icon: 'ti-layout-dashboard' },
  { id: 'invoices', label: 'Invoices', icon: 'ti-file-invoice' },
  { id: 'schedules', label: 'Fee schedules', icon: 'ti-calendar-dollar' },
  { id: 'payments', label: 'Payments', icon: 'ti-cash' },
  { id: 'expenses', label: 'Expenses', icon: 'ti-receipt' },
  { id: 'payroll', label: 'Payroll', icon: 'ti-users' },
  { id: 'adjustments', label: 'Aid & refunds', icon: 'ti-adjustments' },
]

const initialData = {
  invoices: [], payments: [], schedules: [], expenses: [], payrolls: [], refunds: [], scholarships: [],
  daily: { total: 0, count: 0 }, monthly: { total: 0, count: 0 }, payrollDue: { total: 0, count: 0 }, profit: { profit: 0 },
}

function idOf(record) {
  return String(record?._id || record?.id || record || '')
}

function amountOf(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

function formatMoney(value) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(amountOf(value))
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function studentName(record, students) {
  const source = record?.studentId && typeof record.studentId === 'object'
    ? record.studentId
    : students.find((student) => idOf(student) === idOf(record?.studentId))
  return [source?.fname, source?.lname].filter(Boolean).join(' ') || 'Student record unavailable'
}

function teacherName(record, teachers) {
  const source = record?.teacherId && typeof record.teacherId === 'object'
    ? record.teacherId
    : teachers.find((teacher) => idOf(teacher) === idOf(record?.teacherId))
  return [source?.fname, source?.lname].filter(Boolean).join(' ') || 'Teacher record unavailable'
}

function dateInput(value = new Date()) {
  return new Date(value).toISOString().slice(0, 10)
}

function csvCell(value) {
  const text = String(value ?? '')
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safeText.replaceAll('"', '""')}"`
}

function downloadCsv(rows, filename) {
  if (!rows.length) return
  const columns = Object.keys(rows[0])
  const contents = [columns, ...rows.map((row) => columns.map((column) => row[column]))]
    .map((row) => row.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${contents}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function useFinanceData() {
  const [data, setData] = useState(initialData)
  const [students, setStudents] = useState([])
  const [classes, setClasses] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    async function load() {
      try {
        const [finance, classRecords, teacherRecords, firstPage] = await Promise.all([
          fetchFinanceRecords({ signal: controller.signal }),
          fetchClasses({ signal: controller.signal }),
          fetchTeachers({ signal: controller.signal }),
          fetchStudents({ page: 1, limit: 200, signal: controller.signal }),
        ])
        const allStudents = [...firstPage.students]
        for (let page = 2; page <= firstPage.totalPages; page += 1) {
          const result = await fetchStudents({ page, limit: 200, signal: controller.signal })
          allStudents.push(...result.students)
        }
        if (controller.signal.aborted) return
        setData({ ...initialData, ...finance })
        setStudents(allStudents)
        setClasses(classRecords)
        setTeachers(teacherRecords)
      } catch (requestError) {
        if (!controller.signal.aborted && requestError.name !== 'AbortError') setError(requestError.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    load()
    return () => controller.abort()
  }, [reload])

  return { data, students, classes, teachers, loading, error, refresh: () => setReload((value) => value + 1) }
}

function FinanceForm({ action, data, students, classes, teachers, initialInvoiceId = '', onClose, onSaved }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [targetType, setTargetType] = useState('student')
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(initialInvoiceId)
  const [paymentAmount, setPaymentAmount] = useState(() => {
    const invoice = data.invoices.find((record) => idOf(record) === initialInvoiceId)
    return invoice ? String(Math.max(amountOf(invoice.amountDue) - amountOf(invoice.amountPaid), 0)) : ''
  })
  const invoices = data.invoices.filter((invoice) => !['Paid', 'Cancelled'].includes(invoice.status) && amountOf(invoice.amountDue) > amountOf(invoice.amountPaid))
  const selectedInvoice = invoices.find((invoice) => idOf(invoice) === selectedInvoiceId)
  const selectedBalance = selectedInvoice
    ? Math.max(amountOf(selectedInvoice.amountDue) - amountOf(selectedInvoice.amountPaid), 0)
    : 0

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    const amount = Number(values.amount)
    let path
    let payload
    let method = 'POST'

    if (action === 'invoice') {
      path = '/fees/invoices'
      payload = { studentId: values.studentId, items: [{ name: values.item.trim(), amount }], amountDue: amount, dueDate: values.dueDate }
    } else if (action === 'schedule') {
      path = '/fees/schedules'
      payload = {
        [targetType === 'student' ? 'studentId' : 'classId']: values.targetId,
        items: [{ name: values.item.trim(), amount }],
        dueDate: values.dueDate,
        frequency: values.frequency,
        category: values.category,
        isRecurring: values.frequency !== 'One-time',
        recurrenceEndDate: values.recurrenceEndDate || undefined,
      }
    } else if (action === 'payment') {
      if (!selectedInvoice || amount <= 0 || amount > selectedBalance) {
        setError(`Enter an amount between 0.01 and ${selectedBalance.toFixed(2)} for the selected invoice.`)
        setSaving(false)
        return
      }
      path = '/fees/payments'
      payload = { invoiceId: values.invoiceId, amount, method: values.method, gatewayRef: values.reference.trim() }
    } else if (action === 'expense') {
      path = '/fees/expenses'
      payload = { title: values.title.trim(), description: values.description.trim(), category: values.category.trim(), amount, date: values.date, paidTo: values.paidTo.trim() }
    } else if (action === 'payroll') {
      path = '/fees/payrolls'
      payload = { teacherId: values.teacherId, periodStart: values.periodStart, periodEnd: values.periodEnd, amount, notes: values.notes.trim() }
    } else if (action === 'refund') {
      path = '/fees/refunds'
      payload = { studentId: values.studentId, paymentId: values.paymentId || undefined, amount, reason: values.reason.trim(), method: values.method }
    } else {
      path = '/fees/scholarships'
      payload = { studentId: values.studentId, amount, type: values.type.trim(), description: values.description.trim(), startDate: values.startDate, endDate: values.endDate || undefined }
    }

    try {
      await financeRequest(path, method, payload)
      onSaved()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const titles = { invoice: 'Create invoice', schedule: 'Create fee schedule', payment: 'Record payment', expense: 'Record expense', payroll: 'Add payroll entry', refund: 'Issue refund', scholarship: 'Add scholarship' }
  const studentOptions = students.map((student) => <option key={idOf(student)} value={idOf(student)}>{student.fname} {student.lname}{student.roll ? ` · ${student.roll}` : ''}</option>)
  const commonAmount = <label>Amount<input name="amount" type="number" min="0.01" step="0.01" required autoFocus max={action === 'payment' ? selectedBalance : undefined} value={action === 'payment' ? paymentAmount : undefined} onChange={action === 'payment' ? (event) => setPaymentAmount(event.target.value) : undefined} /></label>

  return (
    <div className="finance-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="finance-modal" role="dialog" aria-modal="true" aria-labelledby="finance-modal-title">
        <div className="finance-modal-header"><div><span className="students-eyebrow">FINANCE WORKSPACE</span><h2 id="finance-modal-title">{titles[action]}</h2></div><button type="button" className="finance-icon-button" onClick={onClose} aria-label="Close dialog"><i className="ti ti-x" /></button></div>
        <form className="finance-form" onSubmit={submit}>
          {action === 'invoice' && <><label>Student<select name="studentId" required defaultValue=""><option value="" disabled>Select student</option>{studentOptions}</select></label><label>Fee item<input name="item" required placeholder="e.g. Term 1 tuition" /></label>{commonAmount}<label>Due date<input name="dueDate" type="date" defaultValue={dateInput()} required /></label></>}
          {action === 'schedule' && <><div className="finance-form-row"><label>Apply to<select value={targetType} onChange={(event) => setTargetType(event.target.value)}><option value="student">One student</option><option value="class">Entire class</option></select></label><label>{targetType === 'student' ? 'Student' : 'Class'}<select name="targetId" required defaultValue=""><option value="" disabled>Select {targetType}</option>{(targetType === 'student' ? students : classes).map((record) => <option key={idOf(record)} value={idOf(record)}>{targetType === 'student' ? `${record.fname} ${record.lname}` : `${record.name}${record.section ? ` · ${record.section}` : ''}`}</option>)}</select></label></div><label>Fee item<input name="item" required placeholder="e.g. Monthly tuition" /></label><div className="finance-form-row"><label>Category<select name="category" defaultValue="Tuition">{['Admission', 'Tuition', 'Exam', 'Annual', 'Computer', 'Hostel', 'Transport', 'Library', 'Sports', 'Custom'].map((value) => <option key={value}>{value}</option>)}</select></label><label>Frequency<select name="frequency" defaultValue="One-time">{['One-time', 'Monthly', 'Quarterly', 'Half-Yearly', 'Yearly', 'Installments'].map((value) => <option key={value}>{value}</option>)}</select></label></div>{commonAmount}<div className="finance-form-row"><label>First due date<input name="dueDate" type="date" defaultValue={dateInput()} required /></label><label>Recurrence ends<input name="recurrenceEndDate" type="date" /></label></div></>}
          {action === 'payment' && <><label>Invoice<select name="invoiceId" required value={selectedInvoiceId} onChange={(event) => { const invoiceId = event.target.value; setSelectedInvoiceId(invoiceId); const invoice = invoices.find((record) => idOf(record) === invoiceId); setPaymentAmount(invoice ? String(Math.max(amountOf(invoice.amountDue) - amountOf(invoice.amountPaid), 0)) : '') }}><option value="" disabled>Select outstanding invoice</option>{invoices.map((invoice) => <option key={idOf(invoice)} value={idOf(invoice)}>{studentName(invoice, students)} · Balance {formatMoney(amountOf(invoice.amountDue) - amountOf(invoice.amountPaid))}</option>)}</select></label>{selectedInvoice && <small className="finance-payment-balance">Remaining balance: {formatMoney(selectedBalance)}</small>}{commonAmount}<div className="finance-form-row"><label>Method<select name="method" defaultValue="Cash">{['Cash', 'Cheque', 'Card', 'BankTransfer', 'Gateway'].map((value) => <option key={value}>{value}</option>)}</select></label><label>Reference<input name="reference" placeholder="Receipt or transaction ID" /></label></div></>}
          {action === 'expense' && <><label>Expense title<input name="title" required placeholder="e.g. Classroom supplies" /></label><div className="finance-form-row"><label>Category<input name="category" defaultValue="General" required /></label>{commonAmount}</div><div className="finance-form-row"><label>Date<input name="date" type="date" defaultValue={dateInput()} required /></label><label>Paid to<input name="paidTo" placeholder="Vendor or recipient" /></label></div><label>Notes<textarea name="description" rows="3" /></label></>}
          {action === 'payroll' && <><label>Teacher<select name="teacherId" required defaultValue=""><option value="" disabled>Select teacher</option>{teachers.map((teacher) => <option key={idOf(teacher)} value={idOf(teacher)}>{teacher.fname} {teacher.lname}</option>)}</select></label><div className="finance-form-row"><label>Period starts<input name="periodStart" type="date" required /></label><label>Period ends<input name="periodEnd" type="date" required /></label></div>{commonAmount}<label>Notes<textarea name="notes" rows="2" /></label></>}
          {action === 'refund' && <><label>Student<select name="studentId" required defaultValue=""><option value="" disabled>Select student</option>{studentOptions}</select></label><label>Related payment<select name="paymentId" defaultValue=""><option value="">No linked payment</option>{data.payments.map((payment) => <option key={idOf(payment)} value={idOf(payment)}>{studentName(payment, students)} · {formatMoney(payment.amount)} · {formatDate(payment.paidAt || payment.createdAt)}</option>)}</select></label>{commonAmount}<div className="finance-form-row"><label>Refund method<select name="method" defaultValue="BankTransfer">{['Cash', 'BankTransfer', 'Card', 'Cheque'].map((value) => <option key={value}>{value}</option>)}</select></label><label>Reason<input name="reason" placeholder="Reason for refund" /></label></div></>}
          {action === 'scholarship' && <><label>Student<select name="studentId" required defaultValue=""><option value="" disabled>Select student</option>{studentOptions}</select></label><div className="finance-form-row"><label>Scholarship type<input name="type" placeholder="Merit, need-based..." /></label>{commonAmount}</div><div className="finance-form-row"><label>Starts<input name="startDate" type="date" defaultValue={dateInput()} required /></label><label>Ends<input name="endDate" type="date" /></label></div><label>Description<textarea name="description" rows="3" /></label></>}
          {error && <div className="finance-inline-error" role="alert">{error}</div>}
          <div className="finance-form-actions"><button type="button" className="finance-secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="students-primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save record'}</button></div>
        </form>
      </section>
    </div>
  )
}

function StatusPill({ value }) {
  const status = String(value || 'Pending')
  return <span className={`finance-status status-${status.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{status}</span>
}

export default function FinancePage({ user }) {
  const { data, students, classes, teachers, loading, error, refresh } = useFinanceData()
  const [activeTab, setActiveTab] = useState('overview')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [formAction, setFormAction] = useState('')
  const [formInvoiceId, setFormInvoiceId] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState('')
  const staff = ['admin', 'teacher'].includes(String(user?.role || '').toLowerCase())
  const outstanding = data.invoices.filter((invoice) => !['Paid', 'Cancelled'].includes(invoice.status))
  const outstandingBalance = outstanding.reduce((sum, invoice) => sum + Math.max(amountOf(invoice.amountDue) - amountOf(invoice.amountPaid), 0), 0)
  const collectedAllTime = data.payments.filter((payment) => (payment.status || 'Completed') === 'Completed').reduce((sum, payment) => sum + amountOf(payment.amount), 0)
  const expensesAllTime = data.expenses.reduce((sum, expense) => sum + amountOf(expense.amount), 0)
  const classMap = new Map(classes.map((item) => [idOf(item), `${item.name}${item.section ? ` · ${item.section}` : ''}`]))

  const currentRecords = useMemo(() => {
    const byTab = {
      invoices: data.invoices,
      schedules: data.schedules,
      payments: data.payments,
      expenses: data.expenses,
      payroll: data.payrolls,
      adjustments: [...data.refunds.map((record) => ({ ...record, recordType: 'Refund' })), ...data.scholarships.map((record) => ({ ...record, recordType: 'Scholarship' }))],
    }
    const query = search.trim().toLowerCase()
    return (byTab[activeTab] || []).filter((record) => {
      const text = [
        studentName(record, students), record.title, record.category, record.description,
        record.gatewayRef, record.method, record.type, record.recordType,
        teacherName(record, teachers), record.status, ...(record.items || []).map((item) => item.name),
      ].filter(Boolean).join(' ').toLowerCase()
      return (!query || text.includes(query)) && (!statusFilter || record.status === statusFilter || record.recordType === statusFilter)
    })
  }, [activeTab, data, search, statusFilter, students, teachers])

  async function runAction(id, path, body) {
    setBusyId(id)
    setActionError('')
    try {
      await financeRequest(path, 'POST', body)
      refresh()
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  async function updateInvoiceStatus(invoice, status) {
    setBusyId(idOf(invoice))
    setActionError('')
    try {
      await financeRequest(`/fees/invoices/${idOf(invoice)}/status`, 'PATCH', { status })
      refresh()
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  function exportRows() {
    const rows = currentRecords.map((record) => ({
      Record: activeTab === 'adjustments' ? record.recordType : activeTab,
      Student: studentName(record, students),
      Amount: record.amount ?? record.amountDue ?? record.totalAmount ?? '',
      Status: record.status || '',
      Date: record.dueDate || record.paidAt || record.date || record.periodEnd || record.startDate || '',
      Category: record.category || record.type || '',
    }))
    downloadCsv(rows, `finance-${activeTab}.csv`)
  }

  function openForm(action, invoiceId = '') {
    setActionError('')
    setFormInvoiceId(invoiceId)
    setFormAction(action)
  }

  if (!staff) {
    return <section className="page on react-page finance-page"><div className="finance-access-notice"><i className="ti ti-lock" aria-hidden="true" /><div><strong>Staff access only</strong><p>Finance records are available to teachers and school administrators.</p></div></div></section>
  }

  return (
    <section className="page on react-page finance-page">
      <div className="finance-page-heading">
        <div><span className="students-eyebrow">SCHOOL OPERATIONS</span><h1>Finance &amp; fees</h1><p>Track collections, manage fee plans, and keep school spending in view.</p></div>
        <div className="finance-heading-actions"><button type="button" className="finance-secondary-button" onClick={exportRows} disabled={!currentRecords.length}><i className="ti ti-download" aria-hidden="true" /> Export CSV</button><button type="button" className="students-primary-button" onClick={() => openForm('invoice')}><i className="ti ti-plus" aria-hidden="true" /> New invoice</button></div>
      </div>

      {actionError && <div className="finance-inline-error finance-page-error" role="alert"><span>{actionError}</span><button type="button" onClick={() => setActionError('')} aria-label="Dismiss error"><i className="ti ti-x" /></button></div>}
      {error && <div className="finance-state finance-error" role="alert"><i className="ti ti-alert-circle" aria-hidden="true" /><div><strong>Finance data could not be loaded</strong><p>{error}</p></div><button type="button" className="finance-secondary-button" onClick={refresh}>Try again</button></div>}
      {loading && <div className="finance-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /><span>Loading finance records...</span></div>}

      {!loading && !error && <>
        <div className="finance-metrics" aria-label="Finance summary">
          <article className="finance-metric metric-collection"><span>Collected this month</span><strong>{formatMoney(data.monthly?.total)}</strong><small>{data.monthly?.count || 0} recorded payments</small><i className="ti ti-trending-up" aria-hidden="true" /></article>
          <article className="finance-metric metric-outstanding"><span>Outstanding balance</span><strong>{formatMoney(outstandingBalance)}</strong><small>{outstanding.length} open invoices</small><i className="ti ti-clock-dollar" aria-hidden="true" /></article>
          <article className="finance-metric metric-spending"><span>Total expenses</span><strong>{formatMoney(expensesAllTime)}</strong><small>{data.expenses.length} recorded expenses</small><i className="ti ti-receipt" aria-hidden="true" /></article>
          <article className="finance-metric metric-net"><span>Net position</span><strong>{formatMoney(data.profit?.profit ?? collectedAllTime - expensesAllTime - amountOf(data.payrollDue?.total))}</strong><small>Collected less expenses and payroll</small><i className="ti ti-scale" aria-hidden="true" /></article>
        </div>

        <nav className="finance-tabs" aria-label="Finance sections">
          {tabs.map((tab) => <button key={tab.id} type="button" className={activeTab === tab.id ? 'is-active' : ''} onClick={() => { setActiveTab(tab.id); setSearch(''); setStatusFilter('') }}><i className={`ti ${tab.icon}`} aria-hidden="true" />{tab.label}{tab.id === 'invoices' && outstanding.length > 0 && <span>{outstanding.length}</span>}</button>)}
        </nav>

        {activeTab === 'overview' ? (
          <div className="finance-overview-grid">
            <section className="finance-panel finance-receivables">
              <div className="finance-panel-heading"><div><span className="students-eyebrow">COLLECTIONS</span><h2>Outstanding invoices</h2></div><button type="button" className="finance-text-button" onClick={() => setActiveTab('invoices')}>View all <i className="ti ti-arrow-right" /></button></div>
              {outstanding.slice(0, 6).length ? <div className="finance-compact-list">{outstanding.slice(0, 6).map((invoice) => <div className="finance-compact-row" key={idOf(invoice)}><div className="finance-person-mark">{studentName(invoice, students).split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div className="finance-compact-main"><strong>{studentName(invoice, students)}</strong><span>Due {formatDate(invoice.dueDate)} · {idOf(invoice).slice(-6).toUpperCase()}</span></div><div className="finance-compact-amount"><strong>{formatMoney(Math.max(amountOf(invoice.amountDue) - amountOf(invoice.amountPaid), 0))}</strong><StatusPill value={invoice.status} /></div><button type="button" className="finance-icon-button" title="Record payment" aria-label={`Record payment for ${studentName(invoice, students)}`} onClick={() => openForm('payment', idOf(invoice))}><i className="ti ti-cash" /></button></div>)}</div> : <div className="finance-empty">No outstanding invoices. You are all caught up.</div>}
            </section>
            <section className="finance-panel finance-quick-panel"><div className="finance-panel-heading"><div><span className="students-eyebrow">SHORTCUTS</span><h2>Common actions</h2></div></div><div className="finance-quick-actions"><button type="button" onClick={() => openForm('payment')}><span><i className="ti ti-cash" /></span><strong>Record a payment</strong><small>Apply a payment to an invoice</small><i className="ti ti-arrow-up-right" /></button><button type="button" onClick={() => openForm('schedule')}><span><i className="ti ti-calendar-dollar" /></span><strong>Create fee schedule</strong><small>Set a one-time or recurring fee</small><i className="ti ti-arrow-up-right" /></button><button type="button" onClick={() => openForm('expense')}><span><i className="ti ti-receipt" /></span><strong>Add an expense</strong><small>Log operational spending</small><i className="ti ti-arrow-up-right" /></button><button type="button" onClick={() => openForm('payroll')}><span><i className="ti ti-users" /></span><strong>Add payroll</strong><small>Track salary and payment periods</small><i className="ti ti-arrow-up-right" /></button></div></section>
            <section className="finance-panel finance-recent-panel"><div className="finance-panel-heading"><div><span className="students-eyebrow">LATEST ACTIVITY</span><h2>Recent payments</h2></div><button type="button" className="finance-text-button" onClick={() => setActiveTab('payments')}>Payment history <i className="ti ti-arrow-right" /></button></div>{data.payments.slice(0, 5).length ? <div className="finance-compact-list">{data.payments.slice(0, 5).map((payment) => <div className="finance-compact-row" key={idOf(payment)}><div className="finance-payment-mark"><i className="ti ti-check" /></div><div className="finance-compact-main"><strong>{studentName(payment, students)}</strong><span>{payment.method || 'Payment'} · {formatDate(payment.paidAt || payment.createdAt)}</span></div><strong className="finance-positive-amount">+{formatMoney(payment.amount)}</strong><StatusPill value={payment.status || 'Completed'} /></div>)}</div> : <div className="finance-empty">Payments will appear here when recorded.</div>}</section>
            <section className="finance-panel finance-health-panel"><div className="finance-panel-heading"><div><span className="students-eyebrow">CASH FLOW</span><h2>At a glance</h2></div></div><div className="finance-health-row"><span>Collected today</span><strong>{formatMoney(data.daily?.total)}</strong></div><div className="finance-health-row"><span>Collected this month</span><strong>{formatMoney(data.monthly?.total)}</strong></div><div className="finance-health-row"><span>Payroll pending</span><strong>{formatMoney(data.payrollDue?.total)}</strong></div><div className="finance-health-row"><span>Active fee schedules</span><strong>{data.schedules.filter((record) => record.status === 'Active').length}</strong></div></section>
          </div>
        ) : (
          <section className="finance-panel finance-records-panel">
            <div className="finance-records-heading"><div><span className="students-eyebrow">{tabs.find((tab) => tab.id === activeTab)?.label.toUpperCase()}</span><h2>{tabs.find((tab) => tab.id === activeTab)?.label}</h2><p>{currentRecords.length} {currentRecords.length === 1 ? 'record' : 'records'}</p></div><div className="finance-record-actions">{(activeTab === 'invoices' ? [['invoice', 'New invoice']] : activeTab === 'schedules' ? [['schedule', 'New schedule']] : activeTab === 'payments' ? [['payment', 'Record payment']] : activeTab === 'expenses' ? [['expense', 'Add expense']] : activeTab === 'payroll' ? [['payroll', 'Add payroll']] : [['scholarship', 'Add scholarship'], ['refund', 'Issue refund']]).map(([action, label]) => <button key={action} type="button" className="students-primary-button" onClick={() => openForm(action)}><i className="ti ti-plus" aria-hidden="true" />{label}</button>)}</div></div>
            <div className="finance-filters"><label className="finance-search"><i className="ti ti-search" aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" aria-label="Search finance records" /></label>{['invoices', 'payments', 'payroll', 'adjustments'].includes(activeTab) && <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option value="">All statuses</option>{(activeTab === 'invoices' ? ['Pending', 'Partial', 'Paid', 'Overdue', 'Cancelled'] : activeTab === 'payments' ? ['Completed', 'Pending', 'Failed', 'Reversed'] : activeTab === 'payroll' ? ['Pending', 'Paid'] : ['Refund', 'Scholarship']).map((status) => <option key={status}>{status}</option>)}</select>}<button type="button" className="finance-secondary-button" onClick={exportRows} disabled={!currentRecords.length}><i className="ti ti-download" aria-hidden="true" /> Export</button></div>
            {currentRecords.length ? <div className="finance-table-wrap"><table className="finance-table"><thead><tr>{activeTab === 'invoices' && <><th>Invoice</th><th>Student</th><th>Due date</th><th>Amount</th><th>Balance</th><th>Status</th><th>Actions</th></>}{activeTab === 'schedules' && <><th>Fee</th><th>Applies to</th><th>Frequency</th><th>Next due</th><th>Amount</th><th>Status</th><th>Actions</th></>}{activeTab === 'payments' && <><th>Student</th><th>Date</th><th>Method</th><th>Reference</th><th>Amount</th><th>Status</th></>}{activeTab === 'expenses' && <><th>Expense</th><th>Category</th><th>Date</th><th>Paid to</th><th>Amount</th></>}{activeTab === 'payroll' && <><th>Teacher</th><th>Period</th><th>Amount</th><th>Method</th><th>Status</th><th>Actions</th></>}{activeTab === 'adjustments' && <><th>Type</th><th>Student</th><th>Date</th><th>Details</th><th>Amount</th><th>Status</th></>}</tr></thead><tbody>
              {currentRecords.map((record) => <tr key={`${record.recordType || activeTab}-${idOf(record)}`}>
                {activeTab === 'invoices' && <><td className="finance-id-cell">#{idOf(record).slice(-6).toUpperCase()}</td><td>{studentName(record, students)}</td><td>{formatDate(record.dueDate)}</td><td>{formatMoney(record.amountDue)}</td><td className="finance-balance-cell">{formatMoney(Math.max(amountOf(record.amountDue) - amountOf(record.amountPaid), 0))}</td><td><StatusPill value={record.status} /></td><td className="finance-row-actions"><button type="button" className="finance-row-button" onClick={() => openForm('payment', idOf(record))} disabled={record.status === 'Paid' || record.status === 'Cancelled'}>Pay</button><select aria-label={`Set status for invoice ${idOf(record).slice(-6)}`} value={record.status || 'Pending'} disabled={busyId === idOf(record)} onChange={(event) => updateInvoiceStatus(record, event.target.value)}>{['Pending', 'Partial', 'Paid', 'Overdue', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}</select></td></>}
                {activeTab === 'schedules' && <><td><strong>{record.items?.map((item) => item.name).join(', ') || record.category || 'Fee schedule'}</strong><small className="finance-table-subtext">{record.category || 'Tuition'}</small></td><td>{record.studentId ? studentName(record, students) : classMap.get(idOf(record.classId)) || 'Class'}</td><td>{record.frequency || 'One-time'}</td><td>{formatDate(record.dueDate)}</td><td>{formatMoney(record.totalAmount)}</td><td><StatusPill value={record.status} /></td><td className="finance-row-actions">{record.status === 'Active' && <button type="button" className="finance-row-button" disabled={busyId === idOf(record)} onClick={() => runAction(idOf(record), `/fees/schedules/${idOf(record)}/generate`, {})}>{busyId === idOf(record) ? 'Generating...' : 'Generate'}</button>}</td></>}
                {activeTab === 'payments' && <><td>{studentName(record, students)}</td><td>{formatDate(record.paidAt || record.createdAt)}</td><td>{record.method || '—'}</td><td className="finance-id-cell">{record.gatewayRef || '—'}</td><td className="finance-positive-amount">{formatMoney(record.amount)}</td><td><StatusPill value={record.status || 'Completed'} /></td></>}
                {activeTab === 'expenses' && <><td><strong>{record.title || 'Expense'}</strong><small className="finance-table-subtext">{record.description || '—'}</small></td><td>{record.category || 'General'}</td><td>{formatDate(record.date)}</td><td>{record.paidTo || '—'}</td><td>{formatMoney(record.amount)}</td></>}
                {activeTab === 'payroll' && <><td>{teacherName(record, teachers)}</td><td>{formatDate(record.periodStart)} – {formatDate(record.periodEnd)}</td><td>{formatMoney(record.amount)}</td><td>{record.method || '—'}</td><td><StatusPill value={record.status} /></td><td>{record.status !== 'Paid' && <button type="button" className="finance-row-button" disabled={busyId === idOf(record)} onClick={() => runAction(idOf(record), `/fees/payrolls/${idOf(record)}/pay`, {})}>{busyId === idOf(record) ? 'Saving...' : 'Mark paid'}</button>}</td></>}
                {activeTab === 'adjustments' && <><td><StatusPill value={record.recordType} /></td><td>{studentName(record, students)}</td><td>{formatDate(record.date || record.startDate || record.createdAt)}</td><td>{record.reason || record.type || record.description || '—'}</td><td>{formatMoney(record.amount)}</td><td><StatusPill value={record.status || (record.recordType === 'Refund' ? 'Issued' : 'Active')} /></td></>}
              </tr>)}
            </tbody></table></div> : <div className="finance-empty finance-table-empty"><i className="ti ti-file-off" aria-hidden="true" /><strong>No matching records</strong><span>Try another search or add your first {activeTab === 'adjustments' ? 'scholarship or refund' : tabs.find((tab) => tab.id === activeTab)?.label.toLowerCase()}.</span></div>}
          </section>
        )}
      </>}
      {formAction && <FinanceForm action={formAction} data={data} students={students} classes={classes} teachers={teachers} initialInvoiceId={formInvoiceId} onClose={() => setFormAction('')} onSaved={() => { setFormAction(''); refresh() }} />}
    </section>
  )
}