(function () {
	'use strict';
	var root = document.getElementById('kgtk-app');
	if (!root || !window.KGTK_PUB) { return; }

	// Pastikan meta viewport ada di <head> agar peramban ponsel (Chrome/Safari) langsung pas sesuai resolusi layar HP
	try {
		var vp = document.querySelector('meta[name="viewport"]');
		if (!vp) {
			vp = document.createElement('meta');
			vp.name = 'viewport';
			vp.content = 'width=device-width, initial-scale=1.0, maximum-scale=5.0';
			document.head.appendChild(vp);
		}
	} catch (eVp) { }

	// Sembunyikan judul halaman bawaan theme WordPress yang duplikat
	try {
		var postTitles = document.querySelectorAll('.wp-block-post-title, .entry-title, .page-title, header.entry-header');
		Array.prototype.forEach.call(postTitles, function (pt) {
			if (!root.contains(pt)) {
				pt.style.display = 'none';
			}
		});
	} catch (eTitle) { }

	var C = window.KGTK_PUB || {};
	var API = C.root || '';

	var PERAN = (C.peran && Array.isArray(C.peran) && C.peran.length)
		? C.peran
		: ['Fasilitator', 'Pengajar', 'Narasumber', 'Penceramah', 'Pemateri', 'Panitia', 'Undangan', 'Peserta'];
	var JENIS_GTK = ['Guru', 'Kepala Sekolah', 'Kepala Sekolah Mentor', 'Pengawas Sekolah', 'Tenaga Administrasi Sekolah', 'Tenaga Didik', 'Dinas Pendidikan', 'Lainnya'];
	var JABATAN = ['Guru', 'Kepala Sekolah', 'Kepala Sekolah Mentor', 'Pengawas Sekolah', 'Tenaga Administrasi Sekolah', 'Tenaga Didik', 'Dinas Pendidikan', 'Lainnya'];
	var JENIS_KELAMIN = ['Laki-laki', 'Perempuan'];
	var PENDIDIKAN = ['SD', 'SMP', 'SMA/SMK Sederajat', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3'];
	var AGAMA = ['Islam', 'Kristen Protestan', 'Kristen Katolik', 'Katolik', 'Hindu', 'Buddha', 'Khonghucu'];
	var PANGKAT_GOLONGAN = [
		'I/a – Juru Muda',
		'I/b – Juru Muda Tingkat I',
		'I/c – Juru',
		'I/d – Juru Tingkat I',
		'II/a – Pengatur Muda',
		'II/b – Pengatur Muda Tingkat I',
		'II/c – Pengatur',
		'II/d – Pengatur Tingkat I',
		'III/a – Penata Muda',
		'III/b – Penata Muda Tingkat I',
		'III/c – Penata',
		'III/d – Penata Tingkat I',
		'IV/a – Pembina',
		'IV/b – Pembina Tingkat I',
		'IV/c – Pembina Utama Muda',
		'IV/d – Pembina Utama Madya',
		'IV/e – Pembina Utama',
		'Non-ASN'
	];

	function resolvePangkatSelect(rawVal) {
		var s = String(rawVal || '').trim();
		var selectedVal = s;
		if (s === '-' || /^non[\s-]*asn$/i.test(s)) {
			selectedVal = 'Non-ASN';
		} else if (s && PANGKAT_GOLONGAN.indexOf(s) === -1) {
			var m = s.match(/\b(IV\/[a-e]|III\/[a-d]|II\/[a-d]|I\/[a-d])\b/i);
			if (m) {
				var codeLow = m[1].toLowerCase();
				for (var i = 0; i < PANGKAT_GOLONGAN.length; i++) {
					if (PANGKAT_GOLONGAN[i].toLowerCase().indexOf(codeLow + ' ') === 0) {
						selectedVal = PANGKAT_GOLONGAN[i];
						break;
					}
				}
			}
		}
		var opts = [{ value: '', text: '-- Pilih Pangkat / Golongan --' }].concat(
			PANGKAT_GOLONGAN.map(function (pg) { return { value: pg, text: pg }; })
		);
		if (selectedVal && PANGKAT_GOLONGAN.indexOf(selectedVal) === -1) {
			opts.push({ value: selectedVal, text: selectedVal });
		}
		return { opts: opts, value: selectedVal };
	}

	function formatNamaGelar(nama, gd, gb) {
		nama = (nama || '').trim();
		gd = (gd === '-' ? '' : (gd || '').trim());
		gb = (gb === '-' ? '' : (gb || '').trim());
		var res = nama;
		if (gd) {
			res = gd + ' ' + res;
		}
		if (gb) {
			res = res + (res ? ', ' : '') + gb;
		}
		return res;
	}

	function emptyForm() {
		return {
			nama: '',
			gelar_depan: '',
			gelar_belakang: '',
			tempat_lahir: '',
			tanggal_lahir: '',
			jenis_kelamin: '',
			alamat: '',
			alamat_instansi: '',
			pangkat_golongan: '',
			agama: '',
			pendidikan: '',
			bank: '',
			rekening: '',
			npwp: '',
			pengalaman_jabatan: '',
			sekolah: '',
			kabkota: '',
			sekolah_id: 0,
			peran: 'Peserta',
			jenis_gtk: '',
			jabatan: '',
			nuptk: '',
			nisn: '',
			nip: '',
			hp: '',
			email: '',
			email_belajar: '',
			simpkb: '',
			email_guru: ''
		};
	}
	var S = {
		view: 'beranda',
		kode: '',
		info: null,
		nik: '',
		cek: null,
		hasil: null,
		form: emptyForm(),
		biodataState: 'input',
		biodataData: null,
		verifTipe: '',
		verifNilai: '',
		verifKode: '',
		notifKelasPenuhShown: false
	};

	/* ---------- util ---------- */
	function el(tag, attrs, kids) {
		var n = document.createElement(tag);
		Object.keys(attrs || {}).forEach(function (k) {
			var v = attrs[k];
			if (v === false || v === null || v === undefined) { return; }
			if (k === 'class') { n.className = v; } else if (k === 'text') { n.textContent = v; } else { n.setAttribute(k, v === true ? '' : v); }
		});
		(kids || []).forEach(function (c) { if (c) { n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); } });
		return n;
	}
	function api(path, method, body) {
		var url = API + path;
		return fetch(url, {
			method: method || 'GET',
			headers: { 'Content-Type': 'application/json' },
			body: body ? JSON.stringify(body) : undefined
		}).then(function (r) {
			return r.json().catch(function () { return {}; }).then(function (d) {
				if (!r.ok) { var e = new Error(d.message || 'Terjadi kesalahan. Coba lagi.'); e.code = (d.data && d.data.kode) || ''; throw e; }
				return d;
			});
		}, function () { throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.'); });
	}
	function getInfo(kode) {
		var sep = API.indexOf('?') > -1 ? '&' : '?';
		return api('public/pelatihan' + sep + 'kode=' + encodeURIComponent(kode), 'GET');
	}
	function go(view) {
		if (view === 'beranda' || view === 'kode') {
			S.notifKelasPenuhShown = false;
		}
		S.view = view;
		render();
		window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
	}
	function errBox() { return el('div', { class: 'kgtk-alert', role: 'alert', hidden: true }); }
	function showErr(box, m) { box.textContent = m; box.hidden = false; }
	function busy(btn, on, label) { btn.disabled = on; btn.textContent = on ? 'Memproses...' : label; }

	function field(label, id, attrs, value) {
		var input = el('input', Object.assign({ class: 'kgtk-input', id: id, name: id }, attrs));
		if (value) { input.value = value; }
		var lblNode = (typeof label === 'string') ? el('span', { text: label }) : label;
		return { wrap: el('label', { class: 'kgtk-field', for: id }, [lblNode, input]), input: input };
	}

	function textareaField(label, id, attrs, value) {
		var input = el('textarea', Object.assign({ class: 'kgtk-input', id: id, name: id }, attrs));
		if (value) { input.value = value; }
		return { wrap: el('label', { class: 'kgtk-field', for: id }, [el('span', { text: label }), input]), input: input };
	}

	function selectField(label, id, options, value) {
		var opts = options.map(function (o) {
			var val = typeof o === 'object' ? o.value : o;
			var txt = typeof o === 'object' ? o.text : o;
			return el('option', { value: val, text: txt });
		});
		var sel = el('select', { class: 'kgtk-input', id: id, name: id }, opts);
		if (value) { sel.value = value; }
		return { wrap: el('label', { class: 'kgtk-field', for: id }, [el('span', { text: label }), sel]), input: sel };
	}

	function maskNik(nik) {
		return nik ? nik.slice(0, 4) + '************' : '';
	}

	function goBiodataSaya() {
		S.biodataState = 'input';
		S.biodataData = null;
		S.verifTipe = '';
		S.verifNilai = '';
		go('biodata-saya');
	}

	function esc(str) {
		if (str === null || str === undefined) { return ''; }
		return String(str)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#039;');
	}

	/**
	 * Menampilkan dialog modal popup bertema resmi KGTK
	 */
	function kgtkAlert(title, message, options) {
		options = options || {};
		var type = options.type || 'warning';
		var confirmText = options.confirmText || 'Tutup';
		var errors = options.errors || [];

		return new Promise(function (resolve) {
			var iconSvg = '';
			if (type === 'danger') {
				iconSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
			} else if (type === 'warning') {
				iconSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
			} else {
				iconSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
			}

			var overlay = document.createElement('div');
			overlay.className = 'kgtk-modal-overlay';

			var dialog = document.createElement('div');
			dialog.className = 'kgtk-modal-dialog kgtk-ui';
			dialog.style.maxWidth = '480px';

			var listHtml = '';
			if (errors.length > 0) {
				listHtml = '<ul class="kgtk-modal-err-list">';
				errors.forEach(function (errItem) {
					listHtml += '<li class="kgtk-modal-err-item">' +
						'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
						'<div><strong>' + esc(errItem.label) + ':</strong> ' + esc(errItem.msg) + '</div>' +
						'</li>';
				});
				listHtml += '</ul>';
			}

			var noteHtml = '';
			if (options.note) {
				var noteTitle = options.noteTitle || 'Catatan Panitia / Pengalihan Kelas:';
				noteHtml = '<div class="kgtk-modal-note">' +
					'<div class="kgtk-modal-note-title">' +
					'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
					'<span>' + esc(noteTitle) + '</span>' +
					'</div>' +
					'<div class="kgtk-modal-note-body">' + esc(options.note) + '</div>' +
					'</div>';
			}

			var msgHtml = esc(message).replace(/\n\n/g, '<div class="kgtk-modal-space"></div>').replace(/\n/g, '<br>');

			dialog.innerHTML =
				'<div class="kgtk-modal-top">' +
				'<div class="kgtk-modal-icon is-' + type + '">' + iconSvg + '</div>' +
				'<div class="kgtk-modal-content">' +
				'<h3 class="kgtk-modal-title">' + esc(title) + '</h3>' +
				(message ? '<div class="kgtk-modal-desc">' + msgHtml + '</div>' : '') +
				listHtml +
				noteHtml +
				'</div>' +
				'</div>' +
				'<div class="kgtk-modal-actions">' +
				'<button type="button" class="kgtk-btn kgtk-btn--navy kgtk-modal-confirm" style="width:100%;">' + esc(confirmText) + '</button>' +
				'</div>';

			overlay.appendChild(dialog);
			document.body.appendChild(overlay);

			requestAnimationFrame(function () {
				overlay.classList.add('is-visible');
			});

			var isClosed = false;
			var closeDialog = function () {
				if (isClosed) { return; }
				isClosed = true;
				overlay.classList.remove('is-visible');
				document.removeEventListener('keydown', onKey);
				setTimeout(function () {
					if (overlay.parentNode) {
						overlay.parentNode.removeChild(overlay);
					}
					resolve();
				}, 200);
			};

			var onKey = function (e) {
				if (e.key === 'Escape' || e.key === 'Enter') {
					e.preventDefault();
					closeDialog();
				}
			};

			var btnConfirm = dialog.querySelector('.kgtk-modal-confirm');
			if (btnConfirm) {
				btnConfirm.addEventListener('click', closeDialog);
				btnConfirm.focus();
			}

			overlay.addEventListener('click', function (e) {
				if (e.target === overlay) {
					closeDialog();
				}
			});

			document.addEventListener('keydown', onKey);
		});
	}

	/** Link WhatsApp Bantuan KGTK */
	function formatWaLink(customMsg) {
		var raw = (C && C.waHelp) ? String(C.waHelp) : '08136798163';
		var num = raw.replace(/\D/g, '');
		if (num.indexOf('0') === 0) {
			num = '62' + num.slice(1);
		} else if (num.indexOf('62') !== 0) {
			num = '62' + num;
		}
		var msg = customMsg || 'Halo Admin KGTK Kepri, saya mengalami kendala saat pendaftaran pelatihan. Mohon bantuannya.';
		return 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
	}

	function formatDisplayWa(raw) {
		raw = String(raw || '08136798163').trim();
		var digits = raw.replace(/\D/g, '');
		if (digits.length >= 10 && digits.length <= 13) {
			if (digits.indexOf('62') === 0) {
				return '+62 ' + digits.slice(2, 5) + '-' + digits.slice(5, 9) + '-' + digits.slice(9);
			} else if (digits.indexOf('0') === 0) {
				return digits.slice(0, 4) + '-' + digits.slice(4, 8) + '-' + digits.slice(8);
			}
		}
		return raw;
	}

	/** SVG Icon WhatsApp resmi */
	function getWaIconSvg(size) {
		size = size || 28;
		return '<svg viewBox="0 0 32 32" width="' + size + '" height="' + size + '" fill="currentColor" style="display:block;">' +
			'<path d="M16.01 3C8.84 3 3 8.84 3 16.01c0 2.4.66 4.72 1.91 6.74L3 29l6.45-1.87a12.94 12.94 0 0 0 6.56 1.78h.01c7.17 0 13.01-5.84 13.01-13.01A12.94 12.94 0 0 0 16.01 3zm0 23.77c-2.07 0-4.08-.56-5.83-1.63l-.42-.25-4.32 1.26 1.28-4.22-.27-.44a10.83 10.83 0 0 1-1.65-5.73c0-5.99 4.88-10.87 10.87-10.87 2.9 0 5.63 1.13 7.68 3.19a10.8 10.8 0 0 1 3.19 7.68c0 5.99-4.88 10.87-10.87 10.87zm5.96-8.15c-.33-.16-1.94-.96-2.24-1.07-.3-.11-.52-.16-.74.16-.22.33-.86 1.07-1.05 1.29-.2.22-.39.25-.72.08-.33-.16-1.39-.51-2.65-1.63-.98-.87-1.64-1.95-1.83-2.28-.2-.33-.02-.51.14-.67.15-.15.33-.39.49-.58.17-.2.22-.33.33-.55.11-.22.06-.41-.03-.58-.08-.16-.74-1.78-1.01-2.44-.27-.64-.54-.55-.74-.56l-.63-.01c-.22 0-.58.08-.88.41-.3.33-1.16 1.13-1.16 2.76s1.19 3.2 1.35 3.42c.16.22 2.34 3.57 5.67 5.01.79.34 1.41.55 1.89.7.79.25 1.51.22 2.08.13.64-.1 1.94-.79 2.22-1.56.27-.76.27-1.42.19-1.56-.08-.13-.3-.22-.63-.38z"/>' +
			'</svg>';
	}

	/** Banner bantuan di area footer */
	function createFooterHelp() {
		var rawNum = (C && C.waHelp) ? String(C.waHelp) : '08136798163';
		var displayNum = formatDisplayWa(rawNum);
		var waUrl = formatWaLink();
		var wrap = el('footer', { class: 'kgtk-footer-help' });
		wrap.innerHTML = '<div class="kgtk-footer-help-info">' +
			'<div class="kgtk-footer-help-icon" aria-hidden="true">' + getWaIconSvg(28) + '</div>' +
			'<div class="kgtk-footer-help-text">' +
			'<div class="kgtk-footer-help-title">Mengalami kendala saat pendaftaran pelatihan?</div>' +
			'<div class="kgtk-footer-help-sub">Hubungi Layanan Bantuan KGTK Kepri via WhatsApp di <strong>' + esc(displayNum) + '</strong> untuk bantuan langsung.</div>' +
			'</div>' +
			'</div>' +
			'<a class="kgtk-footer-help-cta" href="' + esc(waUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="Hubungi WhatsApp KGTK">' +
			getWaIconSvg(20) +
			'<span>Chat WhatsApp</span>' +
			'</a>';
		return wrap;
	}

	/** Tombol Floating WhatsApp Bantuan */
	function createFloatingWa() {
		var waUrl = formatWaLink();
		var btn = el('a', {
			class: 'kgtk-wa-float',
			href: waUrl,
			target: '_blank',
			rel: 'noopener noreferrer',
			'aria-label': 'Hubungi WhatsApp Bantuan KGTK'
		});
		btn.innerHTML = '<span class="kgtk-wa-float-icon">' + getWaIconSvg(24) + '</span>' +
			'<span class="kgtk-wa-float-label">Bantuan WhatsApp</span>';
		return btn;
	}

	/** Format Kop resmi Kemendikdasmen */
	function getKopHtml() {
		var logoImg = (C && C.logoUrl)
			? '<img src="' + esc(C.logoUrl) + '" style="height:76px;max-height:76px;width:auto;display:inline-block;vertical-align:middle;" alt="Kemendikdasmen" />'
			: '';
		var headerSrc = (C && C.headerUrl) ? C.headerUrl : ((C && C.logoUrl) ? C.logoUrl.replace('logo-kemendikdasmen.svg', 'header-kemendikdasmen.png') : '');
		var headerImg = headerSrc
			? '<img src="' + esc(headerSrc) + '" style="height:76px;max-height:76px;width:auto;display:inline-block;vertical-align:middle;" alt="Kementerian Pendidikan Dasar dan Menengah" />'
			: '';
		return '<div class="kgtk-kop-wrap" style="width:100%;text-align:center;margin:0 auto 14px;">' +
			'<table class="kgtk-kop-tbl" align="center" style="width:100%;margin:0 auto;border-collapse:collapse;border:0;">' +
			'<tr>' +
			'<td class="kgtk-kop-left" style="width:49%;vertical-align:middle;padding:0 10px 0 0;border:0;text-align:right;">' + logoImg + '</td>' +
			'<td class="kgtk-kop-line" style="width:1.5px;max-width:1.5px;min-width:1.5px;background-color:#0083C4;padding:0;border:0;vertical-align:middle;-webkit-print-color-adjust:exact;print-color-adjust:exact;"><div style="width:1.5px;height:62px;background-color:#0083C4;font-size:1px;line-height:1px;-webkit-print-color-adjust:exact;print-color-adjust:exact;">&nbsp;</div></td>' +
			'<td class="kgtk-kop-right" style="width:49%;vertical-align:middle;padding:0 0 0 10px;border:0;text-align:left;">' + headerImg + '</td>' +
			'</tr></table>' +
			'</div>';
	}

	/** Buka jendela cetak biodata guru untuk satu pelatihan tertentu. */
	function downloadBiodataPerPelatihan(b, pel) {
		function getKabkotaKegiatan(pelObj) {
			var kab = (pelObj && pelObj.kabkota) || '';
			var lok = (pelObj && pelObj.lokasi) || (typeof pelObj === 'string' ? pelObj : '');
			var target = kab.trim() || lok.trim();
			if (!target) { return 'Bintan'; }
			var low = target.toLowerCase();
			if (!kab.trim() && (low.indexOf('zoom') > -1 || low.indexOf('daring') > -1 || low.indexOf('online') > -1 || low.indexOf('lms') > -1)) {
				return 'Bintan';
			}
			if (low.indexOf('tanjungpinang') > -1 || low.indexOf('tanjung pinang') > -1) { return 'Tanjungpinang'; }
			if (low.indexOf('batam') > -1) { return 'Batam'; }
			if (low.indexOf('bintan') > -1) { return 'Bintan'; }
			if (low.indexOf('karimun') > -1) { return 'Karimun'; }
			if (low.indexOf('natuna') > -1) { return 'Natuna'; }
			if (low.indexOf('lingga') > -1) { return 'Lingga'; }
			if (low.indexOf('anambas') > -1) { return 'Kepulauan Anambas'; }
			var clean = target.replace(/^(kota|kabupaten|kab\.)\s+/i, '');
			return clean || target;
		}

		var peranUpper = (pel.peran || b.peran || 'PESERTA').toUpperCase();
		var hasKelas = (pel.kelas_id && parseInt(pel.kelas_id, 10) > 0) || (pel.kelas && pel.kelas !== 'Belum Ditentukan' && pel.kelas !== 'Belum ada kelas' && pel.kelas_label !== 'Menunggu Penentuan Admin');
		var lokasiTxt = hasKelas && pel.lokasi && pel.lokasi !== '-' ? pel.lokasi.replace(/^di\s+/i, '').trim() : '';
		var tanggalTxt = hasKelas && pel.tanggal && pel.tanggal !== '-' ? pel.tanggal : '';
		var nipTxt = b.nip || '-';
		var kabkotaTxt = hasKelas ? getKabkotaKegiatan(pel) : 'Kepulauan Riau';
		var emailTxt = b.email || b.email_belajar || '-';
		var bankTxt = b.bank || '-';
		var rekeningTxt = b.rekening || '-';
		var jabatanTxt = b.jabatan || b.jenis_gtk || pel.jenis_gtk || '-';
		var sekolahTxt = b.sekolah || '-';
		var hpTxt = b.hp || '-';

		var today = new Date();
		var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
		var tglCetak = today.getDate() + ' ' + months[today.getMonth()] + ' ' + today.getFullYear();

		var ttlTxt = '-';
		var tglFmt = b.tanggal_lahir || '';
		if (tglFmt && /^\d{4}-\d{2}-\d{2}$/.test(tglFmt)) {
			var pDate = tglFmt.split('-');
			var mIdx = parseInt(pDate[1], 10) - 1;
			if (mIdx >= 0 && mIdx < 12) {
				tglFmt = parseInt(pDate[2], 10) + ' ' + months[mIdx] + ' ' + pDate[0];
			}
		}
		if (b.tempat_lahir && b.tempat_lahir !== '-' && tglFmt && tglFmt !== '-') {
			ttlTxt = b.tempat_lahir + ', ' + tglFmt;
		} else if (b.tempat_lahir && b.tempat_lahir !== '-') {
			ttlTxt = b.tempat_lahir;
		} else if (tglFmt && tglFmt !== '-') {
			ttlTxt = tglFmt;
		}

		var namaLengkap = formatNamaGelar(b.nama, b.gelar_depan, b.gelar_belakang);
		var bioRows = [
			['NAMA', namaLengkap],
			['NIP', nipTxt],
			['TEMPAT/TANGGAL LAHIR', ttlTxt],
			['PANGKAT/GOLONGAN', b.pangkat_golongan || '-'],
			['PENDIDIKAN TERAKHIR', b.pendidikan || '-'],
			['JENIS KELAMIN', b.jenis_kelamin || '-'],
			['AGAMA', b.agama || '-'],
			['JABATAN', jabatanTxt],
			['INSTANSI TEMPAT TUGAS', sekolahTxt],
			['ALAMAT INSTANSI', b.alamat_instansi || '-'],
			['NO. HP/WHATSAPP', hpTxt],
			['EMAIL', emailTxt],
			['NAMA BANK', bankTxt],
			['NOMOR REKENING', rekeningTxt]
		];

		var trRows = bioRows.map(function (r) {
			return '<tr>' +
				'<td class="lbl">' + esc(r[0]) + '</td>' +
				'<td class="sep">:</td>' +
				'<td class="val">' + esc(r[1] || '-') + '</td>' +
				'</tr>';
		}).join('');

		var kop = getKopHtml();

		var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>&nbsp;</title>' +
			'<style>' +
			'@page{size:A4 portrait;margin:0!important}' +
			'body{font-family:\'Times New Roman\',Times,Georgia,serif;margin:0!important;padding:1.2cm 1.5cm 1.2cm 1.5cm!important;box-sizing:border-box!important;color:#000;line-height:1.35;background:#fff}' +
			'.kgtk-kop-wrap{width:100%;text-align:center;margin:0 auto 14px}' +
			'.kgtk-kop-tbl{margin:0 auto;border-collapse:collapse;border:0;width:100%}' +
			'.kgtk-kop-tbl td{border:0!important;vertical-align:middle}' +
			'.kgtk-kop-tbl td.kgtk-kop-left{width:49%!important;text-align:right!important;padding:0 10px 0 0!important}' +
			'.kgtk-kop-tbl td.kgtk-kop-right{width:49%!important;text-align:left!important;padding:0 0 0 10px!important}' +
			'.kgtk-kop-tbl img{height:76px!important;max-height:76px!important;width:auto!important;display:inline-block!important;vertical-align:middle!important}' +
			'.title-box{width:85%;text-align:center;margin:6pt auto 10pt;font-family:\'Times New Roman\',Times,Georgia,serif}' +
			'.title-main{font-size:15pt;font-weight:bold;text-transform:uppercase;margin-bottom:4px;letter-spacing:0.5px}' +
			'.title-sub{font-size:13pt;line-height:1.3;margin-bottom:2px;font-weight:bold}' +
			'.title-date{font-size:13pt;margin-bottom:2px}' +
			'.title-loc{font-size:13pt;margin-bottom:10pt}' +
			'table.bio-box{width:85%;border-collapse:collapse;border:1.5px solid #000;margin:0 auto 14px}' +
			'table.bio-box td{padding:3.5px 10px;font-size:11.5pt;vertical-align:top;border:0!important}' +
			'td.lbl{width:34%}' +
			'td.sep{width:3%;text-align:center}' +
			'td.val{width:63%}' +
			'table.ttd-tbl{width:85%;border-collapse:collapse;margin:10px auto 0}' +
			'table.ttd-tbl td{border:0!important;vertical-align:top}' +
			'td.ttd-right{width:250px;text-align:center;font-size:12pt}' +
			'.space{height:50px}' +
			'@media print{body{padding:1.2cm 1.5cm 1.2cm 1.5cm!important}}' +
			'</style></head><body>' +
			kop +
			'<div class="title-box">' +
			'<div class="title-main">BIODATA ' + esc(peranUpper) + '</div>' +
			'<div class="title-sub">' + esc(pel.nama) + '</div>' +
			(tanggalTxt ? '<div class="title-date">' + esc(tanggalTxt) + '</div>' : '') +
			(lokasiTxt ? '<div class="title-loc">' + esc(lokasiTxt) + '</div>' : '') +
			'</div>' +
			'<table class="bio-box">' + trRows + '</table>' +
			'<table class="ttd-tbl"><tr><td>&nbsp;</td><td class="ttd-right">' +
			'<div>' + esc(kabkotaTxt) + ', ' + esc(tglCetak) + '</div>' +
			'<div class="space">&nbsp;</div>' +
			'<div><strong>' + esc(namaLengkap) + '</strong></div>' +
			'</td></tr></table>' +
			'<script>window.onload=function(){window.print();}<\/script>' +
			'</body></html>';

		var w = window.open('', '_blank', 'width=800,height=750');
		if (w) { w.document.write(html); w.document.close(); }
	}

	/* ---------- kerangka ---------- */
	var STEPS = ['Kode pelatihan', 'Identitas (NIK / NIP)', 'Biodata'];
	var LABELS = {
		loading: 'Memuat',
		beranda: 'Web Portal KGTK',
		kode: 'Langkah 1 \u00b7 Kode pelatihan',
		nik: 'Langkah 2 \u00b7 Identitas',
		'nik-verif': 'Langkah 2 \u00b7 Verifikasi pengisian otomatis',
		terdaftar: 'Status pendaftaran',
		biodata: 'Langkah 3 \u00b7 Biodata',
		sukses: 'Pendaftaran selesai',
		'biodata-saya': 'Biodata & Riwayat Saya'
	};
	var LABELS_ACARA = {
		loading: 'Memuat',
		beranda: 'Web Portal KGTK',
		kode: 'Langkah 1 \u00b7 Kode acara',
		nik: 'Langkah 2 \u00b7 Identitas',
		'nik-verif': 'Langkah 2 \u00b7 Verifikasi identitas',
		terdaftar: 'Status kehadiran',
		biodata: 'Langkah 3 \u00b7 Mengisi absen',
		sukses: 'Mengisi absen selesai',
		'biodata-saya': 'Biodata & Riwayat Saya'
	};
	function stepNow() {
		return { beranda: 1, kode: 1, loading: 1, nik: 2, 'nik-verif': 2, terdaftar: 2, biodata: 3, sukses: 4 }[S.view] || 1;
	}
	/** Kerangka halaman mengikuti gaya situs: header logo di atas, menu langkah di samping, banner gradien, label bagian, lalu isi. */
	function frame(content) {
		var isHomeView = (S.view === 'beranda');
		var isBioView = (S.view === 'biodata-saya');
		var isAcara = (S.info && S.info.jenis === 'acara');
		var now = stepNow();
		var currentSteps = isAcara ? ['Kode acara', 'Identitas (NIK)', 'Mengisi absen'] : STEPS;
		var steps = el('ol', { class: 'kgtk-steps' }, currentSteps.map(function (s, i) {
			var n = i + 1;
			return el('li', { class: !isBioView && !isHomeView && n < now ? 'is-done' : (!isBioView && !isHomeView && n === now ? 'is-now' : '') }, [el('span', { class: 'n', text: !isBioView && !isHomeView && n < now ? '\u2713' : String(n) }), s]);
		}));
		var side = el('aside', { class: 'kgtk-side kgtk-card' }, [el('div', { class: 'kgtk-side-title', text: isAcara ? 'Langkah mengisi absen' : 'Langkah pendaftaran' }), steps]);

		// Header atas dengan logo resmi Kemendikdasmen KGTK Kepulauan Riau
		var logoImg = el('img', {
			class: 'kgtk-top-header-logo',
			src: C.logoUrl || '',
			alt: 'Kementerian Pendidikan Dasar dan Menengah - KGTK Kepulauan Riau'
		});
		var brandWrap = el('div', { class: 'kgtk-top-header-brand' }, [
			logoImg,
			el('div', { class: 'kgtk-top-header-tagline' }, [
				el('div', { class: 'kgtk-tagline-title', text: 'KGTK Provinsi Kepulauan Riau' }),
				el('div', { class: 'kgtk-tagline-sub', text: 'Kantor Guru dan Tenaga Kependidikan' })
			])
		]);
		brandWrap.style.cursor = 'pointer';
		brandWrap.title = 'Kembali ke Beranda';
		brandWrap.addEventListener('click', function () {
			S.biodataData = null;
			S.biodataState = 'input';
			go('beranda');
		});

		var badgeText = 'Web Portal KGTK';
		if (isBioView) {
			badgeText = 'Biodata & Riwayat Guru';
		} else if (isAcara) {
			badgeText = 'Mengisi Absen Acara';
		} else if (!isHomeView) {
			badgeText = 'Pendaftaran Pelatihan Guru';
		}

		var portalBadge = el('div', { class: 'kgtk-top-header-badge' }, [
			el('span', { class: 'kgtk-badge-dot' }),
			el('span', { text: badgeText })
		]);

		var topHeader = el('header', { class: 'kgtk-top-header' }, [
			brandWrap,
			portalBadge
		]);

		var footerHelp = createFooterHelp();

		// Jika di halaman beranda / landasan awal, gunakan layout khusus tanpa sidebar langkah pendaftaran
		if (isHomeView) {
			var landingLayout = el('div', { class: 'kgtk-layout kgtk-layout--beranda' }, [content]);
			return [topHeader, landingLayout, footerHelp];
		}

		// Jika di halaman biodata & riwayat saya, gunakan layout simpel tanpa sidebar dan tanpa banner ganda
		if (isBioView) {
			var bioLayoutCls = 'kgtk-layout kgtk-layout--simple';
			if (S.biodataState === 'result') {
				bioLayoutCls += ' kgtk-layout--biodata-result';
			}
			var simpleLayout = el('div', { class: bioLayoutCls }, [content]);
			return [topHeader, simpleLayout, footerHelp];
		}

		var crumbHome = el('span', { class: 'kgtk-crumb', text: 'Beranda', style: 'cursor:pointer;' });
		crumbHome.addEventListener('click', function () { go('beranda'); });

		var crumbs = el('div', { class: 'kgtk-crumbs' }, [
			crumbHome,
			el('span', { class: 'kgtk-crumb-sep', text: '\u203a' }),
			el('span', { class: 'kgtk-crumb is-now', text: isAcara ? 'Mengisi Absen Acara' : 'Pendaftaran Pelatihan' })
		]);

		var iconBioSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;margin-right:6px;"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
		var pillBtn = el('button', { type: 'button', class: 'kgtk-hero-bio-btn kgtk-hero-bio-btn--compact', 'aria-label': 'Lihat Biodata dan Riwayat Saya' });
		pillBtn.innerHTML = iconBioSvg + '<span>Lihat Biodata & Riwayat Saya</span>';
		pillBtn.addEventListener('click', goBiodataSaya);

		var heroChildren;
		if (S.info && S.info.nama) {
			// Satukan Banner: Header Terpadu Pelatihan yang Ringkas & Padat
			var topBar = el('div', { class: 'kgtk-hero-top-bar' }, [crumbs]);
			var allKelasHero = S.info.kelas || [];
			var singleKelas = allKelasHero.length === 1 ? allKelasHero[0] : null;
			var kelasWithInfo = allKelasHero.length > 1 ? allKelasHero.filter(function (k) { return k && (k.tanggal || k.deadline_formatted); }) : [];
			var isMultiJadwal = kelasWithInfo.length > 0;
			var heroTanggal = (singleKelas && singleKelas.tanggal) ? singleKelas.tanggal : S.info.tanggal;
			var heroDeadline = S.info.deadline_formatted || (singleKelas && singleKelas.deadline_formatted ? singleKelas.deadline_formatted : '');
			// Jika jadwal berbeda tiap kelas, tanggal & batas daftar cukup ditampilkan di kartu kelas (hindari info ganda)
			if (isMultiJadwal) {
				heroTanggal = '';
				heroDeadline = '';
			}

			var metaItems = [];
			if (S.info.penyelenggara) {
				metaItems.push(el('div', { class: 'kgtk-hero-meta-item' }, [
					el('span', { class: 'kgtk-hero-meta-lbl', text: 'Penyelenggara: ' }),
					el('span', { class: 'kgtk-hero-meta-val', text: S.info.penyelenggara })
				]));
			}
			if (heroTanggal) {
				metaItems.push(el('div', { class: 'kgtk-hero-meta-item' }, [
					el('span', { class: 'kgtk-hero-meta-lbl', text: 'Tanggal: ' }),
					el('span', { class: 'kgtk-hero-meta-val', text: heroTanggal })
				]));
			}
			if (S.info.lokasi) {
				metaItems.push(el('div', { class: 'kgtk-hero-meta-item' }, [
					el('span', { class: 'kgtk-hero-meta-lbl', text: 'Lokasi: ' }),
					el('span', { class: 'kgtk-hero-meta-val', text: S.info.lokasi })
				]));
			}
			if (heroDeadline) {
				metaItems.push(el('div', { class: 'kgtk-hero-meta-item' }, [
					el('span', { class: 'kgtk-hero-meta-lbl', text: isAcara ? 'Batas Mengisi Absen: ' : 'Batas Pendaftaran: ' }),
					el('span', { class: 'kgtk-hero-meta-val', text: heroDeadline })
				]));
			}
			var metaRow = el('div', { class: 'kgtk-hero-meta-row' }, metaItems);
			var jadwalKelasBox = null;
			if (isMultiJadwal) {
				var jkCards = allKelasHero.map(function (k) {
					var isClosed = !!k.is_deadline_passed;
					var isFull = !isClosed && (typeof k.sisa === 'number' && k.sisa <= 0);
					var statusTxt = isClosed ? (isAcara ? 'Absen Ditutup' : 'Ditutup') : (isFull ? 'Penuh' : (isAcara ? 'Dibuka' : 'Dibuka'));
					var statusCls = isClosed ? 'is-closed' : (isFull ? 'is-full' : 'is-open');
					var batasTxt = k.deadline_formatted ? String(k.deadline_formatted).replace(/\s*pukul 23:59 WIB$/, '') : '';
					return el('div', { class: 'kgtk-jk-card ' + statusCls }, [
						el('div', { class: 'kgtk-jk-head' }, [
							el('span', { class: 'kgtk-jk-nama', text: (k.label || k.nama) }),
							el('span', { class: 'kgtk-jk-status', text: statusTxt })
						]),
						el('div', { class: 'kgtk-jk-tgl', text: k.tanggal || '-' }),
						batasTxt ? el('div', { class: 'kgtk-jk-batas', text: (isAcara ? 'Batas s.d. ' : 'Daftar s.d. ') + batasTxt }) : null
					]);
				});
				jadwalKelasBox = el('div', { class: 'kgtk-jk-wrap' }, [
					el('div', { class: 'kgtk-jk-title', text: isAcara ? 'Jadwal Kegiatan per Kategori/Ruang' : 'Jadwal Pelaksanaan per Kelas' }),
					el('div', { class: 'kgtk-jk-grid' }, jkCards)
				]);
			}

			var mainInfoChildren = [
				el('div', { class: 'kgtk-hero-title-row' }, [
					el('h1', { class: 'kgtk-hero-title-pelatihan', text: S.info.nama }),
					el('span', {
						class: 'kgtk-hero-status-pill' + (S.info.is_deadline_passed ? ' is-closed' : (!isAcara && S.info.penuh ? ' is-closed' : '')),
						text: isAcara ? (S.info.is_deadline_passed ? 'Absen Ditutup' : 'Mengisi Absen Dibuka') : (S.info.is_deadline_passed ? 'Pendaftaran Ditutup' : (S.info.penuh ? 'Kuota Penuh' : 'Pendaftaran Dibuka'))
					})
				]),
				metaRow
			];
			if (jadwalKelasBox) {
				mainInfoChildren.push(jadwalKelasBox);
			}

			heroChildren = [
				topBar,
				el('div', { class: 'kgtk-hero-main-info' }, mainInfoChildren)
			];
		} else {
			var heroWrap = el('div', { class: 'kgtk-hero-bio-wrap' }, [pillBtn]);
			heroChildren = [
				crumbs,
				el('h1', {}, ['Pendaftaran Pelatihan & ', el('span', { text: 'Mengisi Absen' })]),
				el('p', { text: 'Daftar pelatihan atau isi absen acara kegiatan guru dan tenaga kependidikan dengan kode kegiatan dan NIK.' }),
				heroWrap
			];
		}

		var hero = el('header', { class: 'kgtk-hero' + (S.info && S.info.nama ? ' kgtk-hero--unified' : '') }, heroChildren);
		var currentLabels = isAcara ? LABELS_ACARA : LABELS;
		var main = el('div', { class: 'kgtk-main' }, [hero, el('div', { class: 'kgtk-label', text: currentLabels[S.view] || '' }), content]);
		return [topHeader, el('div', { class: 'kgtk-layout' }, [side, main]), footerHelp];
	}
	function render() {
		try {
			var fn = {
				loading: vLoading,
				beranda: vBeranda,
				kode: vKode,
				nik: vNik,
				'nik-verif': vNikVerif,
				biodata: vBiodata,
				terdaftar: vTerdaftar,
				sukses: vSukses,
				'biodata-saya': vBiodataSaya
			}[S.view];
			if (!fn) { fn = vBeranda; }
			var content = fn();
			root.textContent = '';
			frame(content).forEach(function (n) { root.appendChild(n); });
		} catch (err) {
			console.error('KGTK Render Error:', err);
			var errCard = el('div', { class: 'kgtk-card kgtk-center' }, [
				el('p', { class: 'kgtk-alert', text: 'Terjadi kendala saat memuat halaman: ' + (err.message || 'Error') }),
				el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost', text: 'Muat Ulang Halaman' })
			]);
			var rBtn = errCard.querySelector('button');
			if (rBtn) { rBtn.addEventListener('click', function () { window.location.reload(); }); }
			root.textContent = '';
			root.appendChild(errCard);
		}
	}

	/* ---------- komponen ---------- */
	function infoCard(p) {
		var card = el('div', { class: 'kgtk-card kgtk-info' }, [el('h2', { text: p.nama })]);
		var rows = [['Penyelenggara', p.penyelenggara], ['Tanggal', p.tanggal], ['Lokasi', p.lokasi]];
		rows.forEach(function (r) {
			if (r[1]) { card.appendChild(el('div', { class: 'row' }, [el('span', { text: r[0] + ': ' }), r[1]])); }
		});
		var allKelasCard = p.kelas || [];
		var kelasWithInfo = allKelasCard.length > 1 ? allKelasCard.filter(function (k) { return k && (k.tanggal || k.deadline_formatted); }) : [];
		if (kelasWithInfo.length > 0) {
			var jkWrap = el('div', { class: 'row', style: 'margin-top:6px;' }, [
				el('span', { text: 'Jadwal & Batas Pendaftaran Per Kelas: ' })
			]);
			var jkList = el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;' });
			allKelasCard.forEach(function (k) {
				var isClosed = !!k.is_deadline_passed;
				var infoTxt = (k.label || k.nama);
				if (k.tanggal) { infoTxt += ' • ' + k.tanggal; }
				if (k.deadline_formatted) { infoTxt += ' (Batas: ' + k.deadline_formatted + ')'; }
				infoTxt += isClosed ? ' [Ditutup]' : ' [Dibuka]';
				jkList.appendChild(el('span', {
					style: 'display:inline-block;background:' + (isClosed ? '#fef2f2' : '#f1f5f9') + ';border:1px solid ' + (isClosed ? '#fecaca' : '#cbd5e1') + ';border-radius:6px;padding:3px 8px;font-size:12.5px;color:' + (isClosed ? '#991b1b' : '#1e293b') + ';',
					text: infoTxt
				}));
			});
			jkWrap.appendChild(jkList);
			card.appendChild(jkWrap);
		}
		card.appendChild(el('div', { class: 'kgtk-note', style: 'margin-top:12px;', text: 'Pendaftaran pelatihan dibuka, segera daftarkan diri anda' }));
		return card;
	}
	function detailList(items) {
		return el('dl', { class: 'kgtk-detail' }, items.map(function (i) { return el('div', {}, [el('dt', { text: i[0] }), el('dd', { text: i[1] })]); }));
	}
	function nomorBox(h) {
		if (h.peran === 'Undangan') {
			return el('div', { class: 'kgtk-nomor', style: 'background:#f0fdfa;color:#0d9488;border-color:#99f6e4;', text: 'Status: Kehadiran Tamu Undangan Berhasil Dicatat' });
		}
		if (h.nomor && h.slot > 0) {
			return el('div', { class: 'kgtk-nomor', text: 'Nomor urut: ' + h.nomor + ' dari ' + h.slot + ' slot ' + h.kelas_label });
		}
		if (h.nomor && h.kelas_label && h.kelas_label.indexOf('Menunggu') === -1) {
			return el('div', { class: 'kgtk-nomor', text: 'Nomor urut: ' + h.nomor + ' pada daftar hadir ' + h.peran + ' ' + h.kelas_label });
		}
		return el('div', { class: 'kgtk-nomor', text: 'Status: Berhasil Mendaftar' });
	}

	/* ---------- tampilan ---------- */
	function vLoading() { return el('div', { class: 'kgtk-card kgtk-center' }, [el('p', { class: 'kgtk-muted', text: 'Memuat data...' })]); }

	/**
	 * Halaman Landasan Awal (Landing Portal KGTK)
	 * Menyambut pengguna dengan ucapan selamat datang dan dua tombol aksi utama.
	 */
	function vBeranda() {
		// Hero Section dengan Ucapan Selamat Datang
		var badgeWrap = el('div', { class: 'kgtk-crumbs' }, [
			el('span', { class: 'kgtk-crumb is-now', text: 'PORTAL LAYANAN RESMI' }),
			el('span', { class: 'kgtk-crumb', text: 'KGTK KEPULAUAN RIAU' })
		]);

		var heroTitle = el('h1', {}, ['Selamat Datang di Web Portal ', el('span', { text: 'KGTK' })]);
		var heroSub = el('p', { text: 'Portal Layanan Guru dan Tenaga Kependidikan Provinsi Kepulauan Riau. Silakan pilih salah satu layanan di bawah ini:' });

		var hero = el('header', { class: 'kgtk-hero kgtk-hero--beranda' }, [
			badgeWrap,
			heroTitle,
			heroSub
		]);

		// Tombol 1: Daftar Pelatihan
		var iconDaftar = el('div', { class: 'kgtk-landing-icon kgtk-landing-icon--primary', 'aria-hidden': 'true' });
		iconDaftar.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
			'<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>' +
			'<rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>' +
			'<path d="M9 14l2 2 4-4"></path>' +
			'</svg>';

		var btnDaftar = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: 'Mulai Pendaftaran / Mengisi Absen' });

		var cardDaftar = el('div', { class: 'kgtk-landing-card kgtk-landing-card--primary' }, [
			iconDaftar,
			el('h3', { text: '1. Daftar Pelatihan & Mengisi Absen' }),
			el('p', { text: 'Daftarkan diri Anda pada pelatihan atau isi absen kehadiran acara KGTK dengan memasukkan kode kegiatan dari panitia.' }),
			btnDaftar
		]);

		cardDaftar.addEventListener('click', function () {
			go('kode');
		});

		// Tombol 2: Lihat Pelatihan Saya
		var iconBio = el('div', { class: 'kgtk-landing-icon kgtk-landing-icon--secondary', 'aria-hidden': 'true' });
		iconBio.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
			'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>' +
			'<polyline points="14 2 14 8 20 8"></polyline>' +
			'<line x1="16" y1="13" x2="8" y2="13"></line>' +
			'<line x1="16" y1="17" x2="8" y2="17"></line>' +
			'<polyline points="10 9 9 9 8 9"></polyline>' +
			'</svg>';

		var btnBio = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost kgtk-btn--block kgtk-btn--large', text: 'Buka Data & Riwayat Saya' });

		var cardBio = el('div', { class: 'kgtk-landing-card kgtk-landing-card--secondary' }, [
			iconBio,
			el('h3', { text: '2. Riwayat Pelatihan, Acara & Biodata' }),
			el('p', { text: 'Periksa status pendaftaran/kehadiran Anda, cetak biodata, atau lihat riwayat seluruh kegiatan yang pernah diikuti.' }),
			btnBio
		]);

		cardBio.addEventListener('click', function () {
			goBiodataSaya();
		});

		var grid = el('div', { class: 'kgtk-landing-grid' }, [cardDaftar, cardBio]);

		return el('div', { class: 'kgtk-beranda-wrap' }, [hero, grid]);
	}

	function vKode() {
		var btnBackHome = el('button', { type: 'button', class: 'kgtk-btn-back', text: '← Kembali ke Beranda' });
		btnBackHome.addEventListener('click', function () { go('beranda'); });

		var f = field('Kode Kegiatan / Pelatihan (sesuai surat undangan) *', 'kode', {
			type: 'text',
			maxlength: 20,
			autocapitalize: 'characters',
			autocomplete: 'off',
			placeholder: 'Contoh: KGTK-M7BD',
			required: true
		}, S.kode);
		var err = errBox();
		if (S.kodeError) { showErr(err, S.kodeError); S.kodeError = ''; }
		var btn = el('button', { type: 'submit', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: 'Lanjut ke Langkah Berikutnya' });

		var linkBio = el('button', { type: 'button', class: 'kgtk-link', text: 'Sudah pernah mendaftar atau mengisi absen? Klik di sini untuk Lihat Riwayat Saya' });
		linkBio.addEventListener('click', function () { goBiodataSaya(); });

		var iconSvgKode = el('div', { class: 'kgtk-card-icon-circle', 'aria-hidden': 'true' });
		iconSvgKode.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>';

		var form = el('form', { class: 'kgtk-card kgtk-card--senior', novalidate: true }, [
			el('div', { class: 'kgtk-card-header-clean' }, [
				iconSvgKode,
				el('div', {}, [
					el('h2', { text: 'Langkah 1: Masukkan Kode Kegiatan' }),
					el('p', { class: 'kgtk-card-desc', text: 'Silakan masukkan kode pelatihan atau kegiatan acara yang tertera pada surat undangan atau informasi dari panitia.' })
				])
			]),
			err, f.wrap, btn,
			el('div', { style: 'text-align:center;margin-top:16px;' }, [linkBio])
		]);
		f.input.addEventListener('input', function () { f.input.value = f.input.value.toUpperCase(); });
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			err.hidden = true;
			f.input.classList.remove('is-invalid');
			var kode = f.input.value.trim().toUpperCase();
			if (!/^[A-Z0-9-]{3,20}$/.test(kode)) {
				f.input.classList.add('is-invalid');
				var msg = !kode ? 'Kode kegiatan belum diisi.' : 'Format kode kegiatan tidak valid.';
				showErr(err, msg);
				kgtkAlert('Kode Belum Sesuai', msg + ' Silakan periksa kembali kode kegiatan yang Anda dapatkan dari panitia/undangan.', {
					type: 'warning',
					confirmText: 'Mengerti'
				}).then(function () {
					f.input.focus();
				});
				return;
			}
			busy(btn, true);
			getInfo(kode).then(function (d) {
				S.kode = kode;
				S.info = d;
				var isAcr = (d.jenis === 'acara');
				if (d.is_deadline_passed) {
					busy(btn, false, 'Lanjut ke Langkah Berikutnya');
					showErr(err, (isAcr ? 'Waktu pengisian absen untuk acara ini telah ditutup pada ' : 'Pendaftaran untuk pelatihan ini telah ditutup pada ') + (d.deadline_formatted || 'waktu yang ditentukan') + '.');
					kgtkAlert(isAcr ? 'Absen Sudah Ditutup' : 'Pendaftaran Sudah Ditutup', 'Batas waktu kegiatan "' + (d.nama || '') + '" telah berakhir pada ' + (d.deadline_formatted || 'waktu yang ditentukan') + '.\n\nPengisian data baru sudah tidak dapat dilakukan karena telah melewati batas waktu yang ditetapkan panitia.', {
						type: 'danger',
						confirmText: 'Mengerti'
					});
					return;
				}
				go('nik');
			})
				.catch(function (x) {
					busy(btn, false, 'Lanjut ke Langkah Berikutnya');
					showErr(err, x.message);
					kgtkAlert('Kode Tidak Ditemukan', x.message || 'Kegiatan tidak ditemukan. Pastikan kode yang dimasukkan sudah benar.', {
						type: 'danger',
						confirmText: 'Coba Lagi'
					});
				});
		});
		return el('div', {}, [btnBackHome, form]);
	}

	function vNik() {
		var isAcara = (S.info && S.info.jenis === 'acara');
		var customNote = (S.info && S.info.keterangan) ? String(S.info.keterangan).trim() : '';

		// Notifikasi pop up jika ada kelas yang sudah penuh atau ditutup
		if (S.info && S.info.kelas && S.info.kelas.length > 0 && !S.notifKelasPenuhShown) {
			var fullOrClosed = S.info.kelas.filter(function (k) {
				var isFull = typeof k.sisa === 'number' && k.sisa <= 0 && (typeof k.slot === 'number' && k.slot > 0);
				var isClosed = !!k.is_deadline_passed;
				return isFull || isClosed;
			});

			if (fullOrClosed.length > 0) {
				S.notifKelasPenuhShown = true;
				var items = fullOrClosed.map(function (k) {
					var isClosed = !!k.is_deadline_passed;
					var isFull = typeof k.sisa === 'number' && k.sisa <= 0 && (typeof k.slot === 'number' && k.slot > 0);
					var statusText = isClosed ? (isAcara ? 'Absen Ditutup' : 'Pendaftaran Ditutup') : 'Kuota Penuh';
					var detailText = '';
					if (isClosed && k.deadline_formatted) {
						detailText = ' (Batas: ' + k.deadline_formatted + ')';
					} else if (isFull && k.slot > 0) {
						detailText = ' (Kuota ' + k.slot + ' orang telah terisi)';
					}
					return {
						label: (k.label || k.nama),
						msg: statusText + detailText
					};
				});

				setTimeout(function () {
					kgtkAlert(
						'Pemberitahuan Kuota & Status Kelas',
						isAcara ? 'Mohon perhatian, beberapa kategori/ruang pada kegiatan acara ini telah PENUH atau DITUTUP' : 'Mohon perhatian, beberapa kelas pada pelatihan ini telah PENUH atau DITUTUP',
						{
							type: 'warning',
							confirmText: 'Saya Mengerti, Lanjutkan',
							errors: items,
							note: customNote,
							noteTitle: isAcara ? 'Catatan Panitia / Penempatan Kategori:' : 'Catatan Panitia / Penempatan Kelas:'
						}
					);
				}, 250);
			}
		}

		var btnBackKode = el('button', { type: 'button', class: 'kgtk-btn-back', text: isAcara ? '← Ganti Kode Acara' : '← Ganti Kode Pelatihan' });
		btnBackKode.addEventListener('click', function () {
			S.nik = '';
			S.nip = '';
			S.idType = 'nik';
			S.verifTipe = '';
			S.verifNilai = '';
			go('kode');
		});

		var activeType = (S.idType === 'nip') ? 'nip' : 'nik';
		var initVal = activeType === 'nip' ? (S.nip || '') : (S.nik || '');

		var tabNik = el('button', { type: 'button', class: 'kgtk-id-tab' + (activeType === 'nik' ? ' is-active' : ''), text: '🪪 Gunakan NIK (16 Digit)' });
		var tabNip = el('button', { type: 'button', class: 'kgtk-id-tab' + (activeType === 'nip' ? ' is-active' : ''), text: '👔 Gunakan NIP (18 Digit)' });
		var idTabs = el('div', { class: 'kgtk-id-tabs', role: 'tablist', 'aria-label': 'Pilih jenis nomor identitas' }, [tabNik, tabNip]);

		var f = field(activeType === 'nip' ? 'NIP (18 digit) *' : 'NIK (16 digit) *', 'nik', {
			type: 'text',
			inputmode: 'numeric',
			maxlength: 18,
			autocomplete: 'off',
			pattern: '[0-9]*',
			placeholder: activeType === 'nip' ? 'Contoh: 199602082025211022 (18 digit angka)' : 'Contoh: 2171012345678901 (16 digit angka)',
			required: true
		}, initVal);

		// Badge penghitung digit NIK/NIP secara real-time agar interaktif
		var digitCounter = el('span', { class: 'kgtk-nik-counter' });
		function updateNikCounter() {
			var targetLen = (activeType === 'nip') ? 18 : 16;
			var typeLabel = (activeType === 'nip') ? 'NIP' : 'NIK';
			var len = (f.input.value || '').length;
			if (len === targetLen) {
				digitCounter.textContent = '✓ ' + targetLen + ' / ' + targetLen + ' digit ' + typeLabel + ' lengkap';
				digitCounter.className = 'kgtk-nik-counter is-complete';
				f.input.classList.add('is-valid-nik');
			} else {
				digitCounter.textContent = len + ' / ' + targetLen + ' digit';
				digitCounter.className = 'kgtk-nik-counter';
				f.input.classList.remove('is-valid-nik');
			}
		}
		var lblSpan = f.wrap.querySelector('span');
		if (lblSpan) {
			var lblRow = el('div', { class: 'kgtk-nik-label-row' });
			lblSpan.parentNode.insertBefore(lblRow, lblSpan);
			lblRow.appendChild(lblSpan);
			lblRow.appendChild(digitCounter);
		}

		function applyIdMode(mode) {
			activeType = (mode === 'nip') ? 'nip' : 'nik';
			tabNik.classList.toggle('is-active', activeType === 'nik');
			tabNip.classList.toggle('is-active', activeType === 'nip');
			if (lblSpan) {
				lblSpan.textContent = (activeType === 'nip') ? 'NIP (18 digit) *' : 'NIK (16 digit) *';
			}
			f.input.placeholder = (activeType === 'nip')
				? 'Contoh: 199602082025211022 (18 digit angka)'
				: 'Contoh: 2171012345678901 (16 digit angka)';
			if (activeType === 'nik' && f.input.value.length > 16) {
				f.input.value = f.input.value.slice(0, 16);
			}
			updateNikCounter();
		}
		tabNik.addEventListener('click', function () {
			applyIdMode('nik');
			f.input.focus();
		});
		tabNip.addEventListener('click', function () {
			applyIdMode('nip');
			f.input.focus();
		});
		updateNikCounter();

		var err = errBox();
		var btn = el('button', { type: 'submit', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: isAcara ? 'Lanjut Mengisi Absen' : 'Lanjut Pendaftaran' });

		var noticeBox = null;
		if (customNote) {
			noticeBox = el('div', { class: 'kgtk-notice-box' });
			noticeBox.innerHTML =
				'<div class="kgtk-notice-box-title">' +
				'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
				'<span>' + (isAcara ? 'Catatan Panitia / Informasi Acara:' : 'Catatan Panitia / Informasi Pendaftaran:') + '</span>' +
				'</div>' +
				'<div class="kgtk-notice-box-body">' + esc(customNote) + '</div>';
		}

		var iconSvgNik = el('div', { class: 'kgtk-card-icon-circle', 'aria-hidden': 'true' });
		iconSvgNik.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="7" y1="15" x2="11" y2="15"/></svg>';

		var form = el('form', { class: 'kgtk-card kgtk-card--senior', novalidate: true }, [
			el('div', { class: 'kgtk-card-header-clean' }, [
				iconSvgNik,
				el('div', {}, [
					el('h2', { text: isAcara ? 'Verifikasi Identitas (NIK / NIP)' : 'Masukkan Nomor Identitas (NIK / NIP)' }),
					el('p', { class: 'kgtk-card-desc', text: isAcara ? 'Ketik 16 digit NIK atau 18 digit NIP Anda. Sistem otomatis mengecek apakah data Anda sudah tersimpan.' : 'Ketik 16 digit NIK atau 18 digit NIP Anda. Sistem otomatis mengecek apakah Anda sudah pernah mendaftar sebelumnya.' })
				])
			]),
			noticeBox,
			err,
			idTabs,
			f.wrap,
			btn
		]);

		f.input.addEventListener('input', function () {
			f.input.value = f.input.value.replace(/\D/g, '').slice(0, 18);
			// Auto-switch ke mode NIP jika mengetik/paste lebih dari 16 angka
			if (activeType === 'nik' && f.input.value.length > 16) {
				applyIdMode('nip');
			} else {
				updateNikCounter();
			}
			S.verifTipe = '';
			S.verifNilai = '';
		});
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			err.hidden = true;
			f.input.classList.remove('is-invalid');
			var val = f.input.value.trim();
			var isNipMode = (activeType === 'nip');
			var targetLen = isNipMode ? 18 : 16;
			var typeLabel = isNipMode ? 'NIP' : 'NIK';
			if (val.length !== targetLen || !/^\d+$/.test(val)) {
				f.input.classList.add('is-invalid');
				var msgNik = !val
					? (typeLabel + ' belum diisi.')
					: (typeLabel + ' harus terdiri dari ' + targetLen + ' digit angka (saat ini ' + val.length + ' digit).');
				showErr(err, msgNik);
				kgtkAlert(typeLabel + ' Belum Sesuai', msgNik + (isNipMode ? ' Pastikan 18 digit NIP Anda sudah benar, atau pilih tab NIK jika ingin mendaftar dengan NIK.' : ' Silakan periksa kembali Nomor Induk Kependudukan pada KTP Anda.'), {
					type: 'warning',
					confirmText: 'Periksa ' + typeLabel
				}).then(function () {
					f.input.focus();
				});
				return;
			}
			S.idType = activeType;
			if (isNipMode) {
				S.nip = val;
				S.nik = '';
			} else {
				S.nik = val;
				S.nip = '';
			}
			busy(btn, true);
			cekNikOrNip(val, activeType).catch(function (x) {
				busy(btn, false, isAcara ? 'Lanjut Mengisi Absen' : 'Lanjut Pendaftaran');
				showErr(err, x.message);
				kgtkAlert('Pemeriksaan Gagal', x.message || 'Terjadi kesalahan saat memeriksa data.', {
					type: 'danger',
					confirmText: 'Tutup'
				});
			});
		});

		// Kartu pintas interaktif "Lihat Biodata & Riwayat Saya" yang menonjol & mudah dilihat
		var bioShortcutIcon = el('div', { class: 'kgtk-bio-shortcut-icon', 'aria-hidden': 'true' });
		bioShortcutIcon.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

		var bioShortcut = el('div', {
			class: 'kgtk-bio-shortcut',
			role: 'button',
			tabindex: '0',
			'aria-label': 'Lihat Biodata dan Riwayat Pelatihan Saya'
		}, [
			bioShortcutIcon,
			el('div', { class: 'kgtk-bio-shortcut-body' }, [
				el('div', { class: 'kgtk-bio-shortcut-title', text: 'Lihat Biodata & Riwayat Saya' }),
				el('div', { class: 'kgtk-bio-shortcut-desc', text: 'Cek bukti pendaftaran, ubah biodata, atau lihat seluruh kegiatan yang pernah Anda ikuti.' })
			]),
			el('div', { class: 'kgtk-bio-shortcut-cta' }, [
				el('span', { text: 'Buka' }),
				el('span', { class: 'kgtk-bio-shortcut-arrow', text: '→' })
			])
		]);
		bioShortcut.addEventListener('click', function () { goBiodataSaya(); });
		bioShortcut.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				goBiodataSaya();
			}
		});

		return el('div', {}, [btnBackKode, bioShortcut, form]);
	}

	function vNikVerif() {
		var isAcara = (S.info && S.info.jenis === 'acara');
		var isNipMode = (S.idType === 'nip');
		var idLabel = isNipMode ? 'NIP' : 'NIK';
		var btnBackNik = el('button', { type: 'button', class: 'kgtk-btn-back', text: '← Kembali' });
		btnBackNik.addEventListener('click', function () {
			S.verifTipe = '';
			S.verifNilai = '';
			go('nik');
		});

		var err = errBox();
		var fVal = field('Masukkan No. HP / WhatsApp atau Email Anda', 'f-vval', {
			type: 'text',
			required: true,
			autocomplete: 'off',
			placeholder: 'Ketik No. HP (0812...) atau Email yang pernah didaftarkan'
		});

		var btnVerifText = isAcara ? 'Lanjut Mengisi Presensi' : 'Lanjut Pendaftaran Pelatihan';
		var btnVerif = el('button', {
			type: 'submit',
			class: 'kgtk-btn kgtk-btn-action-tarik',
			text: btnVerifText
		});

		var btnFallback = el('button', {
			type: 'button',
			class: 'kgtk-link',
			text: isAcara ? 'Isi data presensi baru secara manual' : 'Isi formulir baru secara manual'
		});
		btnFallback.addEventListener('click', function () {
			S.verifTipe = '';
			S.verifNilai = '';
			S.form = emptyForm();
			if (S.nip) { S.form.nip = S.nip; }
			go('biodata');
		});

		var boxSudah = el('div', { class: 'kgtk-verif-box kgtk-verif-box--sudah' }, [
			el('div', { class: 'kgtk-verif-badge-row' }, [
				el('span', { class: 'kgtk-verif-badge kgtk-verif-badge--found', text: '✓ DATA SUDAH TERDAFTAR' })
			]),
			el('div', { class: 'kgtk-verif-title', text: idLabel + ' Anda Sudah Terdaftar di Sistem!' }),
			el('p', {
				class: 'kgtk-verif-desc',
				text: isAcara
					? 'Biodata Anda sudah tersimpan. Tinggal masukkan No. HP atau Email yang pernah didaftarkan di bawah ini untuk langsung melanjutkan presensi acara.'
					: 'Biodata Anda sudah tersimpan. Tinggal masukkan No. HP atau Email yang pernah didaftarkan di bawah ini untuk langsung melanjutkan pendaftaran pelatihan.'
			}),
			fVal.wrap,
			btnVerif
		]);

		var fallbackBox = el('div', { class: 'kgtk-verif-fallback' }, [
			el('span', { text: 'No. HP atau Email lama sudah tidak aktif? ' }),
			btnFallback
		]);

		var form = el('form', { class: 'kgtk-card kgtk-card--senior', novalidate: true }, [
			err,
			boxSudah,
			fallbackBox
		]);

		form.addEventListener('submit', function (e) {
			e.preventDefault();
			err.hidden = true;
			var nilai = fVal.input.value.trim();
			if (!nilai) { return showErr(err, 'Masukkan No. HP atau Email yang pernah didaftarkan.'); }
			var tipe = nilai.indexOf('@') > -1 ? 'email' : 'hp';
			busy(btnVerif, true);
			var verifPayload = {
				kode: S.kode,
				id_type: isNipMode ? 'nip' : 'nik',
				nik: isNipMode ? '' : S.nik,
				nip: isNipMode ? S.nip : '',
				tipe: tipe,
				nilai: nilai
			};
			api('public/cek-nik', 'POST', verifPayload).then(function (d) {
				S.info = d.pelatihan; S.cek = d;
				if (d.status === 'terdaftar') {
					S.verifTipe = '';
					S.verifNilai = '';
					S.hasil = d.hasil;
					return go('terdaftar');
				}
				if (d.guru) {
					S.verifTipe = tipe;
					S.verifNilai = nilai;
					if (d.guru.nik && /^\d{16}$/.test(String(d.guru.nik))) {
						S.nik = String(d.guru.nik);
					}
					if (d.guru.nip) {
						S.nip = String(d.guru.nip);
					}
					S.form = Object.assign(emptyForm(), d.guru);
					if (S.nip && !S.form.nip) { S.form.nip = S.nip; }
				} else {
					S.verifTipe = '';
					S.verifNilai = '';
					S.form = emptyForm();
					if (S.nip) { S.form.nip = S.nip; }
				}
				go('biodata');
			}).catch(function (x) {
				busy(btnVerif, false, btnVerifText);
				var pesan = x.message || 'Terjadi kesalahan.';
				if (pesan.indexOf('Data tidak cocok') > -1) {
					pesan = 'No. HP / Email tidak cocok dengan data yang tersimpan untuk ' + idLabel + ' ini. Periksa kembali atau klik tautan isi formulir baru di bawah.';
				}
				showErr(err, pesan);
			});
		});

		return el('div', {}, [btnBackNik, form]);
	}

	/** Cek NIK atau NIP lalu arahkan ke tampilan yang sesuai. */
	function cekNikOrNip(val, idType) {
		S.verifTipe = '';
		S.verifNilai = '';
		idType = (idType === 'nip') ? 'nip' : 'nik';
		var payload = {
			kode: S.kode,
			id_type: idType,
			nik: idType === 'nik' ? val : '',
			nip: idType === 'nip' ? val : ''
		};
		return api('public/cek-nik', 'POST', payload).then(function (d) {
			S.info = d.pelatihan; S.cek = d;
			S.idType = idType;
			if (idType === 'nip') {
				S.nip = val;
				S.nik = (d.guru && d.guru.nik && /^\d{16}$/.test(String(d.guru.nik))) ? String(d.guru.nik) : '';
			} else {
				S.nik = val;
				S.nip = (d.guru && d.guru.nip) ? String(d.guru.nip) : '';
			}
			if (d.status === 'terdaftar') { S.hasil = d.hasil; return go('terdaftar'); }
			if (d.guru) {
				S.form = Object.assign(emptyForm(), d.guru);
				if (S.nip && !S.form.nip) { S.form.nip = S.nip; }
				go('biodata');
			} else if (d.nik_terdaftar) {
				S.form = emptyForm();
				if (S.nip) { S.form.nip = S.nip; }
				go('nik-verif');
			} else {
				S.form = emptyForm();
				if (S.nip) { S.form.nip = S.nip; }
				go('biodata');
			}
		});
	}

	function cekNik(nik) {
		return cekNikOrNip(nik, 'nik');
	}

	function digitsOnly(input, max) { input.addEventListener('input', function () { input.value = input.value.replace(/\D/g, '').slice(0, max); }); }

	function vBiodata() {
		var isAcara = (S.info && S.info.jenis === 'acara');
		var btnBackVerif = el('button', { type: 'button', class: 'kgtk-btn-back', text: '← Kembali ke Langkah Sebelumnya' });
		btnBackVerif.addEventListener('click', function () {
			go(S.cek && (S.cek.guru || S.cek.nik_terdaftar) ? 'nik-verif' : 'nik');
		});

		var baru = !S.cek || !S.cek.guru, F = S.form;
		var err = errBox();
		var hasValidNik = /^\d{16}$/.test(String(S.nik || ''));
		var fn = hasValidNik
			? field('NIK', 'f-nik', { type: 'text', readonly: true }, S.nik)
			: field('NIK (16 digit) *', 'f-nik', { type: 'text', inputmode: 'numeric', maxlength: 16, required: true, autocomplete: 'off', placeholder: '16 digit angka NIK sesuai KTP' }, F.nik || '');
		if (!hasValidNik) {
			digitsOnly(fn.input, 16);
		}

		var lblNama = el('span', {}, [
			el('span', { text: 'Nama *' }),
			el('small', { style: 'color:#dc2626;font-size:12.5px;font-weight:normal;margin-left:4px;', text: 'Hanya nama tanpa gelar' })
		]);
		var fnama = field(lblNama, 'f-nama', { type: 'text', maxlength: 100, required: true, autocomplete: 'name', placeholder: 'Anggy Putri Oktavia' }, F.nama);

		var fgelarDepan = field('Gelar Depan', 'f-gelar-depan', { type: 'text', maxlength: 30, placeholder: 'mis. Dr. / Drs.' }, F.gelar_depan);
		var fgelarBelakang = field('Gelar Belakang', 'f-gelar-belakang', { type: 'text', maxlength: 50, placeholder: 'mis. S.Pd. / S.I.Kom' }, F.gelar_belakang);
		var rowGelar = el('div', { class: 'kgtk-row2' }, [fgelarDepan.wrap, fgelarBelakang.wrap]);

		var lblNip = el('span', {}, [
			el('span', { text: 'NIP' }),
			el('small', { style: 'color:#dc2626;font-size:12.5px;font-weight:normal;margin-left:4px;', text: ' *Hanya angka, tanpa spasi atau karakter lain' })
		]);
		var fnip = field(lblNip, 'f-nip', { type: 'text', inputmode: 'numeric', maxlength: 18, autocomplete: 'off', placeholder: '199602082025211022' }, F.nip || S.nip || '');
		digitsOnly(fnip.input, 18);

		var ftempat = field('Tempat Lahir *', 'f-tempat-lahir', { type: 'text', maxlength: 80, required: true }, F.tempat_lahir);
		var ftgl = field('Tanggal Lahir *', 'f-tanggal-lahir', { type: 'date', required: true }, F.tanggal_lahir);
		var rowTtl = el('div', { class: 'kgtk-row2' }, [ftempat.wrap, ftgl.wrap]);

		var jkOpts = [{ value: '', text: '-- Pilih Jenis Kelamin --' }].concat(
			JENIS_KELAMIN.map(function (k) { return { value: k, text: k }; })
		);
		var fjk = selectField('Jenis Kelamin *', 'f-jenis-kelamin', jkOpts, F.jenis_kelamin);

		var agOpts = [{ value: '', text: '-- Pilih Agama --' }].concat(
			AGAMA.map(function (a) { return { value: a, text: a }; })
		);
		var fagama = selectField('Agama *', 'f-agama', agOpts, F.agama);
		var rowJkAgama = el('div', { class: 'kgtk-row2' }, [fjk.wrap, fagama.wrap]);

		var pangkatCfg = resolvePangkatSelect(F.pangkat_golongan);
		var fpangkat = selectField('Pangkat / Golongan *', 'f-pangkat', pangkatCfg.opts, pangkatCfg.value);

		var falamat = textareaField('Alamat Rumah / Tempat Tinggal *', 'f-alamat', { rows: 2, maxlength: 500, required: true, placeholder: 'Alamat tempat tinggal / domisili' }, F.alamat);
		var falamatInstansi = textareaField('Alamat Sekolah / Instansi *', 'f-alamat-instansi', { rows: 2, maxlength: 500, required: true, placeholder: 'Alamat lengkap instansi / tempat bertugas' }, F.alamat_instansi);

		var pendOpts = [{ value: '', text: '-- Pilih Pendidikan Terakhir --' }].concat(
			PENDIDIKAN.map(function (p) { return { value: p, text: p }; })
		);
		var fpendidikan = selectField('Pendidikan Terakhir *', 'f-pendidikan', pendOpts, F.pendidikan === 'D4 / S1' ? 'S1' : F.pendidikan);

		var fbank = field('Nama Bank *', 'f-bank', { type: 'text', maxlength: 60, placeholder: 'mis. Bank Riau Kepri Syariah / BRI / Mandiri', required: true }, F.bank);
		var frek = field('Nomor Rekening *', 'f-rekening', { type: 'text', maxlength: 50, inputmode: 'numeric', required: true }, F.rekening);
		digitsOnly(frek.input, 50);
		var rowBank = el('div', { class: 'kgtk-row2' }, [fbank.wrap, frek.wrap]);

		var fnpwp = field('NPWP (opsional)', 'f-npwp', { type: 'text', maxlength: 30, autocomplete: 'off' }, F.npwp);
		var fpengalaman = textareaField('Pengalaman Jabatan', 'f-pengalaman-jabatan', { rows: 2, maxlength: 255, required: false, placeholder: 'Contoh: Guru Kelas (5 Tahun), Wakasek (2 Tahun)' }, F.pengalaman_jabatan);

		// Kabupaten/kota lalu sekolah (dari data sekolah yang diimpor admin). Pada Acara: instansi selalu diketik manual.
		var sek = window.KGTKSekolah.create({ root: API, kabkota: S.info.kabkota || [], manualOnly: isAcara });
		sek.setValue({ kabkota: F.kabkota, sekolah_id: F.sekolah_id, sekolah: F.sekolah });

		// Peran: Guru mendaftar pelatihan tanpa dibatasi slot per kelas. Penempatan kelas dipilihkan admin.
		var activePeranList = (S.info && Array.isArray(S.info.peran_list) && S.info.peran_list.length) ? S.info.peran_list : PERAN;
		var opts = activePeranList.map(function (p) { return el('option', { value: p, text: p }); });
		var sel = el('select', { class: 'kgtk-input', id: 'f-peran' }, opts);
		sel.value = activePeranList.indexOf(F.peran) > -1 ? F.peran : 'Peserta';
		var peran = el('label', { class: 'kgtk-field', for: 'f-peran' }, [el('span', { text: 'Peran *' }), sel]);

		// Jabatan: pada Pelatihan (jika peran adalah Peserta) berupa dropdown + Lainnya; pada Acara berupa input manual di bawah NIP
		var gtkOpts = [el('option', { value: '', text: '-- Pilih Jabatan --' })].concat(
			JABATAN.map(function (g) { return el('option', { value: g, text: g }); })
		);
		var selGtk = el('select', { class: 'kgtk-input', id: 'f-jenis-gtk' }, gtkOpts);
		var rawJabatan = String(F.jabatan || F.jenis_gtk || '').trim();
		if (rawJabatan === '-') { rawJabatan = ''; }
		var fjabatanAcara = field('Jabatan *', 'f-jabatan-acara', {
			type: 'text',
			maxlength: 100,
			required: isAcara,
			placeholder: 'Ketik jabatan Anda (mis. Guru, Kepala Sekolah, Staf, Analis, dll.)',
			autocomplete: 'off'
		}, rawJabatan);
		var initGtkManual = '';
		if (F.jabatan_pilihan === 'Lainnya') {
			selGtk.value = 'Lainnya';
			initGtkManual = String(F.jabatan_manual || rawJabatan || '').trim();
			if (initGtkManual === 'Lainnya') { initGtkManual = ''; }
		} else if (rawJabatan && JABATAN.indexOf(rawJabatan) === -1) {
			selGtk.value = 'Lainnya';
			initGtkManual = rawJabatan;
		} else {
			selGtk.value = JABATAN.indexOf(rawJabatan) > -1 ? rawJabatan : '';
		}
		var inpGtkManual = el('input', {
			type: 'text',
			class: 'kgtk-input',
			id: 'f-jenis-gtk-manual',
			maxlength: 100,
			placeholder: 'Ketik jabatan Anda (mis. Staf, Analis, Dosen, dll.)',
			value: initGtkManual,
			autocomplete: 'off'
		});
		var lblGtkSelect = el('label', { class: 'kgtk-field', for: 'f-jenis-gtk' }, [el('span', { text: 'Jabatan *' }), selGtk]);
		var lblGtkManual = el('label', {
			class: 'kgtk-field',
			for: 'f-jenis-gtk-manual',
			id: 'wrap-jenis-gtk-manual',
			style: selGtk.value === 'Lainnya' ? '' : 'display:none;'
		}, [el('span', { text: 'Tulis Jabatan *' }), inpGtkManual]);
		selGtk.addEventListener('change', function () {
			if (selGtk.value === 'Lainnya') {
				lblGtkManual.style.display = '';
				setTimeout(function () { inpGtkManual.focus(); }, 20);
			} else {
				lblGtkManual.style.display = 'none';
			}
		});
		var wrapGtk = el('div', { id: 'wrap-jenis-gtk' }, [lblGtkSelect, lblGtkManual]);

		var fnuptk = field('NUPTK (isi jika ada)', 'f-nuptk', { type: 'text', inputmode: 'numeric', maxlength: 16, autocomplete: 'off' }, F.nuptk || F.nisn);
		var fsimpkb = field('SIMPKB (isi jika ada)', 'f-simpkb', { type: 'text', maxlength: 100, autocomplete: 'off' }, F.simpkb || F.email_guru);
		digitsOnly(fnuptk.input, 16);
		var rowNupSimp = el('div', { class: 'kgtk-row2' }, [fnuptk.wrap, fsimpkb.wrap]);

		var fhp = field('No. HP/WhatsApp *', 'f-hp', { type: 'tel', maxlength: 20, required: true, autocomplete: 'tel', inputmode: 'tel' }, F.hp);
		var fmail = field('Email *', 'f-email', { type: 'email', maxlength: 100, required: true, autocomplete: 'email' }, F.email);
		var lblBelajar = el('span', {}, [el('span', { text: 'Email belajar.id ' }), el('small', { style: 'color:#64748b;font-weight:normal;', text: '(opsional / tidak wajib)' })]);
		var fbel = field(lblBelajar, 'f-belajar', { type: 'email', maxlength: 100, required: false, placeholder: 'nama@belajar.id (kosongkan bila tidak ada)', autocomplete: 'off' }, F.email_belajar);
		var secKeuangan = el('div', { class: 'kgtk-form-section-title', text: 'Keuangan & Data Pelengkap' });

		function updatePeranVisibility() {
			if (isAcara) {
				if (peran) { peran.style.display = 'none'; }
				if (wrapGtk) { wrapGtk.style.display = 'none'; }
				sel.value = 'Peserta';
				if (fbel && fbel.input) {
					fbel.input.required = false;
					fbel.input.placeholder = 'nama@belajar.id (kosongkan bila tidak ada)';
				}
				if (fbank && fbank.input) { fbank.input.required = false; }
				if (frek && frek.input) { frek.input.required = false; }
				if (fpengalaman && fpengalaman.input) { fpengalaman.input.required = false; }
				fn.wrap.style.display = '';
				fn.wrap.querySelector('span').textContent = 'NIK (16 digit) *';
				fnip.wrap.querySelector('span').innerHTML = 'NIP <small style="color:#64748b;font-weight:normal;">(hanya angka, kosongkan jika belum ada)</small>';
				fnip.input.required = false;
				return;
			}
			var isPeserta = sel.value === 'Peserta';
			var isPanitia = sel.value === 'Panitia';
			if (wrapGtk) {
				wrapGtk.style.display = isPeserta ? '' : 'none';
				if (!isPeserta) {
					selGtk.value = '';
					lblGtkManual.style.display = 'none';
				}
			}
			// Khusus Panitia: sembunyikan nama bank, nomor bank, email belajar.id, nuptk, simpkb, pengalaman jabatan, npwp
			if (secKeuangan) { secKeuangan.style.display = isPanitia ? 'none' : ''; }
			if (rowBank) { rowBank.style.display = isPanitia ? 'none' : ''; }
			if (fnpwp && fnpwp.wrap) { fnpwp.wrap.style.display = isPanitia ? 'none' : ''; }
			if (fpengalaman && fpengalaman.wrap) { fpengalaman.wrap.style.display = isPanitia ? 'none' : ''; }
			if (rowNupSimp) { rowNupSimp.style.display = isPanitia ? 'none' : ''; }
			if (fbel && fbel.wrap) { fbel.wrap.style.display = isPanitia ? 'none' : ''; }

			if (fbank && fbank.input) { fbank.input.required = !isPanitia; }
			if (frek && frek.input) { frek.input.required = !isPanitia; }
			if (fpengalaman && fpengalaman.input) {
				fpengalaman.input.required = false;
				if (fpengalaman.wrap && fpengalaman.wrap.querySelector('span')) {
					fpengalaman.wrap.querySelector('span').innerHTML = isPeserta ? 'Pengalaman Jabatan' : 'Pengalaman / Profesi';
				}
				fpengalaman.input.placeholder = isPeserta
					? 'Contoh: Guru Kelas (5 Tahun), Wakasek (2 Tahun)'
					: 'Contoh: Dosen / Widyaprada / Praktisi IT / Konsultan (5 Tahun)';
			}
			if (fbel && fbel.input) {
				fbel.input.required = false;
				if (fbel.wrap && fbel.wrap.querySelector('span')) {
					fbel.wrap.querySelector('span').innerHTML = 'Email belajar.id <small style="color:#64748b;font-weight:normal;">(opsional / tidak wajib)</small>';
				}
				fbel.input.placeholder = 'nama@belajar.id (kosongkan bila tidak ada)';
			}

			// Label NIK & NIP
			fn.wrap.style.display = '';
			fn.wrap.querySelector('span').textContent = 'NIK (16 digit) *';
			if (isPanitia) {
				fnip.wrap.querySelector('span').innerHTML = 'NIP <small style="color:#64748b;font-weight:normal;">(opsional bila ada)</small>';
				fnip.input.required = false;
			} else {
				fnip.wrap.querySelector('span').innerHTML = 'NIP <small style="color:#64748b;font-weight:normal;">(hanya angka, kosongkan jika belum ada)</small>';
				fnip.input.required = false;
			}
		}
		sel.addEventListener('change', updatePeranVisibility);
		updatePeranVisibility();

		var checkSetuju = el('input', { type: 'checkbox', id: 'f-setuju-kirim', value: '1' });
		var labelSetuju = el('label', { class: 'kgtk-checkbox-label', style: 'display:flex;align-items:flex-start;gap:8px;margin:16px 0;font-size:13px;line-height:1.4;cursor:pointer;' }, [
			checkSetuju,
			el('span', { text: isAcara ? 'Saya bersedia menerima pemberitahuan kegiatan acara melalui email atau WhatsApp.' : 'Saya bersedia menerima pemberitahuan pelatihan melalui email atau WhatsApp.' })
		]);

		var btn = el('button', { type: 'submit', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: isAcara ? 'Kirim / Simpan Absensi Kehadiran' : 'Kirim Pendaftaran Pelatihan' });
		var back = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost kgtk-btn--block kgtk-btn--large', style: 'margin-top:12px;', text: '← Kembali ke Langkah Sebelumnya' });

		var customNoteBio = (S.info && S.info.keterangan) ? String(S.info.keterangan).trim() : '';
		var noticeBoxBio = null;
		if (customNoteBio) {
			noticeBoxBio = el('div', { class: 'kgtk-notice-box' });
			noticeBoxBio.innerHTML =
				'<div class="kgtk-notice-box-title">' +
				'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
				'<span>' + (isAcara ? 'Catatan Panitia / Informasi Acara:' : 'Catatan Panitia / Informasi Pendaftaran:') + '</span>' +
				'</div>' +
				'<div class="kgtk-notice-box-body">' + esc(customNoteBio) + '</div>';
		}

		var newBannerBio = null;
		if (baru && S.cek && S.cek.nik_terdaftar === false) {
			var idBioLabel = (S.idType === 'nip') ? 'NIP' : 'NIK';
			newBannerBio = el('div', { class: 'kgtk-biodata-new-banner' }, [
				el('div', { class: 'kgtk-verif-badge-row' }, [
					el('span', { class: 'kgtk-verif-badge kgtk-verif-badge--belum', text: 'PENDAFTAR BARU' }),
					el('span', { class: 'kgtk-verif-pill-new', text: 'Formulir Pendaftaran Baru' })
				]),
				el('p', {
					class: 'kgtk-biodata-new-banner-text',
					text: isAcara
						? (idBioLabel + ' Anda belum terdaftar di sistem. Silakan lengkapi formulir presensi baru di bawah ini.')
						: (idBioLabel + ' Anda belum terdaftar di sistem. Silakan lengkapi formulir pendaftaran baru di bawah ini.')
				})
			]);
		}

		var form = el('form', { class: 'kgtk-card kgtk-card--senior', novalidate: true }, [
			newBannerBio,
			el('h2', { text: isAcara ? (baru ? 'Lengkapi Data Mengisi Absen' : 'Periksa Data Mengisi Absen') : (baru ? 'Lengkapi biodata' : 'Periksa biodata') }),
			el('p', { class: 'kgtk-muted', text: isAcara ? (baru ? 'Isi data diri Anda untuk mengisi absen kehadiran. Tanda * wajib diisi.' : 'Data Anda tersimpan dari kegiatan sebelumnya. Perbarui bila ada yang berubah. Tanda * wajib diisi.') : (baru ? 'Isi data diri Anda untuk mendaftar. Tanda * wajib diisi.' : 'Data tersimpan dari pendaftaran sebelumnya. Perbarui bila ada yang berubah. Tanda * wajib diisi.') }),
			noticeBoxBio,
			err,
			fnama.wrap,
			fn.wrap,
			rowGelar,
			fnip.wrap,
			fhp.wrap,
			el('div', { class: 'kgtk-form-section-title', text: isAcara ? 'Jabatan & Instansi' : 'Peran & Instansi' }),
			isAcara ? null : peran,
			isAcara ? fjabatanAcara.wrap : wrapGtk,
			sek.node,
			falamatInstansi.wrap,
			el('div', { class: 'kgtk-form-section-title', text: 'Kepegawaian & Pendidikan' }),
			fpangkat.wrap,
			fpendidikan.wrap,
			fpengalaman.wrap,
			el('div', { class: 'kgtk-form-section-title', text: 'Data Pribadi' }),
			rowTtl,
			rowJkAgama,
			falamat.wrap,
			secKeuangan,
			rowBank,
			fnpwp.wrap,
			rowNupSimp,
			el('div', { class: 'kgtk-form-section-title', text: 'Email' }),
			fmail.wrap,
			fbel.wrap,
			labelSetuju,
			btn,
			back
		]);
		back.addEventListener('click', function () {
			S.verifTipe = '';
			S.verifNilai = '';
			go(S.cek && (S.cek.guru || S.cek.nik_terdaftar) ? 'nik-verif' : 'nik');
		});

		form.addEventListener('input', function (e) {
			if (e.target && e.target.classList) {
				e.target.classList.remove('is-invalid');
			}
		});
		form.addEventListener('change', function (e) {
			if (e.target && e.target.classList) {
				e.target.classList.remove('is-invalid');
			}
		});

		var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			err.hidden = true;
			var resolvedGtk = isAcara
				? fjabatanAcara.input.value.trim()
				: (sel.value === 'Peserta' ? (selGtk.value === 'Lainnya' ? inpGtkManual.value.trim() : selGtk.value) : '');
			var v = {
				nama: fnama.input.value.trim(),
				gelar_depan: fgelarDepan.input.value.trim(),
				gelar_belakang: fgelarBelakang.input.value.trim(),
				tempat_lahir: ftempat.input.value.trim(),
				tanggal_lahir: ftgl.input.value.trim(),
				jenis_kelamin: fjk.input.value,
				agama: fagama.input.value,
				pangkat_golongan: fpangkat.input.value.trim(),
				alamat: falamat.input.value.trim(),
				alamat_instansi: falamatInstansi.input.value.trim(),
				pendidikan: fpendidikan.input.value,
				bank: fbank.input.value.trim(),
				rekening: frek.input.value.trim(),
				npwp: fnpwp.input.value.trim(),
				pengalaman_jabatan: fpengalaman.input.value.trim(),
				peran: isAcara ? 'Peserta' : sel.value,
				jabatan_pilihan: isAcara ? '' : selGtk.value,
				jabatan_manual: isAcara ? fjabatanAcara.input.value.trim() : inpGtkManual.value.trim(),
				jenis_gtk: resolvedGtk,
				jabatan: resolvedGtk,
				nuptk: fnuptk.input.value.trim(),
				nisn: fnuptk.input.value.trim(),
				nip: fnip.input.value.trim(),
				hp: fhp.input.value.trim(),
				email: fmail.input.value.trim().toLowerCase(),
				email_belajar: fbel.input.value.trim().toLowerCase(),
				simpkb: fsimpkb.input.value.trim(),
				email_guru: fsimpkb.input.value.trim(),
				setuju_kirim: checkSetuju.checked ? 1 : 0
			};
			var sv = sek.getValue();
			v.kabkota = sv.kabkota;
			v.sekolah_id = sv.sekolah_id;
			v.sekolah = sv.sekolah;
			S.form = v;

			// Reset tanda invalid sebelumnya
			[fn.input, fnama.input, fgelarDepan.input, fgelarBelakang.input, fjabatanAcara.input, ftempat.input, ftgl.input, fjk.input, fagama.input, fpangkat.input, falamat.input, falamatInstansi.input, fpendidikan.input, fbank.input, frek.input, fpengalaman.input, sel, selGtk, inpGtkManual, fhp.input, fmail.input, fbel.input, fnuptk.input, fnip.input, fsimpkb.input].forEach(function (inp) {
				if (inp) { inp.classList.remove('is-invalid'); }
			});
			if (sek.node) {
				Array.prototype.forEach.call(sek.node.querySelectorAll('.kgtk-input'), function (inp) {
					inp.classList.remove('is-invalid');
				});
			}

			var errors = [];
			var nikVal = fn.input.value.trim();

			// 1. Nama lengkap
			if (!v.nama) {
				errors.push({ label: 'Nama Lengkap', msg: 'Nama lengkap belum diisi.', el: fnama.input });
			}

			// 2. NIK (wajib 16 digit)
			if (!/^\d{16}$/.test(nikVal)) {
				errors.push({ label: 'NIK', msg: !nikVal ? 'NIK belum diisi.' : 'NIK harus terdiri dari 16 digit angka.', el: fn.input });
			}

			// Jabatan (khusus Acara, letaknya di bawah NIP)
			if (isAcara && !v.jenis_gtk) {
				errors.push({ label: 'Jabatan', msg: 'Jabatan belum diisi.', el: fjabatanAcara.input });
			}

			// 2. Tempat & Tanggal Lahir (TTL)
			if (!v.tempat_lahir) {
				errors.push({ label: 'Tempat Lahir', msg: 'Tempat lahir belum diisi.', el: ftempat.input });
			}
			if (!v.tanggal_lahir) {
				errors.push({ label: 'Tanggal Lahir', msg: 'Tanggal lahir belum diisi.', el: ftgl.input });
			}

			// 3. Jenis Kelamin & Agama
			if (!v.jenis_kelamin) {
				errors.push({ label: 'Jenis Kelamin', msg: 'Pilih jenis kelamin Anda.', el: fjk.input });
			}
			if (!v.agama) {
				errors.push({ label: 'Agama', msg: 'Pilih agama Anda.', el: fagama.input });
			}

			// 4. Alamat Rumah / Tempat Tinggal
			if (!v.alamat) {
				errors.push({ label: 'Alamat Rumah / Tempat Tinggal', msg: 'Alamat rumah / tempat tinggal belum diisi.', el: falamat.input });
			}

			// 5. Pendidikan Terakhir
			if (!v.pendidikan) {
				errors.push({ label: 'Pendidikan Terakhir', msg: 'Pilih pendidikan terakhir Anda.', el: fpendidikan.input });
			}

			// Pangkat / Golongan
			if (!v.pangkat_golongan) {
				errors.push({ label: 'Pangkat / Golongan', msg: 'Pilih Pangkat / Golongan Anda (pilih Non-ASN jika bukan PNS).', el: fpangkat.input });
			}

			// 6. Asal Sekolah/Instansi & Kabupaten/Kota
			var se = sek.validate();
			if (se) {
				var sekTarget = sek.node ? (sek.node.querySelector('.kgtk-input:invalid') || sek.node.querySelector('.kgtk-input')) : null;
				errors.push({ label: 'Asal Sekolah/Instansi', msg: se, el: sekTarget });
			}

			// 7. Alamat Sekolah / Instansi
			if (!v.alamat_instansi) {
				errors.push({ label: 'Alamat Sekolah / Instansi', msg: 'Alamat sekolah / instansi belum diisi.', el: falamatInstansi.input });
			}

			// Peran
			if (!v.peran) {
				errors.push({ label: 'Peran', msg: 'Peran belum dipilih.', el: sel });
			}

			if (isAcara) {
				// Acara: peran selalu Peserta, Bank, Rekening, Pengalaman opsional, Jabatan sudah divalidasi di atas
				v.peran = 'Peserta';
				if (!v.bank) { v.bank = '-'; }
				if (!v.rekening) { v.rekening = '-'; }
				if (!v.pengalaman_jabatan) { v.pengalaman_jabatan = '-'; }
				if (v.email_belajar && !EMAIL.test(v.email_belajar)) {
					errors.push({ label: 'Email belajar.id', msg: 'Format email belajar.id tidak valid (kosongkan jika tidak ada).', el: fbel.input });
				}
				if (v.nuptk && !/^\d{1,16}$/.test(v.nuptk)) {
					errors.push({ label: 'NUPTK', msg: 'NUPTK harus berupa maksimal 16 digit angka (kosongkan jika tidak ada).', el: fnuptk.input });
				}
			} else if (v.peran === 'Panitia') {
				// Khusus Panitia: kosongkan bank, rekening, pengalaman_jabatan, email_belajar, nuptk, simpkb, npwp
				v.bank = '-';
				v.rekening = '-';
				v.pengalaman_jabatan = '-';
				v.email_belajar = '';
				v.nuptk = '';
				v.simpkb = '';
				v.npwp = '';
				v.jenis_gtk = 'Panitia Pelaksana';
				v.jabatan = 'Panitia Pelaksana';
			} else {
				// 7. Nama Bank
				if (!v.bank) {
					errors.push({ label: 'Nama Bank', msg: 'Nama bank belum diisi.', el: fbank.input });
				}

				// 8. Nomor Rekening
				if (!v.rekening) {
					errors.push({ label: 'Nomor Rekening', msg: 'Nomor rekening belum diisi.', el: frek.input });
				} else if (!/^[0-9\- ]{5,30}$/.test(v.rekening)) {
					errors.push({ label: 'Nomor Rekening', msg: 'Nomor rekening tidak valid', el: frek.input });
				}

				// 9. Pengalaman Jabatan (opsional, maks 255 karakter)
				if (v.pengalaman_jabatan && v.pengalaman_jabatan.length > 255) {
					errors.push({ label: 'Pengalaman Jabatan', msg: 'Pengalaman jabatan maksimal 255 karakter.', el: fpengalaman.input });
				}

				// 11. Jabatan (khusus peran Peserta)
				if (v.peran === 'Peserta') {
					if (!selGtk.value) {
						errors.push({ label: 'Jabatan', msg: 'Jabatan belum dipilih (Guru, Kepala Sekolah, Dinas Pendidikan, Lainnya, dll).', el: selGtk });
					} else if (selGtk.value === 'Lainnya' && !inpGtkManual.value.trim()) {
						errors.push({ label: 'Tulis Jabatan', msg: 'Silakan tulis nama jabatan Anda.', el: inpGtkManual });
					}
					// 14. Email belajar.id (opsional)
					if (v.email_belajar && (!EMAIL.test(v.email_belajar) || !/@([a-z0-9-]+\.)*belajar\.id$/.test(v.email_belajar))) {
						errors.push({ label: 'Email belajar.id', msg: 'Email belajar.id tidak valid (harus berakhiran @belajar.id, atau kosongkan jika tidak ada).', el: fbel.input });
					}
				} else {
					if (v.email_belajar && !EMAIL.test(v.email_belajar)) {
						errors.push({ label: 'Email belajar.id', msg: 'Format email belajar.id tidak valid (kosongkan jika tidak ada).', el: fbel.input });
					}
				}

				// 15. NUPTK (Opsional)
				if (v.nuptk && !/^\d{1,16}$/.test(v.nuptk)) {
					errors.push({ label: 'NUPTK', msg: 'NUPTK harus berupa maksimal 16 digit angka (kosongkan jika tidak ada).', el: fnuptk.input });
				}
			}

			// 16. NIP
			if (v.nip && !/^\d{18}$/.test(v.nip)) {
				errors.push({ label: 'NIP', msg: 'NIP harus 18 digit angka (kosongkan jika tidak ada).', el: fnip.input });
			}

			// 17. No. HP / WhatsApp
			if (!v.hp) {
				errors.push({ label: 'No. HP/WhatsApp', msg: 'Nomor HP/WhatsApp belum diisi.', el: fhp.input });
			} else if (!/^[0-9+ ]{8,20}$/.test(v.hp)) {
				errors.push({ label: 'No. HP/WhatsApp', msg: 'Format nomor HP/WhatsApp tidak valid (hanya angka, 8-20 digit).', el: fhp.input });
			}

			// 18. Email
			if (!v.email) {
				errors.push({ label: 'Email', msg: 'Alamat email aktif belum diisi.', el: fmail.input });
			} else if (!EMAIL.test(v.email)) {
				errors.push({ label: 'Email', msg: 'Format email tidak valid.', el: fmail.input });
			}

			if (errors.length > 0) {
				errors.forEach(function (it) {
					if (it.el) { it.el.classList.add('is-invalid'); }
				});

				var firstInvalid = errors[0].el;
				showErr(err, 'Ada ' + errors.length + ' data yang belum terisi atau belum sesuai. Silakan lengkapi bagian yang bertanda merah.');

				kgtkAlert(
					'Data Belum Lengkap',
					'Mohon lengkapi atau perbaiki ' + errors.length + ' bagian berikut sebelum formulir dikirimkan:',
					{
						type: 'warning',
						confirmText: 'Lengkapi Data Sekarang',
						errors: errors
					}
				).then(function () {
					if (firstInvalid) {
						firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
						try { firstInvalid.focus(); } catch (errFocus) { }
					}
				});
				return;
			}

			S.nik = nikVal;
			busy(btn, true);
			var postData = Object.assign({
				kode: S.kode,
				nik: nikVal,
				nip: v.nip,
				id_type: S.idType || 'nik'
			}, v);
			if (S.verifTipe && S.verifNilai) {
				postData.tipe = S.verifTipe;
				postData.nilai = S.verifNilai;
			}
			api('public/daftar', 'POST', postData)
				.then(function (d) {
					S.verifTipe = '';
					S.verifNilai = '';
					S.hasil = d.hasil;
					go('sukses');
				})
				.catch(function (x) {
					// NIK sudah terdaftar: periksa ulang status dan arahkan ke layar yang sesuai.
					if (x.code === 'sudah_terdaftar') { return cekNik(S.nik); }
					busy(btn, false, 'Daftar');
					showErr(err, x.message);
					kgtkAlert('Pendaftaran Tidak Berhasil', x.message || 'Terjadi kesalahan saat memproses pendaftaran. Silakan periksa koneksi dan coba lagi.', {
						type: 'danger',
						confirmText: 'Tutup'
					});
				});
		});
		return el('div', {}, [btnBackVerif, form]);
	}

	function resetNik() {
		S.kode = '';
		S.info = null;
		S.nik = '';
		S.nip = '';
		S.idType = 'nik';
		S.cek = null;
		S.hasil = null;
		S.form = emptyForm();
		S.verifTipe = '';
		S.verifNilai = '';
		S.verifKode = '';
		S.biodataState = 'input';
		S.biodataData = null;
		go('beranda');
	}

	function vTerdaftar() {
		var btn = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: 'Selesai' });
		btn.addEventListener('click', resetNik);

		var h = S.hasil;
		var isTamu = (h && h.peran === 'Undangan');
		var isAcara = (S.info && S.info.jenis === 'acara');
		var isMultiKelas = !(S.info && Array.isArray(S.info.kelas) && S.info.kelas.length <= 1);
		var labelInstansi = (isTamu || isAcara) ? 'Instansi / Asal' : (h && h.peran === 'Peserta' ? 'Sekolah' : 'Instansi');
		var labelPeran = isTamu ? 'Tamu Undangan' : (isAcara ? 'Peserta Acara' : (h ? h.peran : ''));
		var items = [['Nama', formatNamaGelar(h.nama, h.gelar_depan, h.gelar_belakang)], [labelInstansi, h.sekolah]];
		if (!isAcara || isTamu) {
			items.push(['Peran', labelPeran]);
		}
		if (h.jabatan || h.jenis_gtk) { items.push(['Jabatan', h.jabatan || h.jenis_gtk]); }
		items.push([isAcara ? 'Nama Acara' : 'Pelatihan', h.pelatihan]);
		if (isMultiKelas && h.kelas_label) { items.push([isAcara ? 'Kategori / Ruang' : 'Kelas', h.kelas_label]); }
		var hasKelasH = (h.kelas_id && parseInt(h.kelas_id, 10) > 0) || (h.kelas && h.kelas !== 'Belum Ditentukan' && h.kelas !== 'Belum ada kelas' && h.kelas_label !== 'Menunggu Penentuan Admin');
		items.push(
			[isAcara ? 'Tanggal Acara' : 'Tanggal Pelatihan', (hasKelasH && h.tanggal && h.tanggal !== '-') ? h.tanggal : ((h.tanggal && h.tanggal !== '-') ? h.tanggal : (S.info && S.info.tanggal ? S.info.tanggal : '-'))],
			['Lokasi', (hasKelasH && h.lokasi && h.lokasi !== '-') ? h.lokasi : ((h.lokasi && h.lokasi !== '-') ? h.lokasi : (S.info && S.info.lokasi ? S.info.lokasi : '-'))]
		);

		var cardTitle = isTamu ? 'Presensi Tamu Sudah Tercatat' : (isAcara ? 'Absen Anda Sudah Tercatat' : 'Kamu sudah terdaftar');
		var cardDesc = isTamu ? 'Data NIK ini sudah terdaftar sebagai Tamu Undangan pada kegiatan ini.' : (isAcara ? 'NIK ini sudah tercatat dalam daftar hadir kegiatan ini.' : 'NIK ini sudah terdaftar pada pelatihan ini.');

		var cardKids = [
			el('div', { class: 'kgtk-icon is-info', text: 'i' }),
			el('h2', { text: cardTitle }),
			el('p', { class: 'kgtk-muted', text: cardDesc }),
			detailList(items), nomorBox(h), btn
		];

		if (!isTamu) {
			var bioBtn = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost kgtk-btn--block kgtk-btn--large', style: 'margin-top:12px;', text: 'Lihat Biodata & Riwayat Saya' });
			bioBtn.addEventListener('click', goBiodataSaya);
			cardKids.push(el('div', { style: 'margin-top:12px;' }, [bioBtn]));
		}

		return el('div', { class: 'kgtk-card kgtk-center' }, cardKids);
	}

	function vSukses() {
		var btn = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: 'Selesai' });
		btn.addEventListener('click', resetNik);

		var h = S.hasil;
		var isTamu = (h && h.peran === 'Undangan');
		var isAcara = (S.info && S.info.jenis === 'acara');
		var isMultiKelas = !(S.info && Array.isArray(S.info.kelas) && S.info.kelas.length <= 1);
		var labelInstansi = (isTamu || isAcara) ? 'Instansi / Asal' : (h && h.peran === 'Peserta' ? 'Sekolah' : 'Instansi');
		var labelPeran = isTamu ? 'Tamu Undangan' : (isAcara ? 'Peserta Acara' : (h ? h.peran : ''));
		var items = [['Nama', formatNamaGelar(h.nama, h.gelar_depan, h.gelar_belakang)], [labelInstansi, h.sekolah]];
		if (!isAcara || isTamu) {
			items.push(['Peran', labelPeran]);
		}
		if (h.jabatan || h.jenis_gtk) { items.push(['Jabatan', h.jabatan || h.jenis_gtk]); }
		items.push([isAcara ? 'Nama Acara' : 'Pelatihan', h.pelatihan]);
		if (isMultiKelas && h.kelas_label) { items.push([isAcara ? 'Kategori / Ruang' : 'Kelas', h.kelas_label]); }
		var hasKelasH = (h.kelas_id && parseInt(h.kelas_id, 10) > 0) || (h.kelas && h.kelas !== 'Belum Ditentukan' && h.kelas !== 'Belum ada kelas' && h.kelas_label !== 'Menunggu Penentuan Admin');
		items.push(
			[isAcara ? 'Tanggal Acara' : 'Tanggal Pelatihan', (hasKelasH && h.tanggal && h.tanggal !== '-') ? h.tanggal : ((h.tanggal && h.tanggal !== '-') ? h.tanggal : (S.info && S.info.tanggal ? S.info.tanggal : '-'))],
			['Lokasi', (hasKelasH && h.lokasi && h.lokasi !== '-') ? h.lokasi : ((h.lokasi && h.lokasi !== '-') ? h.lokasi : (S.info && S.info.lokasi ? S.info.lokasi : '-'))]
		);

		var successTitle = isTamu ? 'Presensi Tamu Berhasil' : (isAcara ? 'Mengisi Absen Berhasil' : 'Pendaftaran berhasil');
		var successDesc = isTamu ? 'Terima kasih atas kehadiran Bapak/Ibu pada kegiatan ini. Data presensi Anda telah tercatat.' : (isAcara ? 'Terima kasih atas kehadiran Bapak/Ibu. Data absensi kehadiran Anda telah berhasil dicatat ke dalam sistem.' : 'Simpan informasi di bawah ini sebagai bukti pendaftaran.');

		var cardKids = [
			el('div', { class: 'kgtk-icon', text: '\u2713' }),
			el('h2', { text: successTitle }),
			el('p', { class: 'kgtk-muted', text: successDesc }),
			detailList(items), nomorBox(h), btn
		];

		if (!isTamu) {
			var bioBtn = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost kgtk-btn--block kgtk-btn--large', style: 'margin-top:12px;', text: 'Lihat Biodata & Riwayat Saya' });
			bioBtn.addEventListener('click', goBiodataSaya);
			cardKids.push(el('div', { style: 'margin-top:12px;' }, [bioBtn]));
		}

		return el('div', { class: 'kgtk-card kgtk-center' }, cardKids);
	}

	function vBiodataSaya() {
		// State: 'edit' (Peserta mengedit biodata dirinya sendiri)
		if (S.biodataState === 'edit' && S.biodataData) {
			var b = S.biodataData.biodata;
			var err = errBox();

			var btnCancelTop = el('button', { type: 'button', class: 'kgtk-btn-back', text: '← Batal & Kembali ke Biodata Saya' });
			btnCancelTop.addEventListener('click', function () {
				S.biodataState = 'result';
				render();
				window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
			});

			// 1. NIK (readonly)
			var fn = field('NIK (Nomor Induk Kependudukan)', 'f-edit-nik', { type: 'text', readonly: true }, b.nik);
			var noteNik = el('small', { style: 'color:#64748b;font-size:12px;margin-top:4px;display:block;', text: 'Nomor NIK merupakan identitas akun resmi dan tidak dapat diubah.' });
			fn.wrap.appendChild(noteNik);

			// 2. Nama Lengkap
			var lblNama = el('span', {}, [
				el('span', { text: 'Nama Lengkap *' }),
				el('small', { style: 'color:#dc2626;font-size:12.5px;font-weight:normal;margin-left:4px;', text: 'Hanya nama tanpa gelar' })
			]);
			var fnama = field(lblNama, 'f-edit-nama', { type: 'text', maxlength: 100, required: true, autocomplete: 'name' }, b.nama);

			// 3. Gelar Depan & Gelar Belakang
			var fgelarDepan = field('Gelar Depan', 'f-edit-gelar-depan', { type: 'text', maxlength: 30, placeholder: 'mis. Dr. / Drs.' }, b.gelar_depan);
			var fgelarBelakang = field('Gelar Belakang', 'f-edit-gelar-belakang', { type: 'text', maxlength: 50, placeholder: 'mis. S.Pd. / S.I.Kom' }, b.gelar_belakang);
			var rowGelar = el('div', { class: 'kgtk-row2' }, [fgelarDepan.wrap, fgelarBelakang.wrap]);

			// 4. NIP
			var lblNip = el('span', {}, [
				el('span', { text: 'NIP' }),
				el('small', { style: 'color:#64748b;font-size:12px;font-weight:normal;margin-left:4px;', text: '(hanya angka, kosongkan jika belum ada)' })
			]);
			var fnip = field(lblNip, 'f-edit-nip', { type: 'text', inputmode: 'numeric', maxlength: 18, autocomplete: 'off', placeholder: '18 digit angka NIP' }, b.nip);
			digitsOnly(fnip.input, 18);

			// 5. Tempat & Tanggal Lahir
			var ftempat = field('Tempat Lahir *', 'f-edit-tempat-lahir', { type: 'text', maxlength: 80, required: true }, b.tempat_lahir);
			var ftgl = field('Tanggal Lahir *', 'f-edit-tanggal-lahir', { type: 'date', required: true }, b.tanggal_lahir);
			var rowTtl = el('div', { class: 'kgtk-row2' }, [ftempat.wrap, ftgl.wrap]);

			// 6. Jenis Kelamin & Agama
			var jkOpts = [{ value: '', text: '-- Pilih Jenis Kelamin --' }].concat(
				JENIS_KELAMIN.map(function (k) { return { value: k, text: k }; })
			);
			var fjk = selectField('Jenis Kelamin *', 'f-edit-jenis-kelamin', jkOpts, b.jenis_kelamin);

			var agOpts = [{ value: '', text: '-- Pilih Agama --' }].concat(
				AGAMA.map(function (a) { return { value: a, text: a }; })
			);
			var fagama = selectField('Agama *', 'f-edit-agama', agOpts, b.agama);
			var rowJkAgama = el('div', { class: 'kgtk-row2' }, [fjk.wrap, fagama.wrap]);

			// 7. Pangkat / Golongan
			var editPangkatCfg = resolvePangkatSelect(b.pangkat_golongan);
			var fpangkat = selectField('Pangkat / Golongan *', 'f-edit-pangkat', editPangkatCfg.opts, editPangkatCfg.value);

			// 8. Alamat Rumah & Alamat Sekolah
			var falamat = textareaField('Alamat Rumah / Tempat Tinggal *', 'f-edit-alamat', { rows: 2, maxlength: 500, required: true, placeholder: 'Alamat tempat tinggal / domisili' }, b.alamat);
			var falamatInstansi = textareaField('Alamat Sekolah / Instansi *', 'f-edit-alamat-instansi', { rows: 2, maxlength: 500, required: true, placeholder: 'Alamat lengkap instansi / tempat bertugas' }, b.alamat_instansi);

			// 9. Pendidikan Terakhir
			var pendOpts = [{ value: '', text: '-- Pilih Pendidikan Terakhir --' }].concat(
				PENDIDIKAN.map(function (p) { return { value: p, text: p }; })
			);
			var fpendidikan = selectField('Pendidikan Terakhir *', 'f-edit-pendidikan', pendOpts, b.pendidikan === 'D4 / S1' ? 'S1' : b.pendidikan);

			// 10. Sekolah & Kabkota
			var kabKotaList = (S.info && S.info.kabkota && S.info.kabkota.length) ? S.info.kabkota : (C.kabkota || []);
			var sek = window.KGTKSekolah.create({ root: API, kabkota: kabKotaList });
			sek.setValue({ kabkota: b.kabkota, sekolah_id: b.sekolah_id, sekolah: b.sekolah });

			// 11. Jabatan
			var gtkOpts = [el('option', { value: '', text: '-- Pilih Jabatan --' })].concat(
				JABATAN.map(function (g) { return el('option', { value: g, text: g }); })
			);
			var selGtk = el('select', { class: 'kgtk-input', id: 'f-edit-jenis-gtk' }, gtkOpts);
			var rawEditGtk = String(b.jabatan || b.jenis_gtk || '').trim();
			if (rawEditGtk === '-') { rawEditGtk = ''; }
			var initEditGtkManual = '';
			if (rawEditGtk && JABATAN.indexOf(rawEditGtk) === -1) {
				selGtk.value = 'Lainnya';
				initEditGtkManual = rawEditGtk;
			} else {
				selGtk.value = JABATAN.indexOf(rawEditGtk) > -1 ? rawEditGtk : '';
			}
			var inpEditGtkManual = el('input', {
				type: 'text',
				class: 'kgtk-input',
				id: 'f-edit-jenis-gtk-manual',
				maxlength: 100,
				placeholder: 'Ketik jabatan Anda (mis. Staf, Analis, Dosen, dll.)',
				value: initEditGtkManual,
				autocomplete: 'off'
			});
			var lblEditGtkSel = el('label', { class: 'kgtk-field', for: 'f-edit-jenis-gtk' }, [el('span', { text: 'Jabatan *' }), selGtk]);
			var lblEditGtkManual = el('label', {
				class: 'kgtk-field',
				for: 'f-edit-jenis-gtk-manual',
				style: selGtk.value === 'Lainnya' ? '' : 'display:none;'
			}, [el('span', { text: 'Tulis Jabatan *' }), inpEditGtkManual]);
			selGtk.addEventListener('change', function () {
				if (selGtk.value === 'Lainnya') {
					lblEditGtkManual.style.display = '';
					setTimeout(function () { inpEditGtkManual.focus(); }, 20);
				} else {
					lblEditGtkManual.style.display = 'none';
				}
			});
			var wrapGtk = el('div', {}, [lblEditGtkSel, lblEditGtkManual]);

			// 12. Bank & Rekening
			var fbank = field('Nama Bank *', 'f-edit-bank', { type: 'text', maxlength: 60, placeholder: 'mis. Bank Riau Kepri Syariah / BRI / Mandiri', required: true }, b.bank);
			var frek = field('Nomor Rekening *', 'f-edit-rekening', { type: 'text', maxlength: 50, inputmode: 'numeric', required: true }, b.rekening);
			digitsOnly(frek.input, 50);
			var rowBank = el('div', { class: 'kgtk-row2' }, [fbank.wrap, frek.wrap]);

			// 13. NPWP & Pengalaman Jabatan
			var fnpwp = field('NPWP (opsional)', 'f-edit-npwp', { type: 'text', maxlength: 30, autocomplete: 'off' }, b.npwp);
			var fpengalaman = textareaField('Pengalaman Jabatan', 'f-edit-pengalaman-jabatan', { rows: 2, maxlength: 255, required: false, placeholder: 'Contoh: Guru Kelas (5 Tahun), Wakasek (2 Tahun)' }, b.pengalaman_jabatan);

			// 14. NUPTK & SIMPKB
			var fnuptk = field('NUPTK (isi jika ada)', 'f-edit-nuptk', { type: 'text', inputmode: 'numeric', maxlength: 16, autocomplete: 'off' }, b.nuptk || b.nisn);
			var fsimpkb = field('SIMPKB (isi jika ada)', 'f-edit-simpkb', { type: 'text', maxlength: 100, autocomplete: 'off' }, b.simpkb || b.email_guru);
			digitsOnly(fnuptk.input, 16);
			var rowNupSimp = el('div', { class: 'kgtk-row2' }, [fnuptk.wrap, fsimpkb.wrap]);

			// 15. Kontak
			var fhp = field('No. HP/WhatsApp *', 'f-edit-hp', { type: 'tel', maxlength: 20, required: true, autocomplete: 'tel', inputmode: 'tel' }, b.hp);
			var fmail = field('Email *', 'f-edit-email', { type: 'email', maxlength: 100, required: true, autocomplete: 'email' }, b.email);
			var lblEditBelajar = el('span', {}, [el('span', { text: 'Email belajar.id ' }), el('small', { style: 'color:#64748b;font-weight:normal;', text: '(opsional / tidak wajib)' })]);
			var fbel = field(lblEditBelajar, 'f-edit-belajar', { type: 'email', maxlength: 100, required: false, placeholder: 'nama@belajar.id (kosongkan bila tidak ada)', autocomplete: 'off' }, b.email_belajar);

			var btnSave = el('button', { type: 'submit', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: 'Simpan Perubahan Biodata' });
			var btnCancel = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost kgtk-btn--block kgtk-btn--large', style: 'margin-top:12px;', text: 'Batal' });
			btnCancel.addEventListener('click', function () {
				S.biodataState = 'result';
				render();
				window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
			});

			var iconSvgEdit = el('div', { class: 'kgtk-card-icon-circle', 'aria-hidden': 'true' });
			iconSvgEdit.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>';

			var formEdit = el('form', { class: 'kgtk-card kgtk-card--senior', novalidate: true }, [
				el('div', { class: 'kgtk-card-header-clean' }, [
					iconSvgEdit,
					el('div', {}, [
						el('h2', { text: 'Edit Data Biodata Saya' }),
						el('p', { class: 'kgtk-card-desc', text: 'Silakan perbarui data profil Anda di bawah ini, lalu klik tombol Simpan Perubahan Biodata.' })
					])
				]),
				err,
				fnama.wrap,
				fn.wrap,
				rowGelar,
				fnip.wrap,
				fhp.wrap,
				el('div', { class: 'kgtk-form-section-title', text: 'Jabatan & Instansi' }),
				wrapGtk,
				sek.node,
				falamatInstansi.wrap,
				el('div', { class: 'kgtk-form-section-title', text: 'Kepegawaian & Pendidikan' }),
				fpangkat.wrap,
				fpendidikan.wrap,
				fpengalaman.wrap,
				el('div', { class: 'kgtk-form-section-title', text: 'Data Pribadi' }),
				rowTtl,
				rowJkAgama,
				falamat.wrap,
				el('div', { class: 'kgtk-form-section-title', text: 'Keuangan & Data Pelengkap' }),
				rowBank,
				fnpwp.wrap,
				rowNupSimp,
				el('div', { class: 'kgtk-form-section-title', text: 'Email' }),
				fmail.wrap,
				fbel.wrap,
				btnSave,
				btnCancel
			]);

			formEdit.addEventListener('submit', function (e) {
				e.preventDefault();
				err.hidden = true;

				var sv = sek.getValue();
				var postPayload = {
					nik: b.nik,
					verif_tipe: S.verifTipe,
					verif_nilai: S.verifNilai,
					nama: fnama.input.value.trim(),
					gelar_depan: fgelarDepan.input.value.trim(),
					gelar_belakang: fgelarBelakang.input.value.trim(),
					nip: fnip.input.value.trim(),
					tempat_lahir: ftempat.input.value.trim(),
					tanggal_lahir: ftgl.input.value.trim(),
					jenis_kelamin: fjk.input.value,
					agama: fagama.input.value,
					pangkat_golongan: fpangkat.input.value.trim(),
					alamat: falamat.input.value.trim(),
					alamat_instansi: falamatInstansi.input.value.trim(),
					pendidikan: fpendidikan.input.value,
					kabkota: sv.kabkota,
					sekolah_id: sv.sekolah_id,
					sekolah: sv.sekolah,
					jenis_gtk: selGtk.value === 'Lainnya' ? inpEditGtkManual.value.trim() : selGtk.value,
					jabatan: selGtk.value === 'Lainnya' ? inpEditGtkManual.value.trim() : selGtk.value,
					bank: fbank.input.value.trim(),
					rekening: frek.input.value.trim(),
					npwp: fnpwp.input.value.trim(),
					pengalaman_jabatan: fpengalaman.input.value.trim(),
					nuptk: fnuptk.input.value.trim(),
					simpkb: fsimpkb.input.value.trim(),
					hp: fhp.input.value.trim(),
					email: fmail.input.value.trim().toLowerCase(),
					email_belajar: fbel.input.value.trim().toLowerCase()
				};

				var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
				if (!postPayload.nama) { return showErr(err, 'Nama lengkap belum diisi.'); }
				if (!postPayload.tempat_lahir) { return showErr(err, 'Tempat lahir belum diisi.'); }
				if (!postPayload.tanggal_lahir) { return showErr(err, 'Tanggal lahir belum diisi.'); }
				if (!postPayload.jenis_kelamin) { return showErr(err, 'Pilih jenis kelamin.'); }
				if (!postPayload.pangkat_golongan) { return showErr(err, 'Pilih Pangkat / Golongan Anda (pilih Non-ASN jika bukan PNS).'); }
				if (!postPayload.alamat) { return showErr(err, 'Alamat rumah belum diisi.'); }
				if (!postPayload.pendidikan) { return showErr(err, 'Pilih pendidikan terakhir.'); }
				if (!postPayload.sekolah) { return showErr(err, 'Sekolah / Instansi belum diisi.'); }
				if (!postPayload.alamat_instansi) { return showErr(err, 'Alamat instansi belum diisi.'); }
				if (!selGtk.value) { return showErr(err, 'Jabatan belum dipilih.'); }
				if (selGtk.value === 'Lainnya' && !inpEditGtkManual.value.trim()) { return showErr(err, 'Silakan tulis nama jabatan Anda.'); }
				if (!postPayload.bank) { return showErr(err, 'Nama bank belum diisi.'); }
				if (!postPayload.rekening) { return showErr(err, 'Nomor rekening belum diisi.'); }
				if (!postPayload.hp) { return showErr(err, 'Nomor HP/WhatsApp belum diisi.'); }
				if (!postPayload.email || !EMAIL_REGEX.test(postPayload.email)) { return showErr(err, 'Email wajib diisi dengan format yang benar.'); }
				if (postPayload.email_belajar && (!EMAIL_REGEX.test(postPayload.email_belajar) || !/@([a-z0-9-]+\.)*belajar\.id$/.test(postPayload.email_belajar))) {
					return showErr(err, 'Format email belajar.id tidak valid (harus berakhiran belajar.id, atau kosongkan jika tidak ada).');
				}

				busy(btnSave, true);
				api('public/update-biodata-saya', 'POST', postPayload).then(function (res) {
					S.biodataData.biodata = res.biodata;
					if (S.verifTipe === 'hp' && postPayload.hp) {
						S.verifNilai = postPayload.hp;
					} else if (S.verifTipe === 'email' && postPayload.email_belajar) {
						S.verifNilai = postPayload.email_belajar;
					}
					kgtkAlert('Perubahan Tersimpan', 'Biodata Anda berhasil diperbarui di sistem.', {
						type: 'success',
						confirmText: 'Lihat Biodata'
					}).then(function () {
						S.biodataState = 'result';
						render();
						window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
					});
				}).catch(function (x) {
					busy(btnSave, false, 'Simpan Perubahan Biodata');
					showErr(err, x.message || 'Gagal menyimpan perubahan biodata.');
					kgtkAlert('Gagal Menyimpan', x.message || 'Terjadi kesalahan saat menyimpan perubahan.', {
						type: 'danger',
						confirmText: 'Periksa Kembali'
					});
				});
			});

			return el('div', {}, [btnCancelTop, formEdit]);
		}

		if (S.biodataState === 'result' && S.biodataData) {
			var b = S.biodataData.biodata;
			var rList = S.biodataData.riwayat || [];

			var ttlTxt = '-';
			var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
			var tglFmt = b.tanggal_lahir || '';
			if (tglFmt && /^\d{4}-\d{2}-\d{2}$/.test(tglFmt)) {
				var pDate = tglFmt.split('-');
				var mIdx = parseInt(pDate[1], 10) - 1;
				if (mIdx >= 0 && mIdx < 12) {
					tglFmt = parseInt(pDate[2], 10) + ' ' + months[mIdx] + ' ' + pDate[0];
				}
			}
			if (b.tempat_lahir && b.tempat_lahir !== '-' && tglFmt && tglFmt !== '-') {
				ttlTxt = b.tempat_lahir + ', ' + tglFmt;
			} else if (b.tempat_lahir && b.tempat_lahir !== '-') {
				ttlTxt = b.tempat_lahir;
			} else if (tglFmt && tglFmt !== '-') {
				ttlTxt = tglFmt;
			}

			var bioItems = [
				['Nama lengkap', formatNamaGelar(b.nama, b.gelar_depan, b.gelar_belakang)],
				['Gelar Depan', (b.gelar_depan && b.gelar_depan !== '-') ? b.gelar_depan : '-'],
				['Gelar Belakang', (b.gelar_belakang && b.gelar_belakang !== '-') ? b.gelar_belakang : '-'],
				['Tempat, Tanggal Lahir', ttlTxt],
				['Pangkat / Golongan', b.pangkat_golongan || '-'],
				['NUPTK', b.nuptk || b.nisn || '-'],
				['NIP', b.nip || '-'],
				['Instansi', b.sekolah || '-'],
				['Kabupaten/Kota', b.kabkota || '-'],
				['Jabatan', b.jabatan || b.jenis_gtk || '-'],
				['No. HP/WhatsApp', b.hp || '-'],
				['Nama Bank', b.bank || '-'],
				['Nomor Rekening', b.rekening || '-'],
				['Email', b.email || b.email_belajar || '-'],
				['SIMPKB', b.simpkb || b.email_guru || '-']
			];

			// Baris NIK diberi class kgtk-hide-print agar tersembunyi saat cetak
			var nikRow = el('div', { class: 'kgtk-hide-print' }, [
				el('dt', { text: 'NIK' }),
				el('dd', { text: maskNik(b.nik) })
			]);
			var bioDl = el('dl', { class: 'kgtk-detail kgtk-detail--bio-grid' });
			bioDl.appendChild(el('div', {}, [el('dt', { text: bioItems[0][0] }), el('dd', { text: bioItems[0][1] })]));
			bioDl.appendChild(el('div', {}, [el('dt', { text: bioItems[1][0] }), el('dd', { text: bioItems[1][1] })]));
			bioDl.appendChild(nikRow);
			for (var bi = 2; bi < bioItems.length; bi++) {
				bioDl.appendChild(el('div', {}, [el('dt', { text: bioItems[bi][0] }), el('dd', { text: bioItems[bi][1] })]));
			}

			var btnEditBio = el('button', {
				type: 'button',
				class: 'kgtk-btn kgtk-btn--primary',
				style: 'padding:8px 18px;font-size:14px;font-weight:700;',
				text: 'Edit Biodata Saya'
			});
			btnEditBio.addEventListener('click', function () {
				S.biodataState = 'edit';
				render();
				window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
			});

			var bioHeader = el('div', {
				style: 'display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:10px;flex-wrap:wrap;'
			}, [
				el('h2', { style: 'margin:0;', text: 'Biodata Saya' }),
				btnEditBio
			]);

			var cardBio = el('div', { class: 'kgtk-card kgtk-card--bio-detail' }, [
				bioHeader,
				bioDl
			]);

			var riwayatHeader = el('div', {
				style: 'display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:10px;flex-wrap:wrap;'
			}, [
				el('h2', { style: 'margin:0;', text: 'Riwayat Pelatihan' }),
				el('span', { class: 'kgtk-riwayat-count-badge', text: rList.length + ' Pelatihan' })
			]);

			var cardRiwayat = el('div', { class: 'kgtk-card kgtk-card--riwayat-highlight' }, [
				riwayatHeader
			]);

			if (!rList.length) {
				cardRiwayat.appendChild(el('p', { class: 'kgtk-muted', text: 'Belum ada riwayat pelatihan.' }));
			} else {
				var riwayatListWrap = el('div', { class: 'kgtk-riwayat-list' });
				rList.forEach(function (it, idx) {
					var downloadBtn = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost kgtk-riwayat-dl', 'data-idx': String(idx), text: 'Lihat Biodata' });
					downloadBtn.addEventListener('click', (function (item) {
						return function () { downloadBiodataPerPelatihan(S.biodataData.biodata, item); };
					})(it));

					var actions = [downloadBtn];

					var hasKelas = (it.kelas_id && parseInt(it.kelas_id, 10) > 0) || (it.kelas && it.kelas !== 'Belum Ditentukan' && it.kelas !== 'Belum ada kelas' && it.kelas_label !== 'Menunggu Penentuan Admin');
					var tglTxt = (hasKelas && it.tanggal && it.tanggal !== '-') ? it.tanggal : '-';
					var lokTxt = (hasKelas && it.lokasi && it.lokasi !== '-') ? it.lokasi : '-';

					var itemBox = el('div', { class: 'kgtk-riwayat-item' }, [
						el('h3', { text: it.nama }),
						it.penyelenggara ? el('div', { class: 'kgtk-riwayat-meta', text: 'Penyelenggara: ' + it.penyelenggara }) : null,
						el('div', { class: 'kgtk-riwayat-meta', text: 'Tanggal Pelaksanaan: ' + tglTxt }),
						el('div', { class: 'kgtk-riwayat-meta', text: 'Lokasi: ' + lokTxt }),
						el('div', { class: 'kgtk-riwayat-meta', text: 'Kelas & Peran: ' + it.kelas_label + ' (' + it.peran + ')' }),
						el('div', { class: 'kgtk-riwayat-actions' }, actions)
					]);
					riwayatListWrap.appendChild(itemBox);
				});
				cardRiwayat.appendChild(riwayatListWrap);
			}

			var btnBack = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost', text: '← Kembali' });
			btnBack.addEventListener('click', function () {
				S.biodataData = null;
				S.biodataState = 'input';
				render();
				window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
			});

			var btnPrint = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--ghost', text: 'Cetak' });
			btnPrint.addEventListener('click', function () {
				var oldTitle = document.title;
				document.title = '';
				window.print();
				setTimeout(function () { document.title = oldTitle; }, 500);
			});

			var btnEditBioBottom = el('button', {
				type: 'button',
				class: 'kgtk-btn kgtk-btn--primary',
				text: 'Edit Biodata Saya'
			});
			btnEditBioBottom.addEventListener('click', function () {
				S.biodataState = 'edit';
				render();
				window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
			});

			var btnSelesai = el('button', { type: 'button', class: 'kgtk-btn kgtk-btn--navy', text: 'Selesai' });
			btnSelesai.addEventListener('click', function () {
				S.biodataData = null;
				S.biodataState = 'input';
				S.nik = '';
				S.verifTipe = '';
				S.verifNilai = '';
				go('beranda');
			});

			var actions = el('div', { class: 'kgtk-actions-bar' }, [btnBack, btnPrint, btnEditBioBottom, btnSelesai]);

			var printKop = el('div', { class: 'kgtk-print-kop' });
			printKop.innerHTML = getKopHtml();

			var topNavResult = el('div', { style: 'margin-bottom:14px;' }, [
				el('button', { type: 'button', class: 'kgtk-btn-back', text: '← Cek NIK Lainnya / Kembali' })
			]);
			topNavResult.querySelector('button').addEventListener('click', function () {
				S.biodataData = null;
				S.biodataState = 'input';
				render();
				window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
			});

			var resultGrid = el('div', { class: 'kgtk-biodata-result-grid' }, [
				cardRiwayat,
				cardBio
			]);

			return el('div', {}, [topNavResult, printKop, resultGrid, actions]);
		}

		// State: 'input'
		var btnBackHome = el('button', { type: 'button', class: 'kgtk-btn-back', text: '← Kembali ke Beranda' });
		btnBackHome.addEventListener('click', function () {
			S.biodataData = null;
			S.biodataState = 'input';
			go('beranda');
		});

		var fNik = field('Nomor Induk Kependudukan (NIK)', 'f-bs-nik', {
			type: 'text',
			inputmode: 'numeric',
			maxlength: 16,
			autocomplete: 'off',
			pattern: '[0-9]*',
			required: true,
			placeholder: 'Masukkan 16 digit angka NIK'
		});
		digitsOnly(fNik.input, 16);

		var rHp = el('input', { type: 'radio', name: 'bs_tipe', value: 'hp', id: 'bs-hp', checked: true });
		var rEmail = el('input', { type: 'radio', name: 'bs_tipe', value: 'email', id: 'bs-email' });

		var lblHp = el('label', { class: 'kgtk-radio is-checked', for: 'bs-hp' }, [
			rHp,
			el('span', { text: 'Nomor HP / WhatsApp' })
		]);
		var lblEmail = el('label', { class: 'kgtk-radio', for: 'bs-email' }, [
			rEmail,
			el('span', { text: 'Email belajar.id' })
		]);
		var radios = el('div', { class: 'kgtk-radios' }, [lblHp, lblEmail]);

		var fVal = field('Nomor HP / WhatsApp yang Terdaftar *', 'f-bs-val', {
			type: 'text',
			required: true,
			autocomplete: 'off',
			placeholder: 'Contoh: 081234567890'
		});

		function updateLabel() {
			var isHp = rHp.checked;
			lblHp.classList.toggle('is-checked', isHp);
			lblEmail.classList.toggle('is-checked', !isHp);
			var span = fVal.wrap.querySelector('span');
			if (span) {
				span.textContent = isHp ? 'Nomor HP / WhatsApp yang Terdaftar *' : 'Email belajar.id yang Terdaftar *';
			}
			fVal.input.placeholder = isHp ? 'Contoh: 081234567890 atau 62812...' : 'Contoh: nama@guru.smp.belajar.id';
		}
		rHp.addEventListener('change', updateLabel);
		rEmail.addEventListener('change', updateLabel);

		var err = errBox();
		var btn = el('button', { type: 'submit', class: 'kgtk-btn kgtk-btn--block kgtk-btn--large', text: 'Tampilkan Data Pelatihan Saya' });

		var linkDaftar = el('button', { type: 'button', class: 'kgtk-link', text: 'Ingin mendaftar pelatihan baru? Klik di sini untuk Daftar Pelatihan' });
		linkDaftar.addEventListener('click', function () { go('kode'); });

		var iconSvgBio = el('div', { class: 'kgtk-card-icon-circle', 'aria-hidden': 'true' });
		iconSvgBio.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';

		var headerClean = el('div', { class: 'kgtk-card-header-clean' }, [
			iconSvgBio,
			el('div', {}, [
				el('h2', { text: 'Lihat Biodata & Riwayat Pelatihan' }),
				el('p', { class: 'kgtk-card-desc', text: 'Silakan masukkan 16 digit NIK dan nomor kontak Anda untuk melihat data biodata dan pelatihan yang pernah diikuti.' })
			])
		]);

		var form = el('form', { class: 'kgtk-card kgtk-card--senior', novalidate: true }, [
			headerClean,
			err,
			fNik.wrap,
			el('div', { class: 'kgtk-field' }, [
				el('span', { class: 'kgtk-field-title', text: 'Pilih Jalur Verifikasi *' }),
				radios
			]),
			fVal.wrap,
			btn,
			el('div', { style: 'text-align:center;margin-top:16px;' }, [linkDaftar])
		]);

		form.addEventListener('submit', function (e) {
			e.preventDefault();
			err.hidden = true;
			var nik = fNik.input.value.trim();
			var tipe = rHp.checked ? 'hp' : 'email';
			var nilai = fVal.input.value.trim();

			if (!/^\d{16}$/.test(nik)) { return showErr(err, 'NIK harus 16 digit angka.'); }
			if (!nilai) { return showErr(err, tipe === 'hp' ? 'Masukkan nomor HP yang terdaftar.' : 'Masukkan email belajar.id yang terdaftar.'); }

			busy(btn, true);
			api('public/biodata-saya', 'POST', { nik: nik, tipe: tipe, nilai: nilai }).then(function (d) {
				S.nik = nik;
				S.verifTipe = tipe;
				S.verifNilai = nilai;
				S.biodataData = d;
				S.biodataState = 'result';
				render();
				window.scrollTo({ top: root.offsetTop - 10, behavior: 'smooth' });
			}).catch(function (x) {
				busy(btn, false, 'Tampilkan Data Pelatihan Saya');
				showErr(err, x.message);
			});
		});

		return el('div', {}, [btnBackHome, form]);
	}


	/* ---------- mulai ---------- */
	var qKode = '', qMenu = '';
	try {
		var sp = new URLSearchParams(window.location.search);
		qKode = (sp.get('kode') || '').trim().toUpperCase();
		qMenu = (sp.get('menu') || '').trim().toLowerCase();
	} catch (e) { }

	if (typeof window.addEventListener === 'function') {
		window.addEventListener('beforeprint', function () {
			window._kgtkOldTitle = document.title;
			document.title = '';
		});
		window.addEventListener('afterprint', function () {
			if (window._kgtkOldTitle !== undefined) {
				document.title = window._kgtkOldTitle;
				delete window._kgtkOldTitle;
			}
		});
	}

	render();
	if (qMenu === 'biodata') {
		goBiodataSaya();
	} else if (qKode) {
		S.kode = qKode;
		getInfo(qKode).then(function (d) {
			S.info = d;
			if (d.is_deadline_passed) {
				go('kode');
				kgtkAlert('Pendaftaran Sudah Ditutup', 'Batas waktu pendaftaran untuk pelatihan "' + (d.nama || '') + '" telah berakhir pada ' + (d.deadline_formatted || 'waktu yang ditentukan') + '.\n\nPendaftaran baru sudah tidak dapat dilakukan karena telah melewati batas waktu (deadline) yang ditetapkan panitia.\n\nBagi guru yang sudah mendaftar sebelumnya, silakan buka menu "Lihat Pelatihan Saya" di bawah untuk melihat bukti dan data pendaftaran Anda.', {
					type: 'danger',
					confirmText: 'Mengerti'
				});
				return;
			}
			go('nik');
		})
			.catch(function (x) { S.kodeError = x.message; go('kode'); });
	} else {
		S.view = 'beranda';
		render();
	}
})();
