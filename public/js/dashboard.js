/* ============================================================
   LogSnap Dashboard — Client-side JS
   Handles: product modals, delete confirmations
   ============================================================ */

/**
 * Opens the Edit Product modal, pre-populated with the product's data.
 */
function openEditModal(id, name, description) {
  document.getElementById('edit-name').value        = name;
  document.getElementById('edit-desc').value        = description;
  document.getElementById('edit-form').action       = `/dashboard/products/${id}/update`;
  document.getElementById('edit-modal').classList.remove('hidden');
}

/**
 * Opens the Delete Product confirmation modal.
 */
function confirmDelete(id, name) {
  document.getElementById('delete-name').textContent  = name;
  document.getElementById('delete-form').action       = `/dashboard/products/${id}/delete`;
  document.getElementById('delete-modal').classList.remove('hidden');
}

// ── Close modals on backdrop click ──────────────────────────────────────────
['create-modal', 'edit-modal', 'delete-modal'].forEach((id) => {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
});

// ── Close modals on Escape key ───────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  ['create-modal', 'edit-modal', 'delete-modal'].forEach((id) => {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('hidden');
  });
});

// ── Auto-dismiss flash messages after 4 seconds ───────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const flashes = document.querySelectorAll('.animate-fade-in[class*="bg-emerald"], .animate-fade-in[class*="bg-red"]');
  flashes.forEach((el) => {
    setTimeout(() => {
      el.style.transition = 'opacity 0.4s ease';
      el.style.opacity    = '0';
      setTimeout(() => el.remove(), 400);
    }, 4000);
  });
});
