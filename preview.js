/* Shared preview behaviour: nav state, panel spotlight, ring parallax, dust. */

if (window.lucide) {
  window.lucide.createIcons();
}

var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nav tint once the page moves.
var nav = document.getElementById('nav');
if (nav) {
  var onScroll = function () {
    nav.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// Pointer spotlight, fine pointers only.
if (fine) {
  var panels = document.querySelectorAll('.panel');
  for (var g = 0; g < panels.length; g++) {
    (function (panel) {
      panel.addEventListener('pointermove', function (event) {
        var rect = panel.getBoundingClientRect();
        panel.style.setProperty('--mx', event.clientX - rect.left + 'px');
        panel.style.setProperty('--my', event.clientY - rect.top + 'px');
      });
      panel.addEventListener('pointerleave', function () {
        panel.style.setProperty('--mx', '50%');
        panel.style.setProperty('--my', '0%');
      });
    })(panels[g]);
  }
}

// Vault arc follows the pointer at a slower parallax rate.
var ringLayer = document.querySelector('.bg-ring-move');
if (fine && ringLayer && !reduce) {
  var frame = null;
  window.addEventListener(
    'pointermove',
    function (event) {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        var bx = (event.clientX / window.innerWidth - 0.5) * 20;
        var by = (event.clientY / window.innerHeight - 0.5) * 14;
        ringLayer.style.setProperty('--bx', bx.toFixed(1) + 'px');
        ringLayer.style.setProperty('--by', by.toFixed(1) + 'px');
        frame = null;
      });
    },
    { passive: true }
  );
}

// Dust field: slow upward drift with a soft twinkle.
var dust = document.getElementById('dust');
if (dust) {
  var ctx = dust.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var dw = 0;
  var dh = 0;
  var dots = [];
  var linkDist = 110;
  var buckets = [[], [], []];

  var paint = function (t) {
    ctx.clearRect(0, 0, dw, dh);

    // Constellation: connect only close particles, hairline thin.
    for (var b = 0; b < buckets.length; b++) buckets[b].length = 0;
    for (var m = 0; m < dots.length; m++) {
      var a = dots[m];
      for (var n = m + 1; n < dots.length; n++) {
        var c = dots[n];
        var dx = a.x - c.x;
        if (dx > linkDist || dx < -linkDist) continue;
        var dy = a.y - c.y;
        if (dy > linkDist || dy < -linkDist) continue;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > linkDist) continue;
        var strength = 1 - dist / linkDist;
        var bucket = strength > 0.66 ? 2 : strength > 0.33 ? 1 : 0;
        buckets[bucket].push(a.x, a.y, c.x, c.y);
      }
    }

    ctx.lineWidth = 0.6;
    for (var k = 0; k < buckets.length; k++) {
      var seg = buckets[k];
      if (!seg.length) continue;
      ctx.beginPath();
      for (var s = 0; s < seg.length; s += 4) {
        ctx.moveTo(seg[s], seg[s + 1]);
        ctx.lineTo(seg[s + 2], seg[s + 3]);
      }
      ctx.strokeStyle = 'rgba(140, 181, 248, ' + (0.03 + k * 0.035) + ')';
      ctx.stroke();
    }

    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var alpha = 0.1 + 0.26 * (0.5 + 0.5 * Math.sin(t * 0.001 * d.rate + d.phase));
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(160, 196, 255, ' + alpha.toFixed(3) + ')';
      ctx.fill();
    }
  };

  var sizeDust = function () {
    dw = dust.clientWidth;
    dh = dust.clientHeight;
    dust.width = Math.round(dw * dpr);
    dust.height = Math.round(dh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    linkDist = Math.max(96, Math.min(150, dw / 11));
    var count = Math.round(Math.min(90, Math.max(40, dw / 16)));
    dots = [];
    for (var i = 0; i < count; i++) {
      dots.push({
        x: Math.random() * dw,
        y: Math.random() * dh,
        r: 0.5 + Math.random() * 1.1,
        vy: 0.04 + Math.random() * 0.14,
        vx: (Math.random() - 0.5) * 0.05,
        phase: Math.random() * Math.PI * 2,
        rate: 0.4 + Math.random() * 0.8
      });
    }
    paint(0);
  };

  var step = function (t) {
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      d.y -= d.vy;
      d.x += d.vx;
      if (d.y < -4) {
        d.y = dh + 4;
        d.x = Math.random() * dw;
      }
      if (d.x < -4) d.x = dw + 4;
      if (d.x > dw + 4) d.x = -4;
    }
    paint(t);
    requestAnimationFrame(step);
  };

  sizeDust();
  window.addEventListener('resize', sizeDust);
  if (!reduce) requestAnimationFrame(step);
}

// Dashboard: search, environment filter, reveal, copy.
var secretRows = document.querySelectorAll('[data-secret-row]');
if (secretRows.length) {
  var search = document.getElementById('secret-search');
  var countLabel = document.getElementById('secret-count');
  var emptyState = document.getElementById('secret-empty');
  var tabs = document.querySelectorAll('[data-filter]');
  var activeEnv = 'all';
  var totalRows = secretRows.length;

  var applyFilter = function () {
    var query = (search && search.value ? search.value : '').trim().toLowerCase();
    var shown = 0;
    for (var i = 0; i < secretRows.length; i++) {
      var row = secretRows[i];
      var key = (row.getAttribute('data-key') || '').toLowerCase();
      var rowEnv = row.getAttribute('data-env');
      var match = (activeEnv === 'all' || rowEnv === activeEnv) && (!query || key.indexOf(query) !== -1);
      row.style.display = match ? '' : 'none';
      if (match) shown++;
    }
    if (countLabel) {
      countLabel.textContent = 'Showing ' + shown + ' of ' + totalRows + ' secrets';
    }
    if (emptyState) {
      emptyState.hidden = shown !== 0;
    }
  };

  if (search) {
    search.addEventListener('input', applyFilter);
  }

  for (var t = 0; t < tabs.length; t++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        activeEnv = tab.getAttribute('data-filter');
        for (var j = 0; j < tabs.length; j++) {
          tabs[j].classList.toggle('is-active', tabs[j] === tab);
        }
        applyFilter();
      });
    })(tabs[t]);
  }

  // "/" focuses search; Escape clears and leaves it.
  document.addEventListener('keydown', function (event) {
    var tag = event.target.tagName;
    if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      event.preventDefault();
      if (search) search.focus();
    }
    if (event.key === 'Escape' && search && document.activeElement === search) {
      search.value = '';
      search.blur();
      applyFilter();
    }
  });

  for (var r = 0; r < secretRows.length; r++) {
    (function (row) {
      var value = row.getAttribute('data-value') || '';
      var line = row.querySelectorAll('p')[1];
      var maskedHtml = line ? line.innerHTML : '';
      var eye = row.querySelector('[aria-label^="Reveal"]');
      var copy = row.querySelector('[aria-label^="Copy"]');

      if (eye && line) {
        eye.setAttribute('aria-pressed', 'false');
        eye.addEventListener('click', function () {
          var open = eye.getAttribute('aria-pressed') === 'true';
          eye.setAttribute('aria-pressed', open ? 'false' : 'true');
          line.innerHTML = open ? maskedHtml : value;
          line.style.color = open ? '' : '#8CB5F8';
        });
      }

      if (copy && value) {
        copy.addEventListener('click', function () {
          var confirm = function () {
            copy.classList.add('is-copied');
            window.setTimeout(function () {
              copy.classList.remove('is-copied');
            }, 1200);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(value).then(confirm, confirm);
          } else {
            confirm();
          }
        });
      }
    })(secretRows[r]);
  }

  applyFilter();
}

// --- Secret detail preview: step-up reveal, restore, rotation --------------
(function () {
  var modal = document.getElementById('reveal-modal');
  if (!modal) return;

  var openBtn = document.getElementById('reveal-open');
  var label = document.getElementById('reveal-label');
  var valueEl = document.getElementById('secret-value');
  var timerEl = document.getElementById('reveal-timer');
  var confirmBtn = document.getElementById('reveal-confirm');
  var closers = modal.querySelectorAll('[data-close]');
  var maskedHtml = valueEl ? valueEl.innerHTML : '';
  var plain = valueEl ? valueEl.getAttribute('data-plain') : '';
  var tick = null;

  var hideModal = function () {
    modal.hidden = true;
    if (openBtn) openBtn.focus();
  };

  var maskAgain = function () {
    if (!valueEl) return;
    valueEl.innerHTML = maskedHtml;
    valueEl.style.color = '';
    if (timerEl) timerEl.hidden = true;
    if (label) label.textContent = 'Reveal';
  };

  if (openBtn) {
    openBtn.addEventListener('click', function () {
      if (timerEl && !timerEl.hidden) {
        if (tick) clearInterval(tick);
        maskAgain();
        return;
      }
      modal.hidden = false;
      var first = modal.querySelector('input');
      if (first) first.focus();
    });
  }

  for (var c = 0; c < closers.length; c++) {
    closers[c].addEventListener('click', hideModal);
  }
  modal.addEventListener('click', function (event) {
    if (event.target === modal) hideModal();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !modal.hidden) hideModal();
  });

  if (confirmBtn) {
    confirmBtn.addEventListener('click', function () {
      hideModal();
      if (!valueEl) return;
      valueEl.textContent = plain;
      valueEl.style.color = '#8CB5F8';
      if (label) label.textContent = 'Hide';
      var left = 30;
      if (timerEl) {
        timerEl.hidden = false;
        timerEl.textContent = 'Hides in 30s';
      }
      if (tick) clearInterval(tick);
      tick = setInterval(function () {
        left -= 1;
        if (left <= 0) {
          clearInterval(tick);
          tick = null;
          maskAgain();
          return;
        }
        if (timerEl) timerEl.textContent = 'Hides in ' + left + 's';
      }, 1000);
    });
  }

  var rows = document.querySelectorAll('[data-version]');
  var note = document.getElementById('restore-note');
  for (var r = 0; r < rows.length; r++) {
    (function (row) {
      var btn = row.querySelector('[data-restore]');
      if (!btn) return;
      btn.addEventListener('click', function () {
        for (var j = 0; j < rows.length; j++) {
          rows[j].classList.remove('is-current');
          var other = rows[j].querySelector('[data-restore]');
          if (other) {
            other.disabled = false;
            other.textContent = 'Restore';
          }
        }
        row.classList.add('is-current');
        btn.disabled = true;
        btn.textContent = 'Current';
        if (note) {
          note.hidden = false;
          note.textContent =
            'Restored ' +
            row.getAttribute('data-version') +
            '. A new version was created on top, so nothing was lost.';
        }
      });
    })(rows[r]);
  }

  var interval = document.getElementById('rotation-interval');
  var next = document.getElementById('rotation-next');
  if (interval && next) {
    interval.addEventListener('change', function () {
      next.textContent =
        interval.value === 'never' ? 'No automatic rotation' : 'Next rotation in ' + interval.value + ' days';
    });
  }
})();

// --- Import preview: file pick, change count, apply ------------------------
(function () {
  var diff = document.getElementById('import-diff');
  if (!diff) return;

  var input = document.getElementById('env-file');
  var browse = document.getElementById('browse-env');
  var sample = document.getElementById('use-sample');
  var fileName = document.getElementById('import-file-name');
  var apply = document.getElementById('apply-import');
  var result = document.getElementById('import-result');
  var checks = diff.querySelectorAll('[data-import-row] input[type="checkbox"]');

  var show = function (name) {
    diff.hidden = false;
    if (fileName) {
      fileName.hidden = false;
      var span = fileName.querySelector('span');
      if (span) span.textContent = name;
    }
  };

  if (browse && input) {
    browse.addEventListener('click', function () {
      input.click();
    });
  }
  if (input) {
    input.addEventListener('change', function () {
      show(input.files && input.files[0] ? input.files[0].name : '.env');
    });
  }
  if (sample) {
    sample.addEventListener('click', function () {
      show('.env.production');
    });
  }

  var count = function () {
    var n = 0;
    for (var i = 0; i < checks.length; i++) {
      if (checks[i].checked) n++;
    }
    if (apply && !apply.disabled) {
      apply.textContent = 'Apply ' + n + ' change' + (n === 1 ? '' : 's');
    }
    return n;
  };

  for (var c = 0; c < checks.length; c++) {
    checks[c].addEventListener('change', count);
  }
  count();

  if (apply) {
    apply.addEventListener('click', function () {
      var n = count();
      apply.disabled = true;
      apply.textContent = 'Imported';
      if (result) {
        result.hidden = false;
        result.textContent = 'Imported ' + n + ' keys. 3 unchanged keys were skipped.';
      }
    });
  }
})();

// --- Compare preview: differences / all ------------------------------------
(function () {
  var tabs = document.querySelectorAll('[data-compare-filter]');
  if (!tabs.length) return;
  var rows = document.querySelectorAll('[data-compare-row]');

  var applyMode = function (mode) {
    for (var i = 0; i < rows.length; i++) {
      var state = rows[i].getAttribute('data-state');
      rows[i].style.display = mode === 'diff' && state === 'sync' ? 'none' : '';
    }
  };

  for (var t = 0; t < tabs.length; t++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        for (var j = 0; j < tabs.length; j++) {
          tabs[j].classList.toggle('is-active', tabs[j] === tab);
        }
        applyMode(tab.getAttribute('data-compare-filter'));
      });
    })(tabs[t]);
  }

  applyMode('diff');
})();

// --- Tokens preview: create and copy ---------------------------------------
(function () {
  var form = document.getElementById('token-form');
  if (!form) return;

  var open = document.getElementById('new-token');
  var cancel = document.getElementById('cancel-token');
  var list = document.getElementById('token-list');
  var created = document.getElementById('token-created');
  var valueEl = document.getElementById('token-value');
  var copyBtn = document.getElementById('copy-token');

  if (open) {
    open.addEventListener('click', function () {
      form.hidden = false;
      var field = document.getElementById('token-name');
      if (field) field.focus();
    });
  }
  if (cancel) {
    cancel.addEventListener('click', function () {
      form.hidden = true;
    });
  }

  if (copyBtn && valueEl) {
    copyBtn.addEventListener('click', function () {
      var done = function () {
        copyBtn.textContent = 'Copied';
        window.setTimeout(function () {
          copyBtn.textContent = 'Copy';
        }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(valueEl.textContent || '').then(done, done);
      } else {
        done();
      }
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var nameInput = document.getElementById('token-name');
    var name = nameInput && nameInput.value.trim() ? nameInput.value.trim() : 'ci-deploy';
    var scope = document.getElementById('token-scope');
    var scopeText = scope ? scope.options[scope.selectedIndex].text : 'vault-web · production · read-only';
    var expiry = document.getElementById('token-expiry');
    var expiryText = expiry ? expiry.options[expiry.selectedIndex].text : '90 days';
    var token = 'zv_live_' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);

    if (valueEl) valueEl.textContent = token;
    if (created) created.hidden = false;

    if (list) {
      var item = document.createElement('li');
      item.className = 'flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center';
      item.innerHTML =
        '<div class="min-w-0 flex-1">' +
        '<p class="font-mono text-xs text-slate-200" data-token-name></p>' +
        '<p class="mt-1 text-[11px] text-slate-400" data-token-scope></p>' +
        '</div>' +
        '<div class="flex items-center gap-3">' +
        '<span class="text-[11px] text-slate-400">just now</span>' +
        '<button type="button" class="icon-btn" aria-label="Revoke token">' +
        '<i data-lucide="trash-2" class="h-4 w-4"></i></button>' +
        '</div>';
      item.querySelector('[data-token-name]').textContent = name;
      item.querySelector('[data-token-scope]').textContent = scopeText + ' · expires in ' + expiryText;
      list.insertBefore(item, list.firstChild);
      if (window.lucide) window.lucide.createIcons();
    }

    form.hidden = true;
    if (nameInput) nameInput.value = '';
  });
})();

// --- Settings preview: tabs, audit filter, key rotation --------------------
(function () {
  var tabs = document.querySelectorAll('[data-settings-tab]');
  if (!tabs.length) return;

  var sections = ['members', 'encryption', 'audit'];

  var showSection = function (key) {
    for (var i = 0; i < sections.length; i++) {
      var el = document.getElementById('settings-' + sections[i]);
      if (el) el.hidden = sections[i] !== key;
    }
    for (var j = 0; j < tabs.length; j++) {
      var active = tabs[j].getAttribute('data-settings-tab') === key;
      tabs[j].classList.toggle('is-active', active);
      tabs[j].setAttribute('aria-selected', active ? 'true' : 'false');
    }
  };

  for (var t = 0; t < tabs.length; t++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        showSection(tab.getAttribute('data-settings-tab'));
      });
    })(tabs[t]);
  }
  showSection('members');

  var search = document.getElementById('audit-search');
  var action = document.getElementById('audit-action');
  var env = document.getElementById('audit-env');
  var rows = document.querySelectorAll('[data-audit-row]');

  var filterAudit = function () {
    var q = search ? search.value.trim().toLowerCase() : '';
    var a = action ? action.value : 'All actions';
    var e = env ? env.value : 'All environments';
    for (var i = 0; i < rows.length; i++) {
      var text = (rows[i].textContent || '').toLowerCase();
      var hit =
        (!q || text.indexOf(q) !== -1) &&
        (a.indexOf('All') === 0 || text.indexOf(a.toLowerCase()) !== -1) &&
        (e.indexOf('All') === 0 || text.indexOf(e.toLowerCase()) !== -1);
      rows[i].style.display = hit ? '' : 'none';
    }
  };

  if (search) search.addEventListener('input', filterAudit);
  if (action) action.addEventListener('change', filterAudit);
  if (env) env.addEventListener('change', filterAudit);

  var rotate = document.getElementById('rotate-key');
  var progress = document.getElementById('key-progress');
  if (rotate && progress) {
    rotate.addEventListener('click', function () {
      progress.hidden = false;
      rotate.disabled = true;
      rotate.textContent = 'Rotation in progress…';
    });
  }
})();

// --- Account: save feedback ------------------------------------------------
(function () {
  var name = document.getElementById('acc-name');
  if (!name) return;
  var buttons = document.querySelectorAll('button');
  for (var i = 0; i < buttons.length; i++) {
    if (buttons[i].textContent.trim() !== 'Save changes') continue;
    (function (btn) {
      btn.addEventListener('click', function () {
        btn.textContent = 'Saved';
        window.setTimeout(function () {
          btn.textContent = 'Save changes';
        }, 1600);
      });
    })(buttons[i]);
  }
})();

// --- Email change: request verification -----------------------------------
(function () {
  var submit = document.getElementById('email-submit');
  if (!submit) return;
  var newEmail = document.getElementById('new-email');
  var confirmEmail = document.getElementById('confirm-email');
  var password = document.getElementById('email-password');

  submit.addEventListener('click', function () {
    var a = newEmail ? newEmail.value.trim() : '';
    var b = confirmEmail ? confirmEmail.value.trim() : '';
    var pass = password ? password.value : '';

    if (!a || a.indexOf('@') === -1 || a !== b || !pass) {
      submit.textContent = a && a !== b ? 'Emails do not match' : 'Fill in every field';
      window.setTimeout(function () {
        submit.textContent = 'Send verification';
      }, 1600);
      return;
    }

    var pending = document.getElementById('email-pending');
    submit.disabled = true;
    submit.textContent = 'Verification sent';
    if (pending) pending.hidden = false;
  });
})();

// --- Password change: confirm ---------------------------------------------
(function () {
  var save = document.getElementById('password-save');
  if (!save) return;
  var current = document.getElementById('current-password');
  var next = document.getElementById('new-password');
  var confirm = document.getElementById('confirm-password');

  save.addEventListener('click', function () {
    var oldPass = current ? current.value : '';
    var a = next ? next.value : '';
    var b = confirm ? confirm.value : '';

    if (!oldPass || a.length < 12 || a !== b) {
      save.textContent = a && a !== b ? 'Passwords do not match' : 'Use at least 12 characters';
      window.setTimeout(function () {
        save.textContent = 'Update password';
      }, 1800);
      return;
    }

    var saved = document.getElementById('password-saved');
    save.disabled = true;
    save.textContent = 'Password updated';
    if (saved) saved.hidden = false;
  });
})();

// --- Delete account: typed confirmation -----------------------------------
(function () {
  var input = document.getElementById('delete-confirm');
  var btn = document.getElementById('delete-btn');
  if (!input || !btn) return;
  input.addEventListener('input', function () {
    btn.disabled = input.value.trim().toUpperCase() !== 'DELETE';
  });
  btn.addEventListener('click', function () {
    btn.disabled = true;
    btn.textContent = 'Deletion scheduled';
  });
})();

// --- Sessions: revoke one or all ------------------------------------------
(function () {
  var list = document.getElementById('session-list');
  if (!list) return;
  var count = document.getElementById('session-count');

  var refresh = function () {
    var n = list.querySelectorAll('[data-session-row]').length;
    if (count) count.textContent = n + ' session' + (n === 1 ? '' : 's');
  };

  list.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-session]');
    if (!btn) return;
    var row = btn.closest('[data-session-row]');
    if (row) row.remove();
    refresh();
  });

  var all = document.getElementById('logout-all');
  if (all) {
    all.addEventListener('click', function () {
      var rows = list.querySelectorAll('[data-session-row]');
      for (var i = 0; i < rows.length; i++) {
        if (!rows[i].querySelector('[data-session]')) continue;
        rows[i].remove();
      }
      all.disabled = true;
      all.textContent = 'Signed out elsewhere';
      refresh();
    });
  }
})();

// --- Login history: filter by outcome -------------------------------------
(function () {
  var tabs = document.querySelectorAll('[data-history-filter]');
  if (!tabs.length) return;
  var rows = document.querySelectorAll('[data-history-row]');

  var apply = function (mode) {
    for (var i = 0; i < rows.length; i++) {
      var state = rows[i].getAttribute('data-state');
      var show = mode === 'all' || state === mode;
      rows[i].style.display = show ? '' : 'none';
    }
  };

  for (var t = 0; t < tabs.length; t++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        for (var j = 0; j < tabs.length; j++) {
          tabs[j].classList.toggle('is-active', tabs[j] === tab);
        }
        apply(tab.getAttribute('data-history-filter'));
      });
    })(tabs[t]);
  }
})();

// --- Recovery codes: copy, download, regenerate ---------------------------
(function () {
  var grid = document.getElementById('code-grid');
  if (!grid) return;

  var note = document.getElementById('codes-note');
  var left = document.getElementById('codes-left');

  var codes = function () {
    var nodes = grid.querySelectorAll('[data-code]');
    var out = [];
    for (var i = 0; i < nodes.length; i++) out.push(nodes[i].textContent.trim());
    return out;
  };

  var flash = function (msg) {
    if (!note) return;
    note.hidden = false;
    note.textContent = msg;
  };

  var copy = document.getElementById('copy-codes');
  if (copy) {
    var copyMarkup = copy.innerHTML;
    copy.addEventListener('click', function () {
      var text = codes().join('\n');
      var done = function () {
        copy.textContent = 'Copied';
        window.setTimeout(function () {
          copy.innerHTML = copyMarkup;
        }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        done();
      }
    });
  }

  var download = document.getElementById('download-codes');
  if (download) {
    download.addEventListener('click', function () {
      var body = 'Zentra Vault recovery codes\n\n' + codes().join('\n') + '\n';
      var blob = new Blob([body], { type: 'text/plain' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'zentra-recovery-codes.txt';
      link.click();
      URL.revokeObjectURL(url);
      flash('Downloaded. Store the file somewhere offline.');
    });
  }

  var regen = document.getElementById('regen-codes');
  if (regen) {
    regen.addEventListener('click', function () {
      var nodes = grid.querySelectorAll('[data-code]');
      for (var i = 0; i < nodes.length; i++) {
        var a = Math.random().toString(16).slice(2, 6);
        var b = Math.random().toString(16).slice(2, 6);
        nodes[i].textContent = a + '-' + b;
      }
      if (left) left.textContent = '10';
      flash('New codes generated. All ten old codes no longer work.');
    });
  }
})();

// --- Two-factor reset: code and delayed request ---------------------------
(function () {
  var verify = document.getElementById('recovery-verify');
  if (!verify) return;

  verify.addEventListener('click', function () {
    var input = document.getElementById('recovery-code');
    var ok = document.getElementById('recovery-ok');
    if (!input || input.value.trim().replace('-', '').length !== 8) {
      if (input) input.focus();
      return;
    }
    verify.disabled = true;
    verify.textContent = 'Verified';
    if (ok) ok.hidden = false;
  });

  var request = document.getElementById('request-reset');
  var idle = document.getElementById('reset-idle');
  var pending = document.getElementById('reset-pending');
  if (request && idle && pending) {
    request.addEventListener('click', function () {
      idle.hidden = true;
      pending.hidden = false;
    });
  }
})();

// --- Passkey: show the enrolment panel ------------------------------------
(function () {
  var add = document.getElementById('add-passkey');
  var panel = document.getElementById('passkey-panel');
  if (!add || !panel) return;

  add.addEventListener('click', function () {
    panel.hidden = false;
    panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  });

  var cancel = document.getElementById('cancel-passkey');
  if (cancel) {
    cancel.addEventListener('click', function () {
      panel.hidden = true;
    });
  }
})();

// --- Forgot password: sent state ------------------------------------------
(function () {
  var send = document.getElementById('reset-send');
  if (!send) return;
  var form = document.getElementById('reset-form');
  var sent = document.getElementById('reset-sent');

  send.addEventListener('click', function () {
    var email = document.getElementById('reset-email');
    if (email && (!email.value.trim() || email.value.indexOf('@') === -1)) {
      email.focus();
      return;
    }
    if (form) form.hidden = true;
    if (sent) sent.hidden = false;
  });

  var again = document.getElementById('reset-again');
  if (again) {
    again.addEventListener('click', function () {
      if (form) form.hidden = false;
      if (sent) sent.hidden = true;
    });
  }
})();

// --- Email verify: code + resend timer ------------------------------------
(function () {
  var submit = document.getElementById('verify-submit');
  if (!submit) return;

  submit.addEventListener('click', function () {
    var input = document.getElementById('verify-code');
    var ok = document.getElementById('verify-ok');
    if (!input || input.value.trim().length < 6) {
      if (input) input.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Verified';
    if (ok) ok.hidden = false;
  });

  var resend = document.getElementById('verify-resend');
  var timer = document.getElementById('resend-timer');
  if (!resend || !timer) return;

  var left = 30;
  resend.disabled = true;
  var tick = setInterval(function () {
    left -= 1;
    if (left > 0) {
      timer.textContent = '00:' + (left < 10 ? '0' + left : left);
      return;
    }
    clearInterval(tick);
    resend.disabled = false;
    resend.textContent = 'Resend code';
  }, 1000);
})();

// --- Lockout: countdown then retry ----------------------------------------
(function () {
  var timer = document.getElementById('lock-timer');
  var retry = document.getElementById('lock-retry');
  if (!timer || !retry) return;

  var parts = timer.textContent.trim().split(':');
  var left = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  if (isNaN(left)) left = 900;
  // Demo pacing: unlock after 30 seconds instead of the full lockout window.
  left = 30;
  timer.textContent = '00:30';

  var tick = setInterval(function () {
    left -= 1;
    if (left <= 0) {
      clearInterval(tick);
      timer.textContent = '00:00';
      retry.disabled = false;
      retry.textContent = 'Try again';
      return;
    }
    var m = Math.floor(left / 60);
    var s = left % 60;
    timer.textContent = (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
  }, 1000);
})();

// --- Share link: generate and copy ----------------------------------------
(function () {
  var create = document.getElementById('create-link');
  if (!create) return;
  var url = document.getElementById('share-url');
  var copy = document.getElementById('copy-link');

  create.addEventListener('click', function () {
    var token = Math.random().toString(16).slice(2, 10);
    if (url) url.value = 'https://vault.zentra.dev/s/' + token;
    create.textContent = 'Link created';
    create.disabled = true;
  });

  if (copy && url) {
    copy.addEventListener('click', function () {
      var done = function () {
        copy.textContent = 'Copied';
        window.setTimeout(function () {
          copy.textContent = 'Copy';
        }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url.value).then(done, done);
      } else {
        done();
      }
    });
  }
})();

// --- Approvals: approve or reject -----------------------------------------
(function () {
  var approve = document.getElementById('approve-change');
  var reject = document.getElementById('reject-change');
  var result = document.getElementById('approval-result');
  if (!approve || !result) return;

  var finish = function (text, ok) {
    result.hidden = false;
    result.textContent = text;
    result.className = ok
      ? 'banner banner-ok mt-4'
      : 'banner mt-4 border-rose-400/30 bg-rose-400/10 text-rose-100';
    approve.disabled = true;
    if (reject) reject.disabled = true;
  };

  approve.addEventListener('click', function () {
    finish('Approved and applied. DATABASE_URL was updated in production and a new version was created.', true);
  });

  if (reject) {
    reject.addEventListener('click', function () {
      finish('Rejected. The old value is unchanged and the requester was notified.', false);
    });
  }
})();

// --- Access log: filter by action type ------------------------------------
(function () {
  var tabs = document.querySelectorAll('[data-access-filter]');
  if (!tabs.length) return;
  var rows = document.querySelectorAll('[data-access-row]');

  var apply = function (mode) {
    for (var i = 0; i < rows.length; i++) {
      var state = rows[i].getAttribute('data-state');
      rows[i].style.display = mode === 'all' || state === mode ? '' : 'none';
    }
  };

  for (var t = 0; t < tabs.length; t++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        for (var j = 0; j < tabs.length; j++) {
          tabs[j].classList.toggle('is-active', tabs[j] === tab);
        }
        apply(tab.getAttribute('data-access-filter'));
      });
    })(tabs[t]);
  }
})();

// --- Backup: export progress ----------------------------------------------
(function () {
  var exportBtn = document.getElementById('export-backup');
  if (!exportBtn) return;
  var pass = document.getElementById('backup-pass');
  var pass2 = document.getElementById('backup-pass2');
  var progress = document.getElementById('backup-progress');
  var label = document.getElementById('backup-label');
  var done = document.getElementById('backup-done');

  exportBtn.addEventListener('click', function () {
    var a = pass ? pass.value : '';
    var b = pass2 ? pass2.value : '';
    if (!a || a !== b) {
      exportBtn.textContent = 'Passphrases do not match';
      window.setTimeout(function () {
        exportBtn.textContent = 'Export vault';
      }, 1600);
      return;
    }

    exportBtn.disabled = true;
    exportBtn.textContent = 'Encrypting…';
    if (progress) progress.hidden = false;

    var pct = 18;
    var tick = setInterval(function () {
      pct += 16;
      if (pct >= 100) {
        pct = 100;
        clearInterval(tick);
        if (progress) progress.hidden = true;
        if (done) done.hidden = false;
        exportBtn.textContent = 'Backup ready';
      }
      var fill = progress ? progress.querySelector('.meter-fill') : null;
      if (fill) fill.style.width = pct + '%';
      if (label && pct < 100) label.textContent = 'Encrypting ' + Math.round(pct / 8) + ' of 12 secrets…';
    }, 260);
  });
})();

// --- Webhooks: add endpoint row -------------------------------------------
(function () {
  var add = document.getElementById('add-hook');
  if (!add) return;
  var input = document.getElementById('hook-url');

  add.addEventListener('click', function () {
    var url = input ? input.value.trim() : '';
    if (!url) {
      if (input) input.focus();
      return;
    }
    var section = add.closest('section');
    var list = section ? section.querySelector('ul') : null;
    if (list) {
      var item = document.createElement('li');
      item.className = 'flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between';
      item.innerHTML =
        '<span class="min-w-0">' +
        '<span class="block truncate font-mono text-xs text-slate-200" data-hook-url></span>' +
        '<span class="block text-[11px] text-slate-400">secret.created · secret.updated · 2 events</span>' +
        '</span>' +
        '<span class="flex flex-shrink-0 items-center gap-3">' +
        '<span class="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">active</span>' +
        '<button type="button" class="icon-btn" aria-label="Delete endpoint">' +
        '<i data-lucide="trash-2" class="h-4 w-4"></i></button>' +
        '</span>';
      item.querySelector('[data-hook-url]').textContent = url;
      list.insertBefore(item, list.firstChild);
      if (window.lucide) window.lucide.createIcons();
    }
    if (input) input.value = '';
    add.textContent = 'Endpoint added';
    window.setTimeout(function () {
      add.textContent = 'Add endpoint';
    }, 1600);
  });
})();

// --- Env clone: run -------------------------------------------------------
(function () {
  var run = document.getElementById('clone-run');
  if (!run) return;
  run.addEventListener('click', function () {
    var result = document.getElementById('clone-result');
    run.disabled = true;
    run.textContent = 'Cloned';
    if (result) result.hidden = false;
  });
})();

// --- Command palette ------------------------------------------------------
(function () {
  var palette = document.getElementById('palette');
  if (!palette) return;

  var input = document.getElementById('palette-input');
  var open = document.getElementById('open-palette');
  var items = document.querySelectorAll('[data-palette-item]');
  var empty = null;

  var show = function () {
    palette.hidden = false;
    if (input) {
      input.value = '';
      input.focus();
    }
    for (var i = 0; i < items.length; i++) items[i].style.display = '';
  };

  var hide = function () {
    palette.hidden = true;
    if (open) open.focus();
  };

  if (open) open.addEventListener('click', show);
  palette.addEventListener('click', function (event) {
    if (event.target === palette) hide();
  });
  document.addEventListener('keydown', function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (palette.hidden) show();
      else hide();
      return;
    }
    if (event.key === 'Escape' && !palette.hidden) hide();
  });

  if (input) {
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      for (var i = 0; i < items.length; i++) {
        var hit = !q || (items[i].textContent || '').toLowerCase().indexOf(q) !== -1;
        items[i].style.display = hit ? '' : 'none';
        if (hit) shown++;
      }
      if (!empty) {
        empty = document.createElement('p');
        empty.className = 'px-3 py-6 text-center text-[11px] text-slate-400';
        empty.textContent = 'No matches. Try a project or key name.';
        palette.querySelector('#palette-results').appendChild(empty);
      }
      empty.hidden = shown > 0;
    });
  }

  for (var i = 0; i < items.length; i++) {
    items[i].addEventListener('click', hide);
  }
})();

// --- Notifications: filter and mark read ----------------------------------
(function () {
  var tabs = document.querySelectorAll('[data-notif-filter]');
  if (!tabs.length) return;
  var rows = document.querySelectorAll('[data-notif-row]');
  var count = document.getElementById('notif-count');

  var apply = function (kind) {
    for (var i = 0; i < rows.length; i++) {
      var match = kind === 'all' || rows[i].getAttribute('data-kind') === kind;
      rows[i].style.display = match ? '' : 'none';
    }
  };

  for (var t = 0; t < tabs.length; t++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        for (var j = 0; j < tabs.length; j++) {
          tabs[j].classList.toggle('is-active', tabs[j] === tab);
        }
        apply(tab.getAttribute('data-notif-filter'));
      });
    })(tabs[t]);
  }

  var mark = document.getElementById('mark-read');
  if (mark) {
    mark.addEventListener('click', function () {
      var dots = document.querySelectorAll('[data-dot]');
      for (var i = 0; i < dots.length; i++) dots[i].remove();
      for (var r = 0; r < rows.length; r++) {
        var title = rows[r].querySelector('span.block.text-sm');
        if (title) {
          title.classList.remove('text-slate-200');
          title.classList.add('text-slate-400');
        }
      }
      if (count) count.textContent = '0 unread';
      mark.disabled = true;
      mark.textContent = 'All caught up';
    });
  }
})();
