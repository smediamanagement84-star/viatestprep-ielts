/**
 * ViATestPrep — Shared In-App Toast & Confirmation Modal UI
 * Replaces native browser alert() / confirm() dialogs across standalone
 * simulator and module pages with crisp White + Yellow + Charcoal components.
 */
(function () {
  'use strict';

  var STYLE_ID = 'vtp-ui-styles';
  var TOAST_WRAP_ID = 'vtp-toast-wrap';
  var CONFIRM_MODAL_ID = 'vtp-confirm-modal';

  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      '#' + TOAST_WRAP_ID + '{position:fixed;bottom:20px;right:20px;z-index:99999;display:flex;flex-direction:column;gap:10px;max-width:min(400px,calc(100vw - 32px));pointer-events:none;font-family:"Plus Jakarta Sans","DM Sans",system-ui,sans-serif;}',
      '.vtp-toast{pointer-events:auto;display:flex;align-items:flex-start;gap:10px;background:#FFFFFF;color:#0F172A;border:1px solid rgba(15,23,42,0.10);border-radius:12px;padding:12px 14px;box-shadow:0 12px 32px -8px rgba(15,23,42,0.14),0 2px 6px rgba(15,23,42,0.04);font-size:13px;line-height:1.45;font-weight:600;animation:vtpToastIn .2s cubic-bezier(0.16,1,0.3,1);}',
      '.vtp-toast.vtp-toast-success{border-color:#A7F3D0;background:#F0FDF9;color:#065F46;}',
      '.vtp-toast.vtp-toast-error{border-color:#FECDD3;background:#FFF1F2;color:#9F1239;}',
      '.vtp-toast.vtp-toast-warning{border-color:#FDE68A;background:#FFFBEB;color:#92400E;}',
      '.vtp-toast.vtp-toast-info{border-color:#BFDBFE;background:#EFF6FF;color:#1E40AF;}',
      '.vtp-toast-msg{flex:1;white-space:pre-line;word-break:break-word;}',
      '.vtp-toast-close{background:none;border:none;color:currentColor;opacity:0.55;font-size:13px;font-weight:700;cursor:pointer;padding:0 4px;line-height:1;}',
      '.vtp-toast-close:hover{opacity:1;}',
      '@keyframes vtpToastIn{from{opacity:0;transform:translateY(10px) scale(0.98);}to{opacity:1;transform:translateY(0) scale(1);}}',
      '#' + CONFIRM_MODAL_ID + '{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,0.45);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:16px;font-family:"Plus Jakarta Sans","DM Sans",system-ui,sans-serif;}',
      '#' + CONFIRM_MODAL_ID + '.open{display:flex;}',
      '.vtp-confirm-box{background:#FFFFFF;border:1px solid rgba(15,23,42,0.10);border-radius:16px;max-width:420px;width:100%;padding:22px 24px;box-shadow:0 24px 48px -12px rgba(15,23,42,0.20);color:#0F172A;}',
      '.vtp-confirm-title{font-size:16px;font-weight:700;margin:0 0 8px;color:#0F172A;letter-spacing:-0.015em;}',
      '.vtp-confirm-msg{font-size:13px;line-height:1.55;color:#475569;margin:0 0 18px;white-space:pre-line;}',
      '.vtp-confirm-actions{display:flex;justify-content:flex-end;gap:10px;}',
      '.vtp-confirm-cancel{padding:8px 16px;border-radius:9px;border:1px solid #CBD5E1;background:#FFFFFF;color:#334155;font-size:12.5px;font-weight:600;cursor:pointer;transition:background .14s ease;}',
      '.vtp-confirm-cancel:hover{background:#F1F5F9;}',
      '.vtp-confirm-ok{padding:8px 18px;border-radius:9px;border:1px solid #2563EB;background:#2563EB;color:#FFFFFF;font-size:12.5px;font-weight:600;cursor:pointer;box-shadow:0 1px 2px rgba(37,99,235,0.25);transition:background .14s ease;}',
      '.vtp-confirm-ok:hover{background:#1D4ED8;}',
      '.vtp-confirm-ok.danger{background:#E11D48;border-color:#E11D48;color:#FFFFFF;}',
      '.vtp-confirm-ok.danger:hover{background:#BE123C;}'
    ].join('');
    document.head.appendChild(s);
  }

  function detectType(msg, explicitType) {
    if (explicitType) return explicitType;
    var t = String(msg || '').toLowerCase();
    if (/✅|✓|saved|submitted|copied|unlocked|sent!|dispatched/.test(t)) return 'success';
    if (/❌|error|invalid|failed|could not|expired|empty|missing|cannot|reach/.test(t)) return 'error';
    if (/⚠|please |select |enter |warning|time is up/.test(t)) return 'warning';
    return 'info';
  }

  window.vtpToast = function vtpToast(message, type, durationMs) {
    if (typeof document === 'undefined' || !document.body) return;
    ensureStyles();
    var wrap = document.getElementById(TOAST_WRAP_ID);
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = TOAST_WRAP_ID;
      wrap.setAttribute('role', 'status');
      wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(wrap);
    }

    var resolvedType = detectType(message, type);
    var toast = document.createElement('div');
    toast.className = 'vtp-toast vtp-toast-' + resolvedType;

    var msgEl = document.createElement('div');
    msgEl.className = 'vtp-toast-msg';
    msgEl.textContent = String(message || '');

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'vtp-toast-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '✕';
    closeBtn.onclick = function () { toast.remove(); };

    toast.appendChild(msgEl);
    toast.appendChild(closeBtn);
    wrap.appendChild(toast);

    var ttl = typeof durationMs === 'number' ? durationMs : (resolvedType === 'error' ? 5500 : 4200);
    if (ttl > 0) {
      setTimeout(function () {
        if (toast.parentNode) toast.remove();
      }, ttl);
    }
  };

  window.vtpConfirm = function vtpConfirm(options) {
    var opts = typeof options === 'string' ? { message: options } : (options || {});
    if (typeof document === 'undefined' || !document.body) {
      return Promise.resolve(true);
    }
    ensureStyles();

    var overlay = document.getElementById(CONFIRM_MODAL_ID);
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = CONFIRM_MODAL_ID;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.innerHTML = [
        '<div class="vtp-confirm-box">',
        '  <h4 class="vtp-confirm-title" id="vtp-confirm-title">Please confirm</h4>',
        '  <p class="vtp-confirm-msg" id="vtp-confirm-msg"></p>',
        '  <div class="vtp-confirm-actions">',
        '    <button type="button" class="vtp-confirm-cancel" id="vtp-confirm-cancel">Cancel</button>',
        '    <button type="button" class="vtp-confirm-ok" id="vtp-confirm-ok">Confirm</button>',
        '  </div>',
        '</div>'
      ].join('');
      document.body.appendChild(overlay);
    }

    var titleEl = document.getElementById('vtp-confirm-title');
    var msgEl = document.getElementById('vtp-confirm-msg');
    var cancelBtn = document.getElementById('vtp-confirm-cancel');
    var okBtn = document.getElementById('vtp-confirm-ok');

    titleEl.textContent = opts.title || 'Please confirm';
    msgEl.textContent = opts.message || '';
    cancelBtn.textContent = opts.cancelText || 'Cancel';
    okBtn.textContent = opts.confirmText || 'Confirm';
    okBtn.className = 'vtp-confirm-ok' + (opts.danger ? ' danger' : '');

    return new Promise(function (resolve) {
      function cleanup(result) {
        overlay.classList.remove('open');
        document.removeEventListener('keydown', onKey);
        overlay.onclick = null;
        cancelBtn.onclick = null;
        okBtn.onclick = null;
        resolve(result);
      }
      function onKey(e) {
        if (e.key === 'Escape') cleanup(false);
        if (e.key === 'Enter') cleanup(true);
      }
      cancelBtn.onclick = function () { cleanup(false); };
      okBtn.onclick = function () { cleanup(true); };
      overlay.onclick = function (e) { if (e.target === overlay) cleanup(false); };
      document.addEventListener('keydown', onKey);
      overlay.classList.add('open');
      okBtn.focus();
    });
  };
})();
