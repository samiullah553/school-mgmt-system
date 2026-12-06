(function(){
  const form = document.getElementById('enrollForm');
  if (!form) return;
  const submitBtn = form.querySelector('button[type="submit"]');
  const schoolCode = new URLSearchParams(window.location.search).get('schoolCode');
  const schoolCodeInput = form.querySelector('[name="schoolCode"]');
  if (schoolCode && schoolCodeInput) schoolCodeInput.value = schoolCode.trim().toUpperCase();

  const showMessage = (msg, ok = true) => {
    if (typeof window.toast === 'function') return window.toast(msg, ok ? 's' : 'e');
    try { alert(msg); } catch (e) { console.log(msg); }
  };

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (submitBtn) submitBtn.disabled = true;

    // basic client-side validation (if fields exist)
    const schoolCodeEl = form.querySelector('[name="schoolCode"]');
    const nameEl = form.querySelector('[name="studentName"]');
    if (schoolCodeEl && !String(schoolCodeEl.value || '').trim()) {
      showMessage('Please enter your school code.', false);
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
    if (nameEl && !String(nameEl.value || '').trim()) {
      showMessage('Please enter the student name.', false);
      if (submitBtn) submitBtn.disabled = false;
      return;
    }

    const fd = new FormData(form);
    try {
      const res = await fetch(form.action, { method: 'POST', body: fd });

      // handle non-OK responses first
      if (!res.ok) {
        let errMsg = `HTTP ${res.status}`;
        try {
          const j = await res.json();
          errMsg = j && (j.error || j.message) ? (j.error || j.message) : JSON.stringify(j);
        } catch (e) {
          try { errMsg = await res.text(); } catch (e2) { /* ignore */ }
        }
        showMessage('Submission failed: ' + errMsg, false);
        return;
      }

      // parse JSON if possible
      let data = null;
      try { data = await res.json(); } catch (e) { data = null; }

      if (data && data.success) {
        try { localStorage.setItem('quranEnrollmentRequested', 'true'); } catch (e) {}
        showMessage('Enrollment request received. An admin will review your submission.');
      } else {
        showMessage('The server did not confirm receipt of your enrollment request.', false);
        return;
      }

      // refresh opener if this was opened as a popup window
      if (window.opener && !window.opener.closed) {
        try { window.opener.location.reload(); } catch (e) { /* ignore */ }
        try { window.close(); return; } catch (e) { /* ignore */ }
      }

      // fallback: redirect to home/index
      try { window.location.href = 'index.html'; } catch (e) { /* ignore */ }

    } catch (err) {
      console.error('Enrollment submit error', err);
      showMessage('Network or server error while submitting the form.', false);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
})();