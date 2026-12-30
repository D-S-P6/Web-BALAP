(function () {
  'use strict';

  const config = window.BALAP_SUPABASE_CONFIG;
  if (!config || !config.url || !config.publishableKey) return;

  let client = null;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    client = window.supabase.createClient(config.url, config.publishableKey, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
    });
  }

  const requireClient = () => {
    if (!client) throw new Error('SDK Supabase tidak termuat. Periksa koneksi internet lalu muat ulang halaman.');
    return client;
  };

  async function invoke(action, values) {
    const { data, error } = await requireClient().functions.invoke('staff-access', {
      body: Object.assign({ action: action }, values || {})
    });
    if (error) {
      const response = error.context;
      if (response && typeof response.clone === 'function') {
        const payload = await response.clone().json();
        if (payload && payload.error) throw new Error(payload.error);
      }
      throw new Error(error.message || 'Permintaan autentikasi Supabase gagal.');
    }
    if (!data || data.error) throw new Error(data && data.error ? data.error : 'Respons Supabase tidak valid.');
    return data;
  }

  const normalizeEmail = value => String(value || '').trim().toLowerCase();
  const normalizeUsername = value => String(value || '').trim().toLowerCase();
  const isUuid = value => typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  const inviteRedirect = () => window.location.origin + window.location.pathname;

  async function currentProfile(userId) {
    const { data, error } = await requireClient().from('profiles')
      .select('email,username,role,active,invite_pending')
      .eq('user_id', userId)
      .single();
    if (error) throw new Error('Profil akun tidak dapat dibaca: ' + error.message);
    return data;
  }

  async function currentUserId() {
    const { data, error } = await requireClient().auth.getUser();
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Sesi panitia tidak ditemukan.');
    return data.user.id;
  }

  async function eventId() {
    const { data, error } = await requireClient()
      .from('events')
      .select('id')
      .eq('code', 'BALAP-TEST-2026')
      .single();
    if (error) throw new Error(error.message);
    return data.id;
  }

  async function rows(query) {
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  }

  async function deleteRow(table, id) {
    const { data, error } = await requireClient().from(table)
      .delete().eq('id', id).select('id').maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Data tidak ditemukan atau tidak memiliki izin untuk menghapusnya.');
    return { ok: true };
  }

  async function addSale(input) {
    const db = requireClient();
    const { data: pit, error: pitError } = await db.from('pit_stops')
      .select('id').eq('code', input.code).eq('event_id', await eventId()).single();
    if (pitError) throw new Error(pitError.message);
    const { error } = await db.rpc('save_daily_sale', {
      p_pit_stop_id: pit.id,
      p_business_date: input.date,
      p_rupiah_amount: input.rupiah,
      p_voucher_amount: input.voucher,
      p_qris_amount: input.qris
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  }

  async function addGarap(input) {
    const { error } = await requireClient().rpc('save_garap_session', {
      p_session_date: input.date,
      p_ps1_count: input.ps1,
      p_ps2_count: input.ps2,
      p_ps3_anak_count: input.ps3Anak,
      p_ps3_seragam_count: input.ps3Seragam,
      p_ps3_cowok_count: input.ps3Cowok,
      p_ps3_religi_count: input.ps3Religi,
      p_ps3_lainnya_count: input.ps3Lainnya,
      p_ps4_count: input.ps4,
      p_ps5_count: input.ps5,
      p_box_ps4_count: input.boxPs4
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  }

  async function financeItems() {
    const db = requireClient();
    const currentEventId = await eventId();
    const [transactions, sales] = await Promise.all([
      rows(db.from('finance_transactions')
        .select('id,transaction_date,kind,description,amount,direction,created_by')
        .eq('event_id', currentEventId).order('transaction_date').order('id')),
      rows(db.from('daily_sales')
        .select('id,business_date,total_amount,created_by,pit_stops!inner(code,event_id)')
        .eq('pit_stops.event_id', currentEventId)
        .order('business_date').order('id'))
    ]);
    const items = transactions.map(item => ({
      id: item.id,
      createdBy: item.created_by,
      source: 'finance',
      date: item.transaction_date,
      description: item.description,
      category: item.kind,
      income: item.direction === 'masuk' ? Number(item.amount) : 0,
      expense: item.direction === 'keluar' ? Number(item.amount) : 0
    }));
    sales.forEach(item => items.push({
      id: 'sale-' + item.id,
      createdBy: item.created_by,
      source: 'sale',
      date: item.business_date,
      description: 'Penjualan ' + (item.pit_stops ? item.pit_stops.code : ''),
      category: 'Penjualan',
      income: Number(item.total_amount),
      expense: 0
    }));
    return items.sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  }

  window.BALAPSupabaseApi = {
    session: async function () {
      const db = requireClient();
      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw new Error(sessionError.message);
      const user = sessionData.session && sessionData.session.user;
      if (!user) {
        const status = await invoke('status');
        return { authenticated: false, user: null, setup_required: status.setup_required, invite_pending: false };
      }
      const profile = await currentProfile(user.id);
      if (profile.invite_pending) {
        return {
          authenticated: false,
          setup_required: false,
          invite_pending: true,
          user: { username: profile.username, role: profile.role }
        };
      }
      if (!profile.active || !['admin', 'panitia'].includes(profile.role)) {
        await db.auth.signOut();
        throw new Error('Akun tidak aktif atau tidak memiliki akses panitia.');
      }
      return {
        authenticated: true,
        setup_required: false,
        invite_pending: false,
        user: { id: user.id, name: profile.username || 'Username belum diatur', username: profile.username, role: profile.role }
      };
    },
    setup: async function (values) {
      return invoke('setup', {
        email: normalizeEmail(values.email),
        username: normalizeUsername(values.username),
        setupSecret: values.setupSecret,
        redirectTo: inviteRedirect()
      });
    },
    login: async function (values) {
      const { data, error } = await requireClient().auth.signInWithPassword({
        email: normalizeEmail(values.email),
        password: values.password
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Login berhasil tetapi data akun tidak ditemukan.');
      const profile = await currentProfile(data.user.id);
      if (!profile.active || !['admin', 'panitia'].includes(profile.role)) {
        await requireClient().auth.signOut();
        throw new Error('Akun belum aktif atau tidak memiliki akses panitia.');
      }
      return { user: { id: data.user.id, name: profile.username || 'Username belum diatur', username: profile.username, role: profile.role } };
    },
    completeInvite: async function (password) {
      const db = requireClient();
      const { error } = await db.auth.updateUser({ password: password });
      if (error) throw new Error(error.message);
      await invoke('activate_invite');
      const session = await this.session();
      return { user: session.user };
    },
    logout: async function () {
      const { error } = await requireClient().auth.signOut();
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    news: async function () {
      const items = await rows(requireClient().from('news')
        .select('id,label,title,content,published_at,created_by')
        .eq('event_id', await eventId())
        .order('published_at', { ascending: false }));
      return { items: items.map(item => ({
        id: item.id, createdBy: item.created_by, label: item.label, judul: item.title,
        isi: item.content, tanggal: item.published_at
      })) };
    },
    deleteNews: function (id) {
      return deleteRow('news', id);
    },
    addNews: async function (input) {
      const { error } = await requireClient().from('news').insert({
        event_id: await eventId(), label: input.label, title: input.title,
        content: input.content, created_by: await currentUserId()
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    stock: async function () {
      const items = await rows(requireClient().from('pit_stops')
        .select('id,code,name,category,stock_bags(incoming_count)')
        .eq('event_id', await eventId()).order('code'));
      return { items: items.map(item => {
        const stock = Array.isArray(item.stock_bags) ? item.stock_bags[0] : item.stock_bags;
        const counts = stock || {};
        return {
          id: item.id, kode: item.code, nama: item.name, isi: item.category,
          warna: '#8E2836', jumlah_masuk: counts.incoming_count || 0
        };
      }) };
    },
    stockHistory: async function () {
      const items = await rows(requireClient().from('stock_bag_entries')
        .select('id,amount,created_at,created_by,actor_username,is_baseline,pit_stops!inner(code,event_id)')
        .eq('pit_stops.event_id', await eventId())
        .order('created_at').order('id'));
      const totals = {};
      return { items: items.map(item => {
        const code = item.pit_stops.code;
        totals[code] = (totals[code] || 0) + Number(item.amount);
        const createdAt = new Date(item.created_at);
        return {
          id: item.id,
          createdBy: item.created_by,
          ps: code,
          jumlah: Number(item.amount),
          setelah: totals[code],
          waktu: Number.isNaN(createdAt.getTime()) ? item.created_at : createdAt.toLocaleString('id-ID'),
          petugas: item.is_baseline ? 'Saldo awal' : (item.actor_username || 'Panitia'),
          isBaseline: Boolean(item.is_baseline)
        };
      }) };
    },
    deleteStockEntry: async function (id) {
      const { error } = await requireClient().rpc('delete_stock_bag_entry', { p_entry_id: id });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    addStock: async function (input) {
      const { error } = await requireClient().rpc('add_stock_bags', {
        p_code: input.code, p_amount: input.amount
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    finance: async function () {
      return { items: await financeItems() };
    },
    addFinance: async function (input) {
      const { error } = await requireClient().from('finance_transactions').insert({
        event_id: await eventId(),
        transaction_date: input.date,
        kind: input.type === 'expense' ? 'operasional' : 'penerimaan_lain',
        description: input.description,
        amount: input.amount,
        direction: input.type === 'expense' ? 'keluar' : 'masuk',
        created_by: await currentUserId()
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    distributions: async function () {
      const items = await rows(requireClient().from('distributions')
        .select('id,recipient,amount,description,distribution_date,created_by')
        .eq('event_id', await eventId())
        .order('distribution_date', { ascending: false }));
      return { items: items.map(item => ({
        id: item.id, createdBy: item.created_by, penerima: item.recipient, jumlah: item.amount,
        keterangan: item.description, warna: '#8E2836', tanggal: item.distribution_date
      })) };
    },
    annualIncome: async function () {
      const items = await rows(requireClient().from('annual_income')
        .select('income_year,amount')
        .eq('event_id', await eventId())
        .order('income_year'));
      return { items: items.map(item => ({ year: Number(item.income_year), amount: Number(item.amount) })) };
    },
    saveAnnualIncome: async function (input) {
      const { error } = await requireClient().from('annual_income').upsert({
        event_id: await eventId(),
        income_year: input.year,
        amount: input.amount
      }, { onConflict: 'event_id,income_year' });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    deleteAnnualIncome: async function (year) {
      const { data, error } = await requireClient().from('annual_income')
        .delete().eq('event_id', await eventId()).eq('income_year', year).select('id').maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error('Data pendapatan tahunan tidak ditemukan atau tidak memiliki izin untuk menghapusnya.');
      return { ok: true };
    },
    siteSettings: async function () {
      const { data, error } = await requireClient().from('site_settings')
        .select('settings').eq('event_id', await eventId()).maybeSingle();
      if (error) throw new Error(error.message);
      return { settings: data ? data.settings || {} : {} };
    },
    saveSiteSettings: async function (settings) {
      const { error } = await requireClient().from('site_settings').upsert({
        event_id: await eventId(),
        settings: settings,
        updated_at: new Date().toISOString()
      }, { onConflict: 'event_id' });
      if (error) throw new Error(error.message);
      return { settings: settings };
    },
    donations: async function () {
      const items = await rows(requireClient().from('donation_submissions')
        .select('id,donor_name,phone,item_description,estimated_quantity,notes,status,created_at,created_by')
        .eq('event_id', await eventId())
        .order('created_at', { ascending: false }));
      return { items: items.map(item => {
        const createdAt = new Date(item.created_at);
        return {
          id: item.id,
          createdBy: item.created_by,
          nama: item.donor_name,
          wa: item.phone,
          barang: item.item_description,
          jumlah: item.estimated_quantity,
          alamat: item.notes,
          status: item.status,
          waktu: Number.isNaN(createdAt.getTime()) ? item.created_at : createdAt.toLocaleString('id-ID')
        };
      }) };
    },
    addDonation: async function (input) {
      const db = requireClient();
      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw new Error(sessionError.message);
      const { error } = await db.from('donation_submissions').insert({
        event_id: await eventId(),
        donor_name: input.nama,
        phone: input.wa,
        item_description: input.barang,
        estimated_quantity: input.jumlah,
        notes: input.alamat || '',
        created_by: sessionData.session ? sessionData.session.user.id : null
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    deleteDonation: function (id) {
      return deleteRow('donation_submissions', id);
    },
    deleteDistribution: function (id) {
      return deleteRow('distributions', id);
    },
    addDistribution: async function (input) {
      const { error } = await requireClient().from('distributions').insert({
        event_id: await eventId(),
        recipient: input.recipient,
        amount: input.amount,
        description: input.description,
        distribution_date: input.date || null,
        created_by: await currentUserId()
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    users: async function () {
      const result = await invoke('list_users');
      return { items: result.items };
    },
    updateUserRole: async function (input) {
      if (!isUuid(input.userId)) throw new Error('ID akun belum tersedia. Deploy ulang fungsi staff-access lalu muat ulang halaman.');
      const { error } = await requireClient().rpc('update_staff_role', {
        p_user_id: input.userId,
        p_role: input.role
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    updateUserUsername: async function (input) {
      if (!isUuid(input.userId)) throw new Error('ID akun belum tersedia. Deploy ulang fungsi staff-access lalu muat ulang halaman.');
      const { error } = await requireClient().rpc('update_staff_username', {
        p_user_id: input.userId,
        p_username: normalizeUsername(input.username)
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    },
    addUser: async function (input) {
      return invoke('invite_user', {
        email: normalizeEmail(input.email),
        username: normalizeUsername(input.username),
        role: input.role,
        redirectTo: inviteRedirect()
      });
    },
    sales: async function () {
      const items = await rows(requireClient().from('daily_sales')
        .select('id,business_date,rupiah_amount,voucher_amount,qris_amount,total_amount,created_by,pit_stops!inner(code,event_id)')
        .eq('pit_stops.event_id', await eventId())
        .order('business_date').order('id'));
      return { items: items.map(item => ({
        id: item.id, createdBy: item.created_by, date: item.business_date, code: item.pit_stops.code,
        rupiah: Number(item.rupiah_amount), voucher: Number(item.voucher_amount),
        qris: Number(item.qris_amount), total: Number(item.total_amount)
      })) };
    },
    deleteSale: function (id) {
      return deleteRow('daily_sales', id);
    },
    garap: async function () {
      const items = await rows(requireClient().from('garap_sessions')
        .select('id,session_date,ps1_count,ps2_count,ps3_anak_count,ps3_seragam_count,ps3_cowok_count,ps3_religi_count,ps3_lainnya_count,ps4_count,ps5_count,box_ps4_count,total_count,created_by')
        .eq('event_id', await eventId()).order('session_date'));
      return { items: items.map(item => ({
        id: item.id, createdBy: item.created_by, date: item.session_date, ps1: item.ps1_count, ps2: item.ps2_count,
        ps3Anak: item.ps3_anak_count, ps3Seragam: item.ps3_seragam_count,
        ps3Cowok: item.ps3_cowok_count, ps3Religi: item.ps3_religi_count,
        ps3Lainnya: item.ps3_lainnya_count, ps4: item.ps4_count, ps5: item.ps5_count,
        boxPs4: item.box_ps4_count, total: item.total_count
      })) };
    },
    deleteGarap: function (id) {
      return deleteRow('garap_sessions', id);
    },
    deleteFinance: function (id) {
      return deleteRow('finance_transactions', id);
    },
    addSale: addSale,
    addGarap: addGarap
  };
})();
