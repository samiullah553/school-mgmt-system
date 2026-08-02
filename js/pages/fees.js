// pages/fees.js
// Finance advanced UI: invoices modal, invoice view, and payment recording.

function getStudentById(id) {
  return DB.students.find(s => s._id === id || s.id === id);
}

function getStudentSnapshot(record) {
  if (!record) return null;
  if (record.studentId && typeof record.studentId === 'object') return record.studentId;
  return getStudentById(record.studentId);
}

function getStudentDisplayName(record) {
  const student = getStudentSnapshot(record);
  if (!student) return '—';
  return `${student.fname || ''} ${student.lname || ''}`.trim() || 'Student';
}

function getStudentClassDisplay(record) {
  const student = getStudentSnapshot(record);
  if (!student) return '—';
  const classId = student.classId || student.class || '';
  if (!classId) return '—';
  const cls = (DB.classes || []).find(c => (c._id || c.id) === classId);
  if (!cls) return '—';
  return `${cls.name}${cls.section ? `-${cls.section}` : ''}`;
}

function setModalBody(modal, html) {
  const host = modal && modal.querySelector && modal.querySelector('.md > div:last-child');
  if (host) host.innerHTML = html;
}

function filterInvoiceList(invoices, filters = {}) {
  const search = (filters.search || '').toLowerCase().trim();
  const studentId = filters.studentId || '';
  const classId = filters.classId || '';
  const status = filters.status || '';
  const dateFrom = filters.dateFrom || '';
  const dateTo = filters.dateTo || '';
  return (invoices || []).filter(inv => {
    const student = getStudentSnapshot(inv);
    const studentName = getStudentDisplayName(inv).toLowerCase();
    const className = getStudentClassDisplay(inv).toLowerCase();
    const invoiceId = (inv._id || '').toLowerCase();
    const itemText = (inv.items || []).map(it => (it.name || '')).join(' ').toLowerCase();
    const matchesSearch = !search || [studentName, className, invoiceId, itemText].some(text => text.includes(search));
    const matchesStudent = !studentId || (student && ((student._id || student.id) === studentId));
    const matchesClass = !classId || (student && ((student.classId || student.class) === classId));
    const matchesStatus = !status || (inv.status || 'Pending') === status;
    const dueDate = inv.dueDate ? new Date(inv.dueDate) : null;
    const from = dateFrom ? new Date(dateFrom) : null;
    const to = dateTo ? new Date(dateTo) : null;
    const matchesDate = (!from || !dueDate || dueDate >= from) && (!to || !dueDate || dueDate <= to);
    return matchesSearch && matchesStudent && matchesClass && matchesStatus && matchesDate;
  });
}

function filterPaymentList(payments, filters = {}) {
  const search = (filters.search || '').toLowerCase().trim();
  const studentId = filters.studentId || '';
  const classId = filters.classId || '';
  const status = filters.status || '';
  const dateFrom = filters.dateFrom || '';
  const dateTo = filters.dateTo || '';
  return (payments || []).filter(payment => {
    const student = getStudentSnapshot(payment);
    const studentName = getStudentDisplayName(payment).toLowerCase();
    const className = getStudentClassDisplay(payment).toLowerCase();
    const ref = `${payment.gatewayRef || ''} ${payment.method || ''}`.toLowerCase();
    const matchesSearch = !search || [studentName, className, ref, (payment._id || '').toLowerCase()].some(text => text.includes(search));
    const matchesStudent = !studentId || (student && ((student._id || student.id) === studentId));
    const matchesClass = !classId || (student && ((student.classId || student.class) === classId));
    const matchesStatus = !status || (payment.status || 'Completed') === status;
    const paidAt = payment.paidAt || payment.createdAt || payment.createdAt || null;
    const date = paidAt ? new Date(paidAt) : null;
    const from = dateFrom ? new Date(dateFrom) : null;
    const to = dateTo ? new Date(dateTo) : null;
    const matchesDate = (!from || !date || date >= from) && (!to || !date || date <= to);
    return matchesSearch && matchesStudent && matchesClass && matchesStatus && matchesDate;
  });
}

function filterExpenseList(expenses, filters = {}) {
  const search = (filters.search || '').toLowerCase().trim();
  const category = filters.category || '';
  const dateFrom = filters.dateFrom || '';
  const dateTo = filters.dateTo || '';
  return (expenses || []).filter(exp => {
    const text = `${exp.title || ''} ${exp.category || ''} ${exp.paidTo || ''} ${exp.description || ''}`.toLowerCase();
    const matchesSearch = !search || text.includes(search);
    const matchesCategory = !category || (exp.category || 'General') === category;
    const date = exp.date ? new Date(exp.date) : null;
    const from = dateFrom ? new Date(dateFrom) : null;
    const to = dateTo ? new Date(dateTo) : null;
    const matchesDate = (!from || !date || date >= from) && (!to || !date || date <= to);
    return matchesSearch && matchesCategory && matchesDate;
  });
}

function renderInvoiceFilterBar(filters = {}, target = 'invoices') {
  const studentOptions = (DB.students || []).map(student => `<option value="${student._id || student.id}" ${filters.studentId === (student._id || student.id) ? 'selected' : ''}>${student.fname} ${student.lname}</option>`).join('');
  const classOptions = (DB.classes || []).map(cls => `<option value="${cls._id || cls.id}" ${filters.classId === (cls._id || cls.id) ? 'selected' : ''}>${cls.name}${cls.section ? `-${cls.section}` : ''}</option>`).join('');
  return `
    <div data-finance-filter-form="${target}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:10px;align-items:end">
      <div><label class="fl" style="font-size:11px">Search</label><input data-filter="search" class="fc2" type="text" value="${(filters.search || '').replace(/"/g, '&quot;')}" placeholder="Student / item / invoice"/></div>
      <div><label class="fl" style="font-size:11px">Student</label><select data-filter="student" class="fc2"><option value="">All students</option>${studentOptions}</select></div>
      <div><label class="fl" style="font-size:11px">Class</label><select data-filter="class" class="fc2"><option value="">All classes</option>${classOptions}</select></div>
      <div><label class="fl" style="font-size:11px">Status</label><select data-filter="status" class="fc2"><option value="">All statuses</option><option value="Pending" ${filters.status === 'Pending' ? 'selected' : ''}>Pending</option><option value="Partial" ${filters.status === 'Partial' ? 'selected' : ''}>Partial</option><option value="Paid" ${filters.status === 'Paid' ? 'selected' : ''}>Paid</option><option value="Overdue" ${filters.status === 'Overdue' ? 'selected' : ''}>Overdue</option><option value="Cancelled" ${filters.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option></select></div>
      <div><label class="fl" style="font-size:11px">From</label><input data-filter="date-from" class="fc2" type="date" value="${filters.dateFrom || ''}"/></div>
      <div><label class="fl" style="font-size:11px">To</label><input data-filter="date-to" class="fc2" type="date" value="${filters.dateTo || ''}"/></div>
      <div style="display:flex;gap:6px"><button class="btn btn-g btn-sm" type="button" data-action="apply">Apply</button><button class="btn btn-s btn-sm" type="button" data-action="reset">Reset</button></div>
    </div>
  `;
}

function renderPaymentFilterBar(filters = {}) {
  const studentOptions = (DB.students || []).map(student => `<option value="${student._id || student.id}" ${filters.studentId === (student._id || student.id) ? 'selected' : ''}>${student.fname} ${student.lname}</option>`).join('');
  const classOptions = (DB.classes || []).map(cls => `<option value="${cls._id || cls.id}" ${filters.classId === (cls._id || cls.id) ? 'selected' : ''}>${cls.name}${cls.section ? `-${cls.section}` : ''}</option>`).join('');
  return `
    <div data-finance-filter-form="payments" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:10px;align-items:end">
      <div><label class="fl" style="font-size:11px">Search</label><input data-filter="search" class="fc2" type="text" value="${(filters.search || '').replace(/"/g, '&quot;')}" placeholder="Student / method / ref"/></div>
      <div><label class="fl" style="font-size:11px">Student</label><select data-filter="student" class="fc2"><option value="">All students</option>${studentOptions}</select></div>
      <div><label class="fl" style="font-size:11px">Class</label><select data-filter="class" class="fc2"><option value="">All classes</option>${classOptions}</select></div>
      <div><label class="fl" style="font-size:11px">Status</label><select data-filter="status" class="fc2"><option value="">All statuses</option><option value="Completed" ${filters.status === 'Completed' ? 'selected' : ''}>Completed</option><option value="Pending" ${filters.status === 'Pending' ? 'selected' : ''}>Pending</option><option value="Failed" ${filters.status === 'Failed' ? 'selected' : ''}>Failed</option><option value="Reversed" ${filters.status === 'Reversed' ? 'selected' : ''}>Reversed</option></select></div>
      <div><label class="fl" style="font-size:11px">From</label><input data-filter="date-from" class="fc2" type="date" value="${filters.dateFrom || ''}"/></div>
      <div><label class="fl" style="font-size:11px">To</label><input data-filter="date-to" class="fc2" type="date" value="${filters.dateTo || ''}"/></div>
      <div style="display:flex;gap:6px"><button class="btn btn-g btn-sm" type="button" data-action="apply">Apply</button><button class="btn btn-s btn-sm" type="button" data-action="reset">Reset</button></div>
    </div>
  `;
}

function renderExpenseFilterBar(filters = {}) {
  const categories = Array.from(new Set((DB.expenses || []).map(exp => exp.category || 'General')));
  const categoryOptions = categories.map(cat => `<option value="${cat}" ${filters.category === cat ? 'selected' : ''}>${cat}</option>`).join('');
  return `
    <div data-finance-filter-form="expenses" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px;align-items:end">
      <div><label class="fl" style="font-size:11px">Search</label><input data-filter="search" class="fc2" type="text" value="${(filters.search || '').replace(/"/g, '&quot;')}" placeholder="Title / note / paid to"/></div>
      <div><label class="fl" style="font-size:11px">Category</label><select data-filter="category" class="fc2"><option value="">All categories</option>${categoryOptions}</select></div>
      <div><label class="fl" style="font-size:11px">From</label><input data-filter="date-from" class="fc2" type="date" value="${filters.dateFrom || ''}"/></div>
      <div><label class="fl" style="font-size:11px">To</label><input data-filter="date-to" class="fc2" type="date" value="${filters.dateTo || ''}"/></div>
      <div style="display:flex;gap:6px"><button class="btn btn-g btn-sm" type="button" data-action="apply">Apply</button><button class="btn btn-s btn-sm" type="button" data-action="reset">Reset</button></div>
    </div>
  `;
}

function attachInvoiceFilterHandlers(modal, invoices, title) {
  const form = modal.querySelector('[data-finance-filter-form="invoices"]');
  if (!form) return;
  const refresh = (filters = {}) => {
    const values = {
      search: (form.querySelector('[data-filter="search"]').value || '').trim(),
      studentId: form.querySelector('[data-filter="student"]').value,
      classId: form.querySelector('[data-filter="class"]').value,
      status: form.querySelector('[data-filter="status"]').value,
      dateFrom: form.querySelector('[data-filter="date-from"]').value,
      dateTo: form.querySelector('[data-filter="date-to"]').value,
      ...filters,
    };
    const html = renderInvoicesList(invoices, values, title);
    setModalBody(modal, html);
    attachInvoiceFilterHandlers(modal, invoices, title);
  };
  form.querySelectorAll('[data-filter]').forEach(el => el.addEventListener('change', () => refresh()));
  form.querySelector('[data-filter="search"]').addEventListener('input', () => refresh());
  form.querySelector('[data-action="apply"]').addEventListener('click', () => refresh());
  form.querySelector('[data-action="reset"]').addEventListener('click', () => {
    form.querySelector('[data-filter="search"]').value = '';
    form.querySelector('[data-filter="student"]').value = '';
    form.querySelector('[data-filter="class"]').value = '';
    form.querySelector('[data-filter="status"]').value = '';
    form.querySelector('[data-filter="date-from"]').value = '';
    form.querySelector('[data-filter="date-to"]').value = '';
    refresh();
  });
}

function attachPaymentFilterHandlers(modal, payments) {
  const form = modal.querySelector('[data-finance-filter-form="payments"]');
  if (!form) return;
  const refresh = (filters = {}) => {
    const values = {
      search: (form.querySelector('[data-filter="search"]').value || '').trim(),
      studentId: form.querySelector('[data-filter="student"]').value,
      classId: form.querySelector('[data-filter="class"]').value,
      status: form.querySelector('[data-filter="status"]').value,
      dateFrom: form.querySelector('[data-filter="date-from"]').value,
      dateTo: form.querySelector('[data-filter="date-to"]').value,
      ...filters,
    };
    const html = renderPaymentsList(payments, values);
    setModalBody(modal, html);
    attachPaymentFilterHandlers(modal, payments);
  };
  form.querySelectorAll('[data-filter]').forEach(el => el.addEventListener('change', () => refresh()));
  form.querySelector('[data-filter="search"]').addEventListener('input', () => refresh());
  form.querySelector('[data-action="apply"]').addEventListener('click', () => refresh());
  form.querySelector('[data-action="reset"]').addEventListener('click', () => {
    form.querySelector('[data-filter="search"]').value = '';
    form.querySelector('[data-filter="student"]').value = '';
    form.querySelector('[data-filter="class"]').value = '';
    form.querySelector('[data-filter="status"]').value = '';
    form.querySelector('[data-filter="date-from"]').value = '';
    form.querySelector('[data-filter="date-to"]').value = '';
    refresh();
  });
}

function attachExpenseFilterHandlers(modal, expenses) {
  const form = modal.querySelector('[data-finance-filter-form="expenses"]');
  if (!form) return;
  const refresh = (filters = {}) => {
    const values = {
      search: (form.querySelector('[data-filter="search"]').value || '').trim(),
      category: form.querySelector('[data-filter="category"]').value,
      dateFrom: form.querySelector('[data-filter="date-from"]').value,
      dateTo: form.querySelector('[data-filter="date-to"]').value,
      ...filters,
    };
    const html = renderExpensesList(expenses, values);
    setModalBody(modal, html);
    attachExpenseFilterHandlers(modal, expenses);
  };
  form.querySelectorAll('[data-filter]').forEach(el => el.addEventListener('change', () => refresh()));
  form.querySelector('[data-filter="search"]').addEventListener('input', () => refresh());
  form.querySelector('[data-action="apply"]').addEventListener('click', () => refresh());
  form.querySelector('[data-action="reset"]').addEventListener('click', () => {
    form.querySelector('[data-filter="search"]').value = '';
    form.querySelector('[data-filter="category"]').value = '';
    form.querySelector('[data-filter="date-from"]').value = '';
    form.querySelector('[data-filter="date-to"]').value = '';
    refresh();
  });
}

async function openInvoicesModal() {
  const invoices = await _apiCall('/fees/invoices');
  const modal = createDynamicModal('All Invoices', '<div style="padding:12px">Loading invoices…</div>');
  document.body.appendChild(modal);
  modal.classList.add('open');
  setModalBody(modal, renderInvoicesList(invoices || [], {}, 'All Invoices'));
  attachInvoiceFilterHandlers(modal, invoices || [], 'All Invoices');
}

async function openOutstandingInvoicesModal() {
  const invoices = await _apiCall('/fees/invoices');
  const outstanding = (invoices || []).filter(inv => inv.status !== 'Paid');
  const modal = createDynamicModal('Outstanding Invoices', '<div style="padding:12px">Loading invoices…</div>');
  document.body.appendChild(modal);
  modal.classList.add('open');
  setModalBody(modal, renderInvoicesList(outstanding, {}, 'Outstanding Invoices'));
  attachInvoiceFilterHandlers(modal, outstanding, 'Outstanding Invoices');
}

async function openPaymentsModal() {
  const payments = await _apiCall('/fees/payments');
  const modal = createDynamicModal('Payments', '<div style="padding:12px">Loading payments…</div>');
  document.body.appendChild(modal);
  modal.classList.add('open');
  setModalBody(modal, renderPaymentsList(payments || [], {}));
  attachPaymentFilterHandlers(modal, payments || []);
}

function renderInvoicesList(invoices, filters = {}, title = 'Invoices') {
  const filtered = filterInvoiceList(invoices, filters);
  const filterBar = renderInvoiceFilterBar(filters, 'invoices');
  if (!filtered.length) return `
    <div style="padding:8px">
      ${filterBar}
      <div style="padding:18px;border:1px dashed var(--w10);border-radius:10px;color:var(--w40)">No invoices found for the current filters.</div>
    </div>`;
  return `
    <div style="padding:8px">
      ${filterBar}
      <div style="max-height:60vh;overflow:auto">
        <table class="dt" style="width:100%"><thead><tr><th>Invoice</th><th>Student</th><th>Due</th><th>Amount</th><th>Paid</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${filtered.map(inv=>{
            const st = inv.status || 'Pending';
            const paid = inv.amountPaid || 0;
            const balance = (inv.amountDue || 0) - paid;
            return `<tr>
              <td style="font-weight:600">${inv._id.slice(-6)}</td>
              <td>${getStudentDisplayName(inv)}</td>
              <td>${inv.dueDate? new Date(inv.dueDate).toLocaleDateString():'—'}</td>
              <td style="font-weight:700">${(inv.amountDue||0).toLocaleString()}</td>
              <td style="color:var(--green)">${paid.toLocaleString()}</td>
              <td>
                <select id="inv-status-${inv._id}" class="fc2">
                  ${['Pending','Partial','Paid','Overdue','Cancelled'].map(s=>`<option value="${s}" ${s===st? 'selected':''}>${s}</option>`).join('')}
                </select>
              </td>
              <td><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-g btn-sm" onclick="viewInvoice('${inv._id}')">View</button>
                ${balance > 0 ? `<button class="btn btn-p btn-sm" onclick="quickPayInvoice('${inv._id}')">Pay</button>` : ''}
                ${paid > 0 ? `<button class="btn btn-g btn-sm" onclick="viewInvoiceReceipt('${inv._id}')">Receipt</button>` : ''}
                <button class="btn btn-s btn-sm" onclick="updateInvoiceStatus('${inv._id}')">Update Status</button>
              </div></td>
            </tr>`;
          }).join('')}
        </tbody></table>
      </div>
    </div>
  `;
}

function renderPaymentsList(payments, filters = {}) {
  const filtered = filterPaymentList(payments, filters);
  const filterBar = renderPaymentFilterBar(filters);
  if (!filtered.length) return `
    <div style="padding:8px">
      ${filterBar}
      <div style="padding:18px;border:1px dashed var(--w10);border-radius:10px;color:var(--w40)">No payments found for the current filters.</div>
    </div>`;
  return `
    <div style="padding:8px">
      ${filterBar}
      <div style="max-height:60vh;overflow:auto">
        <table class="dt" style="width:100%"><thead><tr><th>Student</th><th>Amount</th><th>Method</th><th>Reference</th><th>Status</th><th>Date</th></tr></thead><tbody>
          ${filtered.map(payment=>`<tr><td>${getStudentDisplayName(payment)}</td><td>${(payment.amount||0).toLocaleString()}</td><td>${payment.method||'—'}</td><td>${payment.gatewayRef || '—'}</td><td>${payment.status || 'Completed'}</td><td>${payment.paidAt ? new Date(payment.paidAt).toLocaleDateString() : new Date(payment.createdAt || Date.now()).toLocaleDateString()}</td></tr>`).join('')}
        </tbody></table>
      </div>
    </div>
  `;
}

function renderExpensesList(expenses, filters = {}) {
  const filtered = filterExpenseList(expenses, filters);
  const filterBar = renderExpenseFilterBar(filters);
  if (!filtered.length) return `
    <div style="padding:8px">
      ${filterBar}
      <div style="padding:18px;border:1px dashed var(--w10);border-radius:10px;color:var(--w40)">No expenses found for the current filters.</div>
    </div>`;
  return `
    <div style="padding:8px">
      ${filterBar}
      <div style="max-height:62vh;overflow:auto">
        <table class="dt" style="width:100%"><thead><tr><th>Title</th><th>Category</th><th>Amount</th><th>Date</th><th>Paid To</th></tr></thead><tbody>
          ${filtered.map(exp=>`<tr><td>${exp.title}</td><td>${exp.category||'General'}</td><td>${(exp.amount||0).toLocaleString()}</td><td>${exp.date?new Date(exp.date).toLocaleDateString():'—'}</td><td>${exp.paidTo||'—'}</td></tr>`).join('')}
        </tbody></table>
      </div>
    </div>
  `;
}

async function payAnnualFee(studentId) {
  const student = getStudentById(studentId);
  if (!student) {
    toast('Student not found', 'e');
    return;
  }
  const balance = (student.fee || 0) - (student.paid || 0);
  if (balance <= 0) {
    toast('No outstanding annual fee', 's');
    return;
  }

  const payload = {
    studentId: student._id || student.id,
    items: [{ name: 'Annual fee', amount: balance }],
    amountDue: balance,
    dueDate: _today(),
  };
  const invoice = await _apiCall('/fees/invoices', 'POST', payload);
  if (!invoice) return;
  quickPayInvoice(invoice._id, balance);
}

function renderInvoicesList(invoices) {
  if (!invoices || !invoices.length) return `<div style="padding:18px">No invoices found.</div>`;
  return `
    <div style="max-height:60vh;overflow:auto;padding:8px">
      <table class="dt" style="width:100%"><thead><tr><th>Invoice</th><th>Student</th><th>Due</th><th>Amount</th><th>Paid</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>
        ${invoices.map(inv=>{
          const st = inv.status || 'Pending';
          const paid = inv.amountPaid || 0;
          const balance = (inv.amountDue || 0) - paid;
          return `<tr>
            <td style="font-weight:600">${inv._id.slice(-6)}</td>
            <td>${inv.studentId? (inv.studentId.fname? inv.studentId.fname+' '+inv.studentId.lname : inv.studentId) : '—'}</td>
            <td>${inv.dueDate? new Date(inv.dueDate).toLocaleDateString():'—'}</td>
            <td style="font-weight:700">${(inv.amountDue||0).toLocaleString()}</td>
            <td style="color:var(--green)">${paid.toLocaleString()}</td>
            <td>
              <select id="inv-status-${inv._id}" class="fc2">
                ${['Pending','Partial','Paid','Overdue','Cancelled'].map(s=>`<option value="${s}" ${s===st? 'selected':''}>${s}</option>`).join('')}
              </select>
            </td>
            <td><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-g btn-sm" onclick="viewInvoice('${inv._id}')">View</button>
              ${balance > 0 ? `<button class="btn btn-p btn-sm" onclick="quickPayInvoice('${inv._id}')">Pay</button>` : ''}
              ${paid > 0 ? `<button class="btn btn-g btn-sm" onclick="viewInvoiceReceipt('${inv._id}')">Receipt</button>` : ''}
              <button class="btn btn-s btn-sm" onclick="updateInvoiceStatus('${inv._id}')">Update Status</button>
            </div></td>
          </tr>`;
        }).join('')}
      </tbody></table>
    </div>
  `;
}

// Update invoice status via API and refresh list
async function updateInvoiceStatus(invoiceId) {
  const sel = document.getElementById(`inv-status-${invoiceId}`);
  if (!sel) return;
  const status = sel.value;
  const res = await _apiCall(`/fees/invoices/${invoiceId}/status`, 'PATCH', { status });
  if (res) {
    toast('Invoice status updated');
    // refresh DB caches and UI
    await loadStudents();
    if (typeof loadFinanceTotals === 'function') loadFinanceTotals();
    renderFin();
    // if modal open, refresh it
    document.querySelectorAll('.dyn-mo').forEach(m=>m.remove());
    openInvoicesModal();
  }
}

async function viewInvoice(id){
  const inv = await _apiCall(`/fees/invoices/${id}`);
  if(!inv) return;
  const itemsHtml = (inv.items||[]).map(it=>`<div style="display:flex;justify-content:space-between;padding:6px 0"><div>${it.name}</div><div>${(it.amount||0).toLocaleString()}</div></div>`).join('');
  const body = `
    <div style="padding:12px;max-width:640px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div style="font-weight:700;font-size:16px">Invoice ${inv._id.slice(-8)}</div><div>${inv.dueDate? new Date(inv.dueDate).toLocaleDateString():''}</div></div>
      <div style="margin-bottom:8px">${itemsHtml}</div>
      <div style="display:flex;justify-content:space-between;font-weight:700;padding-top:8px;border-top:1px solid var(--w08)"><div>Amount Due</div><div>${(inv.amountDue||0).toLocaleString()}</div></div>
      <div style="margin-top:12px;display:flex;gap:8px"><button class="btn btn-g" onclick="quickPayInvoice('${inv._id}')">Pay Now</button><button class="btn btn-d" onclick="closeDynamicModal(this)">Close</button></div>
    </div>
  `;
  const modal = createDynamicModal('Invoice Details', body);
  document.body.appendChild(modal);
  modal.classList.add('open');
}

function quickPayInvoice(invoiceId, prefillAmount){
  // open a small payment modal (offline/manual) — amount prefilled with balance
  (async ()=>{
    const inv = await _apiCall(`/fees/invoices/${invoiceId}`);
    if(!inv) return;
    const balance = prefillAmount != null ? prefillAmount : ((inv.amountDue||0) - (inv.amountPaid||0));
    const body = `
      <div style="padding:12px;max-width:520px">
        <div style="font-weight:700;margin-bottom:8px">Record Payment — Invoice ${invoiceId.slice(-6)}</div>
        <div class="fi"><label class="fl">Amount</label><input id="qp-amt" class="fc2" type="number" value="${balance}"/></div>
        <div class="fi"><label class="fl">Method</label><select id="qp-mth" class="fc2"><option>Cash</option><option>Bank Transfer</option><option>Card</option><option>Cheque</option></select></div>
        <div class="fi"><label class="fl">Reference</label><input id="qp-ref" class="fc2" type="text"/></div>
        <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-g" onclick="recordInvoicePayment('${invoiceId}')">Save Payment</button><button class="btn btn-d" onclick="closeDynamicModal(this)">Cancel</button></div>
      </div>
    `;
    const modal = createDynamicModal('Record Payment', body);
    document.body.appendChild(modal);
    modal.classList.add('open');
  })();
}

async function recordInvoicePayment(invoiceId){
  const amt = parseFloat(document.getElementById('qp-amt').value)||0;
  const method = document.getElementById('qp-mth').value;
  const ref = document.getElementById('qp-ref').value;
  if(!amt || amt<=0){ toast('Enter valid amount','e'); return; }
  const payload = { invoiceId, amount: amt, method, gatewayRef: ref };
  const res = await _apiCall('/fees/payments','POST', payload);
  if(res){
    toast('Payment recorded');
    const student = getStudentById(res.payment.studentId);
    if (student) {
      student.paid = (student.paid || 0) + payload.amount;
    }
    // close all dynamic modals
    document.querySelectorAll('.dyn-mo').forEach(m=>m.remove());
    // refresh finance main table
    renderFin();
    if (typeof loadFinanceTotals === 'function') loadFinanceTotals();
    showPaymentReceipt(res.payment, res.invoice);
  }
}

function showPaymentReceipt(payment, invoice) {
  const student = getStudentById(payment.studentId);
  const studentName = student ? `${student.fname} ${student.lname}` : 'Student';
  const receipt = `
    <div style="padding:16px;max-width:680px;min-width:320px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">
        <div><div style="font-size:20px;font-weight:800">Payment Receipt</div><div style="font-size:12px;color:var(--w40)">Thank you for your payment</div></div>
        <div style="text-align:right"><div style="font-size:12px;color:var(--w40)">Receipt # INV-${invoice._id.slice(-6)}</div><div style="font-size:12px;color:var(--w40)">Date ${_today()}</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div><div style="font-size:12px;color:var(--w40)">Student</div><div style="font-weight:600">${studentName}</div></div>
        <div><div style="font-size:12px;color:var(--w40)">Invoice ID</div><div style="font-weight:600">${invoice._id.slice(-8)}</div></div>
      </div>
      <div style="background:var(--navy3);border-radius:10px;padding:14px;margin-bottom:18px">
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40);margin-bottom:8px"><span>Amount Paid</span><span style="font-weight:700">${payment.amount.toLocaleString()}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40);margin-bottom:8px"><span>Payment Method</span><span>${payment.method}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40)"><span>Balance Remaining</span><span>${((invoice.amountDue||0)-(invoice.amountPaid||0)).toLocaleString()}</span></div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn btn-g" onclick="printCurrentReceipt(this)"><i class="ti ti-printer"></i>Print</button><button class="btn btn-o download-btn" type="button"><i class="ti ti-download"></i>Download</button><button class="btn btn-d" onclick="closeDynamicModal(this)">Close</button></div>
    </div>
  `;
  const modal = createDynamicModal('Payment Receipt', receipt);
  document.body.appendChild(modal);
  modal.classList.add('open');

  // Attach Download handler to modal (creates an HTML file download)
  const downloadBtn = modal.querySelector('.download-btn');
  if (downloadBtn) downloadBtn.addEventListener('click', () => downloadReceipt(payment, invoice));
}

function buildReceiptHtml(payment, invoice) {
  const student = DB.students && DB.students.find(s => s._id === payment.studentId || s.id === payment.studentId) || {};
  const studentName = student ? `${student.fname || ''} ${student.lname || ''}`.trim() || 'Student' : 'Student';
  const paid = payment.amount || 0;
  const invoiceId = invoice && invoice._id ? invoice._id : (payment.invoiceId || '');
  const invoiceAmount = invoice ? (invoice.amountDue || 0) : 0;
  const balance = invoiceAmount - (invoice && invoice.amountPaid ? invoice.amountPaid : 0);

  return `<!doctype html><html><head><meta charset="utf-8"><title>Receipt INV-${invoiceId.slice(-6)}</title><style>body{font-family:Arial,sans-serif;color:#111;padding:24px} .header{display:flex;justify-content:space-between;align-items:center} .box{background:#f7f9fb;padding:14px;border-radius:8px;margin-top:12px} .muted{color:#666;font-size:13px} .total{font-weight:800;font-size:18px}</style></head><body>
    <div class="header"><div><h2>Payment Receipt</h2><div class="muted">Receipt generated ${new Date().toLocaleString()}</div></div><div style="text-align:right"><div class="muted">Receipt # INV-${invoiceId.slice(-6)}</div></div></div>
    <div style="margin-top:18px;display:grid;grid-template-columns:1fr 1fr;gap:12px"><div><div class="muted">Student</div><div style="font-weight:700">${studentName}</div></div><div><div class="muted">Invoice ID</div><div style="font-weight:700">${invoiceId.slice(-8)}</div></div></div>
    <div class="box">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px"><div class="muted">Amount Paid</div><div class="total">${paid.toLocaleString()}</div></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:8px"><div class="muted">Method</div><div>${payment.method || '—'}</div></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:8px"><div class="muted">Reference</div><div>${payment.gatewayRef || payment.reference || '—'}</div></div>
      <div style="display:flex;justify-content:space-between"><div class="muted">Balance Remaining</div><div class="total">${balance.toLocaleString()}</div></div>
    </div>
    <div style="margin-top:18px;font-size:12px;color:#666">This is an auto-generated receipt. For queries contact the school administration.</div>
  </body></html>`;
}

function downloadReceipt(payment, invoice) {
  try {
    const html = buildReceiptHtml(payment, invoice);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const filename = `receipt-INV-${(invoice && invoice._id ? invoice._id.slice(-6) : (payment.invoiceId||'')).replace(/[^a-zA-Z0-9\-]/g,'')}.html`;
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error('Download receipt failed', err);
    toast('Could not download receipt','e');
  }
}

function printCurrentReceipt(button) {
  const modal = button.closest('.dyn-mo');
  if (!modal) return;
  const content = modal.querySelector('.md').innerHTML;
  const printWindow = window.open('', '_blank', 'width=800,height=600');
  printWindow.document.write(`<html><head><title>Receipt</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111} .badge{display:inline-block;padding:6px 10px;border-radius:999px;background:#0f766e;color:#fff;font-size:12px}</style></head><body>${content}</body></html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function viewInvoiceReceipt(invoiceId) {
  (async ()=>{
    const inv = await _apiCall(`/fees/invoices/${invoiceId}`);
    if (!inv) return;
    const student = getStudentById(inv.studentId?._id || inv.studentId);
    const paid = inv.amountPaid || 0;
    const receipt = `
      <div style="padding:16px;max-width:680px;min-width:320px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">
          <div><div style="font-size:20px;font-weight:800">Invoice Receipt</div><div style="font-size:12px;color:var(--w40)">Payment summary for annual fee</div></div>
          <div style="text-align:right"><div style="font-size:12px;color:var(--w40)">Receipt # INV-${inv._id.slice(-6)}</div><div style="font-size:12px;color:var(--w40)">Date ${_today()}</div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
          <div><div style="font-size:12px;color:var(--w40)">Student</div><div style="font-weight:600">${student ? `${student.fname} ${student.lname}` : 'Student'}</div></div>
          <div><div style="font-size:12px;color:var(--w40)">Invoice Total</div><div style="font-weight:600">${(inv.amountDue||0).toLocaleString()}</div></div>
        </div>
        <div style="background:var(--navy3);border-radius:10px;padding:14px;margin-bottom:18px">
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40);margin-bottom:8px"><span>Amount Paid</span><span style="font-weight:700">${paid.toLocaleString()}</span></div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40);margin-bottom:8px"><span>Remaining Balance</span><span>${((inv.amountDue||0)-paid).toLocaleString()}</span></div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40)"><span>Status</span><span>${inv.status}</span></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn btn-g" onclick="printCurrentReceipt(this)"><i class="ti ti-printer"></i>Print</button><button class="btn btn-o download-invoice-btn" type="button"><i class="ti ti-download"></i>Download</button><button class="btn btn-d" onclick="closeDynamicModal(this)">Close</button></div>
      </div>
    `;
    const modal = createDynamicModal('Invoice Receipt', receipt);
    document.body.appendChild(modal);
    modal.classList.add('open');
        const dl = modal.querySelector('.download-invoice-btn');
        if (dl) dl.addEventListener('click', ()=> downloadInvoice(inv));
  })();
}

    function buildInvoiceHtml(invoice) {
      const student = DB.students && DB.students.find(s => (invoice.studentId && (s._id === invoice.studentId || s.id === invoice.studentId)) || false) || {};
      const studentName = student ? `${student.fname || ''} ${student.lname || ''}`.trim() || 'Student' : 'Student';
      const itemsHtml = (invoice.items || []).map(it=>`<div style="display:flex;justify-content:space-between;padding:6px 0"><div>${it.name}</div><div>${(it.amount||0).toLocaleString()}</div></div>`).join('');
      const total = invoice.amountDue || (invoice.items || []).reduce((s,it)=>s+(it.amount||0),0);
      const paid = invoice.amountPaid || 0;
      const balance = total - paid;
      return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice INV-${invoice._id.slice(-6)}</title><style>body{font-family:Arial,sans-serif;color:#111;padding:24px} .muted{color:#666;font-size:13px} .total{font-weight:800;font-size:18px}</style></head><body>
        <div style="display:flex;justify-content:space-between;align-items:center"><h2>Invoice</h2><div class="muted">Invoice # INV-${invoice._id.slice(-6)}</div></div>
        <div style="margin-top:12px"><div class="muted">Student</div><div style="font-weight:700">${studentName}</div></div>
        <div style="margin-top:12px">${itemsHtml}<div style="border-top:1px solid #e6e6e6;padding-top:8px;display:flex;justify-content:space-between"><div class="muted">Total</div><div class="total">${total.toLocaleString()}</div></div><div style="display:flex;justify-content:space-between"><div class="muted">Paid</div><div>${paid.toLocaleString()}</div></div><div style="display:flex;justify-content:space-between"><div class="muted">Balance</div><div class="total">${balance.toLocaleString()}</div></div></div>
        <div style="margin-top:18px;font-size:12px;color:#666">This is an auto-generated invoice summary.</div></body></html>`;
    }

    function downloadInvoice(invoice) {
      try {
        const html = buildInvoiceHtml(invoice);
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const filename = `invoice-INV-${invoice._id.slice(-6)}.html`;
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      } catch (err) {
        console.error('Download invoice failed', err);
        toast('Could not download invoice','e');
      }
    }

async function openFeeAssignmentsModal() {
  const schedules = await _apiCall('/fees/schedules');
  const modal = createDynamicModal('Fee Assignments', renderFeeAssignmentsList(schedules || []));
  document.body.appendChild(modal);
  modal.classList.add('open');
}

function renderFeeAssignmentsList(schedules) {
  if (!schedules || !schedules.length) return `<div style="padding:18px"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn btn-p btn-sm" onclick="openNewFeeAssignmentModal()"><i class="ti ti-plus"></i>New Assignment</button><button class="btn btn-g btn-sm" onclick="generateDueInvoices()"><i class="ti ti-refresh"></i>Generate Due</button></div><div style="padding-top:8px">No fee assignments found.</div></div>`;
  return `
    <div style="padding:12px;max-height:62vh;overflow:auto">
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <button class="btn btn-p btn-sm" onclick="openNewFeeAssignmentModal()"><i class="ti ti-plus"></i>New Assignment</button>
        <button class="btn btn-g btn-sm" onclick="generateDueInvoices()"><i class="ti ti-refresh"></i>Generate Due</button>
      </div>
      <table class="dt" style="width:100%"><thead><tr><th>Target</th><th>Category</th><th>Frequency</th><th>Total</th><th>Due</th><th>Recurrence</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${schedules.map(schedule=>{
          const student = schedule.studentId && schedule.studentId.fname ? `${schedule.studentId.fname} ${schedule.studentId.lname}` : (schedule.studentId || '—');
          const cls = schedule.classId && schedule.classId.name ? `${schedule.classId.name}-${schedule.classId.section||''}` : (schedule.classId || '—');
          const target = student !== '—' ? student : (cls !== '—' ? `Class: ${cls}` : '—');
          const cat = schedule.category || (schedule.items && schedule.items[0] && schedule.items[0].name) || '—';
          const freq = schedule.frequency || (schedule.isRecurring? 'Recurring' : 'One-time');
          const recurLabel = schedule.isRecurring ? (schedule.recurrenceEndDate ? `Until ${new Date(schedule.recurrenceEndDate).toLocaleDateString()}` : 'Auto-recurring') : 'One-time';
          return `<tr><td>${target}</td><td>${cat}</td><td>${freq}</td><td>${(schedule.totalAmount||0).toLocaleString()}</td><td>${schedule.dueDate? new Date(schedule.dueDate).toLocaleDateString() : '—'}</td><td>${recurLabel}</td><td>${schedule.status}</td><td><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-g btn-sm" onclick="generateInvoicesForSchedule('${schedule._id}')">Generate</button></div></td></tr>`
        }).join('')}
      </tbody></table>
    </div>
  `;
}

function openNewFeeAssignmentModal() {
  const studentOptions = DB.students.map(s=>`<option value="${s._id||s.id}">${s.fname} ${s.lname} (${s.roll})</option>`).join('');
  const classOptions = DB.classes.map(c=>`<option value="${c._id||c.id}">${c.name}-${c.section}</option>`).join('');
  const body = `
    <div style="padding:12px;max-width:620px">
      <div style="font-size:12px;color:var(--w40);margin-bottom:10px">Create a fee schedule for either a single student or an entire class. Class-based schedules automatically generate invoices for all active students in that class.</div>
      <div class="fi full"><label class="fl">Student</label><select class="fc2" id="fa-student"><option value="">Select Student</option>${studentOptions}</select></div>
      <div class="fi full"><label class="fl">Class</label><select class="fc2" id="fa-class"><option value="">Select Class</option>${classOptions}</select></div>
      <div class="fi"><label class="fl">Fee Type</label>
        <select class="fc2" id="fa-type"><option value="Tuition">Tuition</option><option value="Admission">Admission</option><option value="Exam">Exam</option><option value="Annual">Annual</option><option value="Computer">Computer</option><option value="Hostel">Hostel</option><option value="Transport">Transport</option><option value="Library">Library</option><option value="Sports">Sports</option><option value="Custom">Custom</option></select>
      </div>
      <div class="fi"><label class="fl">Frequency</label>
        <select class="fc2" id="fa-freq"><option value="Monthly">Monthly</option><option value="One-time">One-Time</option><option value="Quarterly">Quarterly</option><option value="Half-Yearly">Half-Yearly</option><option value="Yearly">Yearly</option><option value="Installments">Installments</option></select>
      </div>
      <div class="fi full"><label class="fl">Amount</label><input class="fc2" id="fa-amount" type="number" placeholder="4200"/></div>
      <div class="fi full"><label class="fl">Due Date</label><input class="fc2" id="fa-due" type="date" value="${_today()}"/></div>
      <div class="fi full"><label class="fl">Recurrence End Date</label><input class="fc2" id="fa-end-date" type="date"/></div>
      <div class="fi full"><label class="fl">Notes</label><input class="fc2" id="fa-notes" type="text" placeholder="Optional description"/></div>
      <div class="fi full"><label class="fl">Recurring?</label><div style="display:flex;gap:8px;align-items:center"><input id="fa-recurring" type="checkbox"/><span style="font-size:12px;color:var(--w40)">Auto-generate future invoices from this schedule</span></div></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-d" onclick="closeDynamicModal(this)">Cancel</button><button class="btn btn-p" onclick="saveFeeAssignment()">Save Assignment</button></div>
    </div>
  `;
  const modal = createDynamicModal('New Fee Assignment', body);
  document.body.appendChild(modal);
  modal.classList.add('open');
}

async function saveFeeAssignment() {
  const studentId = document.getElementById('fa-student').value;
  const classId = document.getElementById('fa-class').value;
  const amount = parseFloat(document.getElementById('fa-amount').value) || 0;
  const category = document.getElementById('fa-type').value || 'Tuition';
  const frequency = document.getElementById('fa-freq').value || 'Monthly';
  const isRecurring = document.getElementById('fa-recurring').checked || ['Monthly','Quarterly','Half-Yearly','Yearly'].includes(frequency);
  const dueDate = document.getElementById('fa-due').value;
  const recurrenceEndDate = document.getElementById('fa-end-date').value || null;
  const notes = document.getElementById('fa-notes').value;
  if (!amount || (!studentId && !classId)) { toast('Student or class and amount are required','e'); return; }
  const payload = {
    studentId: studentId || undefined,
    classId: classId || undefined,
    items: [{ name: notes || `${category} fee`, amount }],
    dueDate,
    status: 'Active',
    category,
    frequency,
    isRecurring,
    recurrenceEndDate,
  };
  const schedule = await _apiCall('/fees/schedules', 'POST', payload);
  if (!schedule) return;
  toast('Fee assignment created');
  closeDynamicModal(document.querySelector('.dyn-mo .xbtn'));
  openFeeAssignmentsModal();
  if (typeof loadFinanceTotals === 'function') loadFinanceTotals();
}

async function generateInvoicesForSchedule(scheduleId) {
  const result = await _apiCall(`/fees/schedules/${scheduleId}/generate`, 'POST');
  if (!result) return;
  toast(`Generated ${result.generated.length} invoice${result.generated.length===1?'':'s'} from schedule`);
  openFeeAssignmentsModal();
  if (typeof loadFinanceTotals === 'function') loadFinanceTotals();
}

async function generateDueInvoices() {
  const result = await _apiCall('/fees/schedules/generate', 'POST');
  if (!result) return;
  const count = result.generatedSchedules ? result.generatedSchedules.reduce((sum, item) => sum + item.generated, 0) : 0;
  toast(`Generated ${count} due invoice${count===1?'':'s'}`);
  openFeeAssignmentsModal();
  if (typeof loadFinanceTotals === 'function') loadFinanceTotals();
}

async function openExpensesModal() {
  const expenses = await _apiCall('/fees/expenses');
  const modal = createDynamicModal('Expenses', '<div style="padding:12px">Loading expenses…</div>');
  document.body.appendChild(modal);
  modal.classList.add('open');
  setModalBody(modal, renderExpensesList(expenses || [], {}));
  attachExpenseFilterHandlers(modal, expenses || []);
}

function openNewExpenseModal() {
  const body = `
    <div style="padding:12px;max-width:520px">
      <div class="fi full"><label class="fl">Title *</label><input class="fc2" id="exp-title" type="text"/></div>
      <div class="fi full"><label class="fl">Category</label><input class="fc2" id="exp-category" type="text" placeholder="General"/></div>
      <div class="fi full"><label class="fl">Amount *</label><input class="fc2" id="exp-amount" type="number"/></div>
      <div class="fi full"><label class="fl">Date</label><input class="fc2" id="exp-date" type="date" value="${_today()}"/></div>
      <div class="fi full"><label class="fl">Paid To</label><input class="fc2" id="exp-paidto" type="text"/></div>
      <div class="fi full"><label class="fl">Notes</label><textarea class="fc2" id="exp-notes" rows="3"></textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-d" onclick="closeDynamicModal(this)">Cancel</button><button class="btn btn-p" onclick="saveExpense()">Save Expense</button></div>
    </div>
  `;
  const modal = createDynamicModal('Add Expense', body);
  document.body.appendChild(modal);
  modal.classList.add('open');
}

async function saveExpense() {
  const title = document.getElementById('exp-title').value;
  const category = document.getElementById('exp-category').value;
  const amount = parseFloat(document.getElementById('exp-amount').value) || 0;
  const date = document.getElementById('exp-date').value;
  const paidTo = document.getElementById('exp-paidto').value;
  const notes = document.getElementById('exp-notes').value;
  if (!title || !amount) { toast('Title and amount are required','e'); return; }
  const payload = { title, category, amount, date, paidTo, description: notes };
  const expense = await _apiCall('/fees/expenses','POST', payload);
  if (!expense) return;
  toast('Expense recorded');
  closeDynamicModal(document.querySelector('.dyn-mo .xbtn'));
  openExpensesModal();
  loadFinanceTotals();
}

async function openPayrollModal(teacherId) {
  const url = teacherId ? `/fees/payrolls?teacherId=${teacherId}` : '/fees/payrolls';
  const payrolls = await _apiCall(url);
  const modal = createDynamicModal('Payroll', renderPayrollList(payrolls || [], teacherId));
  document.body.appendChild(modal);
  modal.classList.add('open');
}

function renderPayrollList(payrolls, teacherId) {
  if (!payrolls || !payrolls.length) return `<div style="padding:18px"><button class="btn btn-p btn-sm" onclick="openNewPayrollModal('${teacherId||''}')">Create Payroll</button><div style="padding-top:18px">No payroll entries yet.</div></div>`;
  return `
    <div style="padding:12px;max-height:62vh;overflow:auto">
      <div style="margin-bottom:12px"><button class="btn btn-p btn-sm" onclick="openNewPayrollModal('${teacherId||''}')"><i class="ti ti-plus"></i>New Payroll</button></div>
      <table class="dt" style="width:100%"><thead><tr><th>Teacher</th><th>Period</th><th>Amount</th><th>Status</th><th>Paid On</th><th>Actions</th></tr></thead><tbody>
        ${payrolls.map(pay=>{ const teacher = pay.teacherId && pay.teacherId.fname ? `${pay.teacherId.fname} ${pay.teacherId.lname}` : (pay.teacherId || '—'); return `<tr><td>${teacher}</td><td>${pay.periodStart?new Date(pay.periodStart).toLocaleDateString():'—'} - ${pay.periodEnd?new Date(pay.periodEnd).toLocaleDateString():'—'}</td><td>${(pay.amount||0).toLocaleString()}</td><td>${pay.status}</td><td>${pay.payDate?new Date(pay.payDate).toLocaleDateString():'—'}</td><td><div style="display:flex;gap:6px;flex-wrap:wrap">${pay.status==='Pending'?`<button class="btn btn-p btn-sm" onclick="payPayroll('${pay._id}')">Mark Paid</button>`:''}<button class="btn btn-g btn-sm" onclick="viewPayrollSlip('${pay._id}')">View</button></div></td></tr>`}).join('')}
      </tbody></table>
    </div>
  `;
}

function openNewPayrollModal(defaultTeacherId) {
  const selectedTeacherId = defaultTeacherId || '';
  const teacherOptions = DB.teachers.map(t=>`<option value="${t._id||t.id}" ${selectedTeacherId && (t._id===selectedTeacherId || t.id===selectedTeacherId) ? 'selected' : ''}>${t.fname} ${t.lname} (${t.empId||''})</option>`).join('');
  const selectedTeacher = DB.teachers.find(t => (t._id||t.id) === selectedTeacherId);
  const amountValue = selectedTeacher ? selectedTeacher.monthlySalary || '' : '';
  const body = `
    <div style="padding:12px;max-width:560px">
      <div class="fi full"><label class="fl">Teacher *</label><select class="fc2" id="pr-teacher">${teacherOptions}</select></div>
      <div class="fi full"><label class="fl">Period Start *</label><input class="fc2" id="pr-start" type="date" value="${_today()}"/></div>
      <div class="fi full"><label class="fl">Period End *</label><input class="fc2" id="pr-end" type="date" value="${_today()}"/></div>
      <div class="fi full"><label class="fl">Amount *</label><input class="fc2" id="pr-amount" type="number" placeholder="3000" value="${amountValue}"/></div>
      <div class="fi full"><label class="fl">Status</label><select class="fc2" id="pr-status"><option>Pending</option><option>Paid</option></select></div>
      <div class="fi full"><label class="fl">Method</label><select class="fc2" id="pr-method"><option>Bank Transfer</option><option>Cash</option><option>Cheque</option></select></div>
      <div class="fi full"><label class="fl">Reference</label><input class="fc2" id="pr-reference" type="text"/></div>
      <div class="fi full"><label class="fl">Notes</label><textarea class="fc2" id="pr-notes" rows="3"></textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-d" onclick="closeDynamicModal(this)">Cancel</button><button class="btn btn-p" onclick="savePayroll()">Save Payroll</button></div>
    </div>
  `;
  const modal = createDynamicModal('New Payroll Entry', body);
  document.body.appendChild(modal);
  modal.classList.add('open');
}

async function savePayroll() {
  const teacherId = document.getElementById('pr-teacher').value;
  const periodStart = document.getElementById('pr-start').value;
  const periodEnd = document.getElementById('pr-end').value;
  const amount = parseFloat(document.getElementById('pr-amount').value) || 0;
  const status = document.getElementById('pr-status').value;
  const method = document.getElementById('pr-method').value;
  const reference = document.getElementById('pr-reference').value;
  const notes = document.getElementById('pr-notes').value;
  if (!teacherId || !periodStart || !periodEnd || !amount) { toast('Teacher, period, and amount are required','e'); return; }
  const payload = { teacherId, periodStart, periodEnd, amount, status, method, reference, notes, payDate: status==='Paid' ? _today() : undefined };
  const payroll = await _apiCall('/fees/payrolls', 'POST', payload);
  if (!payroll) return;
  toast('Payroll entry created');
  closeDynamicModal(document.querySelector('.dyn-mo .xbtn'));
  openPayrollModal();
  loadFinanceTotals();
}

async function payPayroll(payrollId) {
  const payload = { method: 'Bank Transfer', reference: `PAY-${Math.floor(Math.random()*10000)}`, payDate: _today() };
  const payroll = await _apiCall(`/fees/payrolls/${payrollId}/pay`, 'POST', payload);
  if (!payroll) return;
  toast('Payroll marked as paid');
  openPayrollModal();
  loadFinanceTotals();
}

async function viewPayrollSlip(payrollId) {
  const pay = await _apiCall(`/fees/payrolls/${payrollId}`);
  if (!pay) return;
  const teacher = pay.teacherId && pay.teacherId.fname ? `${pay.teacherId.fname} ${pay.teacherId.lname}` : 'Teacher';
  const body = `
    <div style="padding:16px;max-width:680px;min-width:320px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <div><div style="font-size:20px;font-weight:800">Payroll Slip</div><div style="font-size:12px;color:var(--w40)">${teacher}</div></div>
        <div style="text-align:right"><div style="font-size:12px;color:var(--w40)">Payroll # ${pay._id.slice(-6)}</div><div style="font-size:12px;color:var(--w40)">Date ${_today()}</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div><div style="font-size:12px;color:var(--w40)">Period</div><div style="font-weight:600">${pay.periodStart?new Date(pay.periodStart).toLocaleDateString():'—'} to ${pay.periodEnd?new Date(pay.periodEnd).toLocaleDateString():'—'}</div></div>
        <div><div style="font-size:12px;color:var(--w40)">Amount</div><div style="font-weight:600">${(pay.amount||0).toLocaleString()}</div></div>
      </div>
      <div style="background:var(--navy3);border-radius:10px;padding:14px;margin-bottom:18px">
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40);margin-bottom:8px"><span>Status</span><span>${pay.status}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40);margin-bottom:8px"><span>Method</span><span>${pay.method||'—'}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--w40)"><span>Reference</span><span>${pay.reference||'—'}</span></div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn btn-g" onclick="printCurrentReceipt(this)"><i class="ti ti-printer"></i>Print</button><button class="btn btn-d" onclick="closeDynamicModal(this)">Close</button></div>
    </div>
  `;
  const modal = createDynamicModal('Payroll Slip', body);
  document.body.appendChild(modal);
  modal.classList.add('open');
}

function renderExpenseBreakdown(expenses) {
  const host = document.getElementById('fin-exp-breakdown');
  if (!host) return;
  const rows = (expenses || []).reduce((acc, exp) => {
    const category = (exp.category || 'General').trim() || 'General';
    if (!acc[category]) acc[category] = 0;
    acc[category] += (exp.amount || 0);
    return acc;
  }, {});

  const sorted = Object.entries(rows).sort((a, b) => b[1] - a[1]);
  const total = (expenses || []).reduce((sum, exp) => sum + (exp.amount || 0), 0);

  if (!sorted.length) {
    host.innerHTML = '<div style="padding:10px 0;color:var(--w40)">No expense records yet.</div>';
    return;
  }

  host.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;border-bottom:1px solid var(--w10);margin-bottom:6px;font-weight:700">
      <span>Total expenses</span>
      <span>${total.toLocaleString()}</span>
    </div>
    ${sorted.map(([name, amount]) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border:1px solid var(--w10);border-radius:10px;background:var(--navy3)">
        <span style="font-weight:600">${name}</span>
        <span>${amount.toLocaleString()}</span>
      </div>
    `).join('')}
  `;
}

async function loadFinanceTotals() {
  try {
    const [expenses, payrolls, daily, monthly, payrollDue, profitRes, refunds, scholarships] = await Promise.all([
      _apiCall('/fees/expenses'),
      _apiCall('/fees/payrolls'),
      _apiCall('/fees/daily-collection'),
      _apiCall('/fees/monthly-collection'),
      _apiCall('/fees/payroll-due'),
      _apiCall('/fees/profit'),
      _apiCall('/fees/refunds'),
      _apiCall('/fees/scholarships')
    ]);

    const expTotal = Array.isArray(expenses) ? expenses.reduce((sum, e) => sum + (e.amount || 0), 0) : 0;
    const payTotal = Array.isArray(payrolls) ? payrolls.reduce((sum, p) => sum + (p.amount || 0), 0) : 0;
    DB.expenses = Array.isArray(expenses) ? expenses : [];
    renderExpenseBreakdown(DB.expenses);
    const todayTotal = daily && daily.total ? daily.total : 0;
    const monthTotal = monthly && monthly.total ? monthly.total : 0;
    const payDueTotal = payrollDue && payrollDue.total ? payrollDue.total : 0;
    const refundTotal = Array.isArray(refunds) ? refunds.reduce((sum, r) => sum + (r.amount || 0), 0) : 0;
    const scholarTotal = Array.isArray(scholarships) ? scholarships.reduce((sum, s) => sum + (s.amount || 0), 0) : 0;
    const profitTotal = profitRes && typeof profitRes.profit === 'number' ? profitRes.profit : 0;

    const colTotal = DB.students.reduce((s, x) => s + (x.paid || 0), 0) || 0;
    const penTotal = (DB.students.reduce((s, x) => s + (x.fee || 0), 0) || 0) - colTotal;
    const cashOutflow = expTotal + payDueTotal;
    const cashInflow = monthTotal;
    const netCashFlow = profitTotal;

    const els = {
      'fin-col': colTotal,
      'fin-today': todayTotal,
      'fin-month': monthTotal,
      'fin-tot': DB.students.reduce((s, x) => s + (x.fee || 0), 0) || 0,
      'fin-pen': penTotal,
      'fin-exp': expTotal,
      'fin-pay': payTotal,
      'fin-paydue': payDueTotal,
      'fin-profit': profitTotal,
      'fin-ref': refundTotal,
      'fin-scholar': scholarTotal,
      'fin-cash-in': cashInflow,
      'fin-cash-out': cashOutflow,
      'fin-cash-net': netCashFlow
    };
    Object.entries(els).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = typeof val === 'number' ? val.toLocaleString() : val;
    });
  } catch (err) {
    console.error('Could not load finance totals', err);
  }
}

// Dynamic modal helpers
function createDynamicModal(title, innerHtml){
  const mo = document.createElement('div');
  mo.className = 'mo dyn-mo';
  mo.innerHTML = `<div class="md" style="width:640px;max-width:94vw"><div class="mh"><div class="mt">${title}</div><button class="xbtn" onclick="closeDynamicModal(this)"><i class="ti ti-x"></i></button></div><div style="padding:10px">${innerHtml}</div></div>`;
  return mo;
}

function closeDynamicModal(btnOrEl){
  if(btnOrEl && btnOrEl.closest){
    const mo = btnOrEl.closest('.dyn-mo'); if(mo) mo.remove();
  } else {
    document.querySelectorAll('.dyn-mo').forEach(m=>m.remove());
  }
}

// Refunds modal
async function openRefundsModal() {
  const refunds = await _apiCall('/fees/refunds');
  const modal = createDynamicModal('Refunds', renderRefundsList(refunds || []));
  document.body.appendChild(modal);
  modal.classList.add('open');
}

function renderRefundsList(refunds) {
  if (!refunds || !refunds.length) return `<div style="padding:18px"><button class="btn btn-p btn-sm" onclick="openNewRefundModal()">Add Refund</button><div style="padding-top:18px">No refunds recorded yet.</div></div>`;
  return `
    <div style="padding:12px;max-height:62vh;overflow:auto">
      <div style="margin-bottom:12px"><button class="btn btn-p btn-sm" onclick="openNewRefundModal()"><i class="ti ti-plus"></i>New Refund</button></div>
      <table class="dt" style="width:100%"><thead><tr><th>Student</th><th>Amount</th><th>Date</th><th>Reason</th></tr></thead><tbody>
        ${refunds.map(r=>`<tr><td>${r.studentId && r.studentId.fname ? r.studentId.fname + ' ' + r.studentId.lname : '—'}</td><td>${(r.amount||0).toLocaleString()}</td><td>${r.date?new Date(r.date).toLocaleDateString():'—'}</td><td>${r.reason||'—'}</td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
}

function openNewRefundModal() {
  const studentOptions = DB.students.map(s=>`<option value="${s._id||s.id}">${s.fname} ${s.lname} (${s.roll})</option>`).join('');
  const body = `
    <div style="padding:12px;max-width:460px">
      <div class="fi full"><label class="fl">Student *</label><select class="fc2" id="ref-student"><option value="">Select Student</option>${studentOptions}</select></div>
      <div class="fi full"><label class="fl">Amount *</label><input class="fc2" id="ref-amount" type="number" placeholder="500"/></div>
      <div class="fi full"><label class="fl">Reason</label><input class="fc2" id="ref-reason" type="text" placeholder="Refund reason"/></div>
      <div class="fi full"><label class="fl">Date</label><input class="fc2" id="ref-date" type="date" value="${_today()}"/></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-d" onclick="closeDynamicModal(this)">Cancel</button><button class="btn btn-p" onclick="saveRefund()">Save Refund</button></div>
    </div>
  `;
  const modal = createDynamicModal('Add Refund', body);
  document.body.appendChild(modal);
  modal.classList.add('open');
}

async function saveRefund() {
  const studentId = document.getElementById('ref-student').value;
  const amount = parseFloat(document.getElementById('ref-amount').value) || 0;
  const reason = document.getElementById('ref-reason').value;
  const date = document.getElementById('ref-date').value;
  if (!studentId || !amount) { toast('Student and amount are required','e'); return; }
  const payload = { studentId, amount, reason, date };
  const refund = await _apiCall('/fees/refunds','POST', payload);
  if (refund) {
    const student = DB.students.find(s => (s._id || s.id) === studentId);
    if (student) {
      student.paid = Math.max((student.paid || 0) - amount, 0);
      student.fee = Math.max((student.fee || 0) - amount, 0);
      if (typeof _save === 'function') _save();
    }
    toast('Refund recorded');
    closeDynamicModal(document.querySelector('.dyn-mo .xbtn'));
    openRefundsModal();
    renderFin();
    loadFinanceTotals();
  }
}

// Scholarships modal
async function openScholarshipsModal() {
  const scholarships = await _apiCall('/fees/scholarships');
  const modal = createDynamicModal('Scholarships', renderScholarshipsList(scholarships || []));
  document.body.appendChild(modal);
  modal.classList.add('open');
}

function renderScholarshipsList(scholarships) {
  if (!scholarships || !scholarships.length) return `<div style="padding:18px"><button class="btn btn-p btn-sm" onclick="openNewScholarshipModal()">Add Scholarship</button><div style="padding-top:18px">No scholarships awarded yet.</div></div>`;
  return `
    <div style="padding:12px;max-height:62vh;overflow:auto">
      <div style="margin-bottom:12px"><button class="btn btn-p btn-sm" onclick="openNewScholarshipModal()"><i class="ti ti-plus"></i>New Scholarship</button></div>
      <table class="dt" style="width:100%"><thead><tr><th>Student</th><th>Amount</th><th>Type</th><th>Start Date</th><th>End Date</th><th>Status</th></tr></thead><tbody>
        ${scholarships.map(s=>`<tr><td>${s.studentId && s.studentId.fname ? s.studentId.fname + ' ' + s.studentId.lname : '—'}</td><td>${(s.amount||0).toLocaleString()}</td><td>${s.type||'—'}</td><td>${s.startDate?new Date(s.startDate).toLocaleDateString():'—'}</td><td>${s.endDate?new Date(s.endDate).toLocaleDateString():'—'}</td><td><span class="badge ${s.status==='Active'?'bg':s.status==='Expired'?'bo':'br'}">${s.status||'Active'}</span></td></tr>`).join('')}
      </tbody></table>
    </div>
  `;
}

function openNewScholarshipModal() {
  const studentOptions = DB.students.map(s=>`<option value="${s._id||s.id}">${s.fname} ${s.lname} (${s.roll})</option>`).join('');
  const body = `
    <div style="padding:12px;max-width:480px">
      <div class="fi full"><label class="fl">Student *</label><select class="fc2" id="sch-student"><option value="">Select Student</option>${studentOptions}</select></div>
      <div class="fi full"><label class="fl">Amount *</label><input class="fc2" id="sch-amount" type="number" placeholder="1000"/></div>
      <div class="fi full"><label class="fl">Type</label><input class="fc2" id="sch-type" type="text" placeholder="Merit/ Need-based"/></div>
      <div class="fi full"><label class="fl">Description</label><textarea class="fc2" id="sch-desc" rows="2" placeholder="Optional details"></textarea></div>
      <div class="fi"><label class="fl">Start Date</label><input class="fc2" id="sch-start" type="date" value="${_today()}"/></div>
      <div class="fi"><label class="fl">End Date</label><input class="fc2" id="sch-end" type="date"/></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-d" onclick="closeDynamicModal(this)">Cancel</button><button class="btn btn-p" onclick="saveScholarship()">Save Scholarship</button></div>
    </div>
  `;
  const modal = createDynamicModal('Add Scholarship', body);
  document.body.appendChild(modal);
  modal.classList.add('open');
}

async function saveScholarship() {
  const studentId = document.getElementById('sch-student').value;
  const amount = parseFloat(document.getElementById('sch-amount').value) || 0;
  const type = document.getElementById('sch-type').value;
  const description = document.getElementById('sch-desc').value;
  const startDate = document.getElementById('sch-start').value;
  const endDate = document.getElementById('sch-end').value;
  if (!studentId || !amount) { toast('Student and amount are required','e'); return; }
  const payload = { studentId, amount, type, description, startDate, endDate };
  const scholarship = await _apiCall('/fees/scholarships','POST', payload);
  if (scholarship) {
    const student = DB.students.find(s => (s._id || s.id) === studentId);
    if (student) {
      student.fee = Math.max((student.fee || 0) - amount, 0);
      if (typeof _save === 'function') _save();
    }
    toast('Scholarship awarded');
    closeDynamicModal(document.querySelector('.dyn-mo .xbtn'));
    openScholarshipsModal();
    renderFin();
    loadFinanceTotals();
  }
}

// small initializer to add a quick button to the finance header
function initFeesPage(){
  try{
    const hdr = document.querySelector('#p-finance .sh');
    if(hdr && !document.getElementById('fees-inv-btn')){
      const btn = document.createElement('button');
      btn.className='btn btn-g btn-sm'; btn.id='fees-inv-btn'; btn.style.marginLeft='8px'; btn.innerHTML='<i class="ti ti-file-text"></i>Invoices'; btn.onclick=openInvoicesModal;
      hdr.appendChild(btn);
    }
    if (typeof loadFinanceTotals === 'function') loadFinanceTotals();
  }catch(e){console.error(e)}
}

// Run initializer on load
setTimeout(initFeesPage,400);
