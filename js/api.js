(function () {
  'use strict';

  async function request(action, method, data) {
    const options = { method: method, credentials: 'same-origin', headers: {} };
    if (data) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }

    let response;
    try {
      response = await fetch('api/index.php?action=' + encodeURIComponent(action), options);
    } catch (error) {
      throw new Error('Backend tidak dapat dihubungi. Jalankan situs melalui PHP/Laragon, bukan file:// atau Live Server.');
    }

    let result;
    try {
      result = await response.json();
    } catch (error) {
      throw new Error('Respons backend bukan JSON. Pastikan PHP berjalan dan alamat situs benar.');
    }
    if (!response.ok) throw new Error(result.error || 'Permintaan gagal.');
    return result;
  }

  window.BALAPApi = window.BALAPSupabaseApi || {
    session: () => request('auth', 'GET'),
    setup: data => request('setup', 'POST', data),
    login: data => request('login', 'POST', data),
    logout: () => request('logout', 'POST', {}),
    news: () => request('news', 'GET'),
    addNews: data => request('news', 'POST', data),
    stock: () => request('stock', 'GET'),
    addStock: data => request('stock', 'POST', data),
    finance: () => request('finance', 'GET'),
    addFinance: data => request('finance', 'POST', data),
    distributions: () => request('distribution', 'GET'),
    addDistribution: data => request('distribution', 'POST', data),
    users: () => request('users', 'GET'),
    addUser: data => request('users', 'POST', data)
  };
})();
