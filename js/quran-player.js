// quran-player.js
// Simple modal audio player for Quran lessons with progress syncing
(function(){
  const tpl = `
  <div id="quran-player-modal" class="qplayer-modal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,0.6);z-index:9999;align-items:center;justify-content:center">
    <div class="qplayer-card" style="width:720px;max-width:95%;background:var(--navy2);padding:16px;border-radius:10px;color:var(--w100);box-shadow:0 10px 30px rgba(2,6,23,0.6)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div>
          <div id="qplayer-title" style="font-weight:700;font-size:18px"></div>
          <div id="qplayer-sub" style="font-size:13px;color:var(--w50)"></div>
        </div>
        <div><button class="btn btn-o" id="qplayer-close">Close</button></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 240px;gap:12px;align-items:start">
        <div>
          <audio id="qplayer-audio" style="width:100%" controls preload="metadata"></audio>
          <div style="display:flex;gap:8px;align-items:center;margin-top:8px">
            <button class="btn btn-p btn-sm" id="qplayer-play">Play</button>
            <select id="qplayer-speed" class="fsel" style="width:96px"><option value="0.75">0.75x</option><option value="1" selected>1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option></select>
            <div id="qplayer-time" style="margin-left:auto;color:var(--w60)">00:00 / 00:00</div>
          </div>
          <div id="qplayer-transcript" style="margin-top:12px;max-height:220px;overflow:auto;background:transparent;padding:6px;border-radius:6px"></div>
        </div>
        <div style="background:var(--navy3);padding:10px;border-radius:8px;max-height:360px;overflow:auto">
          <div style="font-size:13px;color:var(--w40);margin-bottom:8px">Lesson Info</div>
          <div id="qplayer-info" style="font-size:13px;color:var(--w90)"></div>
        </div>
      </div>
    </div>
  </div>`;

  const mount = document.createElement('div');
  mount.innerHTML = tpl;
  document.body.appendChild(mount);

  const modal = document.getElementById('quran-player-modal');
  const audio = document.getElementById('qplayer-audio');
  const titleEl = document.getElementById('qplayer-title');
  const subEl = document.getElementById('qplayer-sub');
  const infoEl = document.getElementById('qplayer-info');
  const transcriptEl = document.getElementById('qplayer-transcript');
  const playBtn = document.getElementById('qplayer-play');
  const closeBtn = document.getElementById('qplayer-close');
  const speedSel = document.getElementById('qplayer-speed');
  const timeEl = document.getElementById('qplayer-time');

  let currentLesson = null;
  let syncTimer = null;

  function formatTime(s){ if(!s) return '00:00'; const m = Math.floor(s/60); const sec = Math.floor(s%60); return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`; }

  function updateTime() {
    timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
  }

  playBtn.addEventListener('click', ()=>{ if(audio.paused) audio.play(); else audio.pause(); });
  audio.addEventListener('play', ()=> { playBtn.textContent='Pause'; });
  audio.addEventListener('pause', ()=> { playBtn.textContent='Play'; });
  audio.addEventListener('timeupdate', updateTime);
  audio.addEventListener('timeupdate', highlightTranscript);
  audio.addEventListener('ended', async ()=>{
    updateTime();
    await postProgress({ completed: true, playedSeconds: Math.floor(audio.duration) });
  });

  speedSel.addEventListener('change', ()=>{ audio.playbackRate = Number(speedSel.value || 1); });
  closeBtn.addEventListener('click', ()=>{ hidePlayer(); });
  modal.addEventListener('click', (e)=>{ if(e.target === modal) hidePlayer(); });

  async function postProgress(payload) {
    if(!currentLesson) return;
    try {
      const body = { courseId: currentLesson.course || payload.courseId, lessonId: currentLesson._id || currentLesson.id, playedSeconds: payload.playedSeconds || Math.floor(audio.currentTime||0), completed: payload.completed || false };
      await _apiCall('/quran/progress', 'POST', body);
    } catch (err) { /* ignore */ }
  }

  function startSync() {
    stopSync();
    syncTimer = setInterval(()=>{ postProgress({}); }, 5000);
  }
  function stopSync(){ if(syncTimer) { clearInterval(syncTimer); syncTimer = null; } }

  function renderTranscript(lesson){
    transcriptEl.innerHTML = '';
    if(!lesson) return;
    // Support timestamped transcript entries or lesson.timestamps
    const segments = [];
    if (Array.isArray(lesson.transcript) && lesson.transcript.length) {
      lesson.transcript.forEach(t => {
        // transcript item may include start/end
        segments.push({ start: t.start || t.startTime || null, end: t.end || t.endTime || null, text: t.text || '' });
      });
    }
    if ((!segments.length) && Array.isArray(lesson.timestamps) && lesson.timestamps.length) {
      lesson.timestamps.forEach(ts => segments.push({ start: ts.start, end: ts.end, text: ts.label || ts.text || '' }));
    }
    if (segments.length) {
      segments.forEach(s => {
        const p = document.createElement('p'); p.style.margin='6px 0'; p.style.fontSize='14px'; p.textContent = s.text || '';
        if (typeof s.start === 'number') p.dataset.start = String(s.start);
        if (typeof s.end === 'number') p.dataset.end = String(s.end);
        transcriptEl.appendChild(p);
      });
    } else if (lesson.translations && lesson.translations.length) {
      lesson.translations.forEach(tr => { const p=document.createElement('p'); p.style.margin='6px 0'; p.style.fontSize='14px'; p.textContent = `${tr.lang||''}: ${tr.text||''}`; transcriptEl.appendChild(p); });
    } else {
      transcriptEl.innerHTML = '<div class="empty"><p>No transcript available</p></div>';
    }
  }

  function highlightTranscript(){
    const t = audio.currentTime || 0;
    const children = Array.from(transcriptEl.children || []);
    children.forEach(ch => {
      const s = ch.dataset.start ? Number(ch.dataset.start) : null;
      const e = ch.dataset.end ? Number(ch.dataset.end) : null;
      if (s !== null && e !== null) {
        if (t >= s && t <= e) ch.classList.add('qtrans-highlight'); else ch.classList.remove('qtrans-highlight');
      } else if (s !== null && e === null) {
        if (t >= s) ch.classList.add('qtrans-highlight'); else ch.classList.remove('qtrans-highlight');
      } else {
        ch.classList.remove('qtrans-highlight');
      }
    });
  }

  function showPlayer(lesson, opts={}){
    currentLesson = lesson;
    titleEl.textContent = lesson.title || 'Lesson';
    subEl.textContent = (lesson.metadata && lesson.metadata.teacherName) ? lesson.metadata.teacherName : '';
    infoEl.innerHTML = `<div><strong>Duration:</strong> ${lesson.duration?formatTime(lesson.duration):'—'}</div><div style="margin-top:6px"><strong>Order:</strong> ${lesson.order||'—'}</div>`;
    renderTranscript(lesson);
    if(lesson.audioUrl){
      audio.src = lesson.audioUrl;
      audio.load();
    } else {
      audio.src = '';
    }
    modal.style.display = 'flex';
    startSync();
  }

  function hidePlayer(){ stopSync(); audio.pause(); modal.style.display='none'; }

  // expose global method
  window.showQuranPlayer = showPlayer;
})();
