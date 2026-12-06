// hostel.js
// Basic hostel management page behavior.

async function renderHostel() {
  await loadHostelRooms();
  const totalRooms = DB.hostelRooms.length;
  const occupied = DB.hostelRooms.filter((r) => r.status === 'Occupied').length;
  const available = DB.hostelRooms.filter((r) => r.status === 'Available').length;
  const reserved = DB.hostelRooms.filter((r) => r.status === 'Reserved').length;
  const maintenance = DB.hostelRooms.filter((r) => r.status === 'Maintenance').length;

  document.getElementById('hostel-count').textContent = totalRooms;
  document.getElementById('hostel-available').textContent = available;
  document.getElementById('hostel-occupied').textContent = occupied;
  document.getElementById('hostel-maintenance').textContent = maintenance;

  const tbody = document.getElementById('hostel-tbody');
  if (!DB.hostelRooms.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty"><i class="ti ti-home-2"></i><p>No hostel rooms have been added yet.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = DB.hostelRooms
    .map((room, index) => {
      const roomLabel = room.block ? `${room.block} / ${room.roomNumber}` : room.roomNumber;
      return `<tr>
        <td>${roomLabel}</td>
        <td>${room.type}</td>
        <td>${room.capacity}</td>
        <td>${room.occupants}</td>
        <td><span class="badge ${room.status === 'Available' ? 'bg' : room.status === 'Occupied' ? 'br' : room.status === 'Reserved' ? 'bo' : 'bb'}">${room.status}</span></td>
        <td>${room.notes || '—'}</td>
        <td><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-g btn-sm" onclick="editHostelRoom('${room._id}')"><i class="ti ti-edit"></i></button><button class="btn btn-d btn-sm" onclick="deleteHostelRoom('${room._id}')"><i class="ti ti-trash"></i></button></div></td>
      </tr>`;
    })
    .join('');
}

function openHostelRoomForm(roomId) {
  const form = document.getElementById('hostel-room-form-card');
  const title = document.getElementById('hostel-form-title');
  const roomIdInput = document.getElementById('hostel-room-id');

  if (roomId) {
    const room = DB.hostelRooms.find((r) => r._id === roomId || r.id === roomId);
    if (!room) return;
    title.textContent = 'Edit Hostel Room';
    roomIdInput.value = room._id;
    document.getElementById('hostel-room-block').value = room.block || '';
    document.getElementById('hostel-room-number').value = room.roomNumber || '';
    document.getElementById('hostel-room-type').value = room.type || 'Single';
    document.getElementById('hostel-room-capacity').value = room.capacity || 1;
    document.getElementById('hostel-room-occupants').value = room.occupants || 0;
    document.getElementById('hostel-room-status').value = room.status || 'Available';
    document.getElementById('hostel-room-notes').value = room.notes || '';
  } else {
    title.textContent = 'Add Hostel Room';
    roomIdInput.value = '';
    document.getElementById('hostel-room-block').value = '';
    document.getElementById('hostel-room-number').value = '';
    document.getElementById('hostel-room-type').value = 'Single';
    document.getElementById('hostel-room-capacity').value = 1;
    document.getElementById('hostel-room-occupants').value = 0;
    document.getElementById('hostel-room-status').value = 'Available';
    document.getElementById('hostel-room-notes').value = '';
  }

  form.classList.remove('hidden');
}

function closeHostelRoomForm() {
  document.getElementById('hostel-room-form-card').classList.add('hidden');
}

async function saveHostelRoom() {
  const roomId = document.getElementById('hostel-room-id').value;
  const payload = {
    block: document.getElementById('hostel-room-block').value.trim(),
    roomNumber: document.getElementById('hostel-room-number').value.trim(),
    type: document.getElementById('hostel-room-type').value,
    capacity: Number(document.getElementById('hostel-room-capacity').value) || 1,
    occupants: Number(document.getElementById('hostel-room-occupants').value) || 0,
    status: document.getElementById('hostel-room-status').value,
    notes: document.getElementById('hostel-room-notes').value.trim()
  };

  if (!payload.roomNumber) {
    toast('Room number is required', 'e');
    return;
  }

  try {
    if (roomId) {
      await _apiCall(`/hostel/rooms/${roomId}`, 'PUT', payload);
      toast('Hostel room updated');
    } else {
      await _apiCall('/hostel/rooms', 'POST', payload);
      toast('Hostel room added');
    }
    closeHostelRoomForm();
    await loadHostelRooms();
    renderHostel();
  } catch (err) {
    toast('Unable to save hostel room', 'e');
  }
}

async function deleteHostelRoom(roomId) {
  if (!confirm('Delete this hostel room?')) return;
  try {
    await _apiCall(`/hostel/rooms/${roomId}`, 'DELETE');
    await loadHostelRooms();
    renderHostel();
    toast('Hostel room deleted');
  } catch (err) {
    toast('Unable to delete hostel room', 'e');
  }
}
