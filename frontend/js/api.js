// Finora REST API Client

const hostname = window.location.hostname;
const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0';

// Match current local hostname when possible, or 127.0.0.1 for 0.0.0.0
let API_BASE_URL = isLocal
  ? `${window.location.protocol}//${hostname === '0.0.0.0' ? '127.0.0.1' : hostname}:8000/api/v1`
  : 'https://finora-9nid.onrender.com/api/v1';

class APIClient {
  static getAuthToken() {
    return localStorage.getItem('finora_token');
  }

  static setAuthToken(token) {
    if (token) {
      localStorage.setItem('finora_token', token);
    } else {
      localStorage.removeItem('finora_token');
    }
  }

  static async request(endpoint, options = {}) {
    const token = this.getAuthToken();
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    const tryFetch = async (baseUrl) => {
      const response = await fetch(`${baseUrl}${endpoint}`, config);

      if (response.status === 401 && !endpoint.includes('/auth/login')) {
        this.setAuthToken(null);
        window.dispatchEvent(new Event('auth:unauthorized'));
      }

      const data = await response.json();
      if (!response.ok) {
        let errorMessage = 'An API error occurred';
        if (typeof data.detail === 'string') {
          errorMessage = data.detail;
        } else if (Array.isArray(data.detail)) {
          errorMessage = data.detail.map(d => d.msg ? `${d.loc ? d.loc[d.loc.length - 1] + ': ' : ''}${d.msg}` : JSON.stringify(d)).join(' | ');
        } else if (data.error) {
          errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
        }
        throw new Error(errorMessage);
      }

      return data;
    };

    try {
      return await tryFetch(API_BASE_URL);
    } catch (err) {
      // If local request failed (e.g. IPv6 localhost vs 127.0.0.1 mismatch), retry with alternate local address
      if (isLocal && (err.name === 'TypeError' || String(err.message || '').includes('fetch'))) {
        const altBase = API_BASE_URL.includes('127.0.0.1')
          ? `${window.location.protocol}//localhost:8000/api/v1`
          : `${window.location.protocol}//127.0.0.1:8000/api/v1`;
        try {
          const res = await tryFetch(altBase);
          API_BASE_URL = altBase;
          return res;
        } catch (_) {
          // fall through
        }
      }
      console.error(`API Error [${endpoint}]:`, err.message);
      throw err;
    }
  }

  // Auth Endpoints
  static async register(name, email, password, currencyCode = 'INR') {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, currency_code: currencyCode })
    });
  }

  static async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }

  static async getMe() {
    return this.request('/auth/me');
  }

  static async updateProfile(profileData) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  }

  // Categories Endpoints
  static async getCategories() {
    return this.request('/categories');
  }

  static async createCategory(categoryData) {
    return this.request('/categories', {
      method: 'POST',
      body: JSON.stringify(categoryData)
    });
  }

  static async updateCategory(id, categoryData) {
    return this.request(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(categoryData)
    });
  }

  static async deleteCategory(categoryId) {
    return this.request(`/categories/${categoryId}`, {
      method: 'DELETE'
    });
  }


  // Transactions Endpoints
  static async getTransactions(params = {}) {
    const query = new URLSearchParams();
    Object.keys(params).forEach(key => {
      if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
        query.append(key, params[key]);
      }
    });
    return this.request(`/transactions?${query.toString()}`);
  }

  static async createTransaction(txData) {
    return this.request('/transactions', {
      method: 'POST',
      body: JSON.stringify(txData)
    });
  }

  static async updateTransaction(id, txData) {
    return this.request(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(txData)
    });
  }

  static async deleteTransaction(id) {
    return this.request(`/transactions/${id}`, {
      method: 'DELETE'
    });
  }

  static async exportTransactionsCsv(params = {}) {
    const token = this.getAuthToken();
    const query = new URLSearchParams();
    Object.keys(params).forEach(key => {
      if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
        query.append(key, params[key]);
      }
    });
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(`${API_BASE_URL}/transactions/export?${query.toString()}`, { headers });
    if (!response.ok) {
      throw new Error('Failed to export CSV');
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finora_transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }


  // Overview (Finora 3.0)
  static async getOverview() {
    return this.request('/overview');
  }

  // Forecast & Decision Engine (Finora 3.0)
  static async getForecast() {
    return this.request('/forecast');
  }

  static async checkAffordability(affordabilityData) {
    return this.request('/forecast/affordability-check', {
      method: 'POST',
      body: JSON.stringify(affordabilityData)
    });
  }

  // Scheduled Commitments (Finora 3.0)
  static async getCommitments(activeOnly = false) {
    return this.request(`/commitments?active_only=${activeOnly}`);
  }

  static async createCommitment(commitmentData) {
    return this.request('/commitments', {
      method: 'POST',
      body: JSON.stringify(commitmentData)
    });
  }

  static async updateCommitment(id, commitmentData) {
    return this.request(`/commitments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(commitmentData)
    });
  }

  static async deleteCommitment(id) {
    return this.request(`/commitments/${id}`, {
      method: 'DELETE'
    });
  }

  // Feedback Endpoint
  static async submitFeedback(feedbackData) {
    return this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedbackData)
    });
  }

  // Budget Endpoints (Finora 3.0 month-scoped)
  static async getBudgets(month = null) {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return this.request(`/budgets${query}`);
  }

  static async getBudgetSummary(month = null) {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return this.request(`/budgets/summary${query}`);
  }

  static async createOrUpdateBudget(budgetData) {
    return this.request('/budgets', {
      method: 'POST',
      body: JSON.stringify(budgetData)
    });
  }

  static async deleteBudget(id) {
    return this.request(`/budgets/${id}`, {
      method: 'DELETE'
    });
  }

  // Accounts
  static async getAccounts() {
    return this.request('/accounts');
  }

  static async getAccountSummary() {
    return this.request('/accounts/summary');
  }

  static async getAccountTransfers(id) {
    return this.request(`/accounts/${id}/transfers`);
  }

static async createAccount(accountData) {
  return this.request('/accounts', {
    method: 'POST',
    body: JSON.stringify(accountData)
  });
}

  static async updateAccount(id, accountData) {
    return this.request(`/accounts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(accountData)
    });
  }

  static async archiveAccount(id) {
    return this.request(`/accounts/${id}`, {
      method: 'DELETE'
    });
  }

  // Transfers (v2.0.0)
  static async getTransfers() {
    return this.request('/transfers');
  }

  static async createTransfer(transferData) {
    return this.request('/transfers', {
      method: 'POST',
      body: JSON.stringify(transferData)
    });
  }

  static async deleteTransfer(id) {
    return this.request(`/transfers/${id}`, {
      method: 'DELETE'
    });
  }

  // Auth & Account Management (v1.4.0)
  static async changePassword(data) {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  static async deleteAccount(data) {
    return this.request('/auth/account', {
      method: 'DELETE',
      body: JSON.stringify(data)
    });
  }

  // Data Export (v1.4.0)
  static async exportTransactionsCSV(rangeType = 'all', startDate = null, endDate = null) {
    const token = this.getAuthToken();
    const params = new URLSearchParams({ range_type: rangeType });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}/transactions/export?${params.toString()}`, { headers });
    if (!response.ok) {
      throw new Error('Failed to export transaction history.');
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finora_transactions_${new Date().toISOString().slice(0,10).replace(/-/g, '')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }

  static async exportTransactionsCsv(params = {}) {
    return this.exportTransactionsCSV(params.range_type || 'all', params.start_date, params.end_date);
  }
}

export default APIClient;

