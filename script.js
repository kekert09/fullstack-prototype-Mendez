const STORAGE_KEY = 'iptdemov1';
let currentUser = null;
window.db = { accounts: [], departments: [], employees: [], requests: [] };

function loadFromStorage() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      window.db = JSON.parse(data);
    } catch (e) {
      window.db = { accounts: [], departments: [], employees: [], requests: [] };
    }
  } else {
    window.db.accounts = [{ id: 1, firstName: 'Admin', lastName: 'User', email: 'admin@example.com', password: 'Password123!', role: 'admin', verified: true }];
    window.db.departments = [{ id: 1, name: 'Engineering', description: 'Tech team' }, { id: 2, name: 'HR', description: 'Human Resources' }];
    saveToStorage();
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
}

function showToast(message, type = 'success') {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  
  const toastBody = toastEl.querySelector('.toast-body');
  if (toastBody) toastBody.textContent = message;
  
  toastEl.classList.remove('bg-success', 'bg-danger', 'bg-warning');
  toastEl.classList.add(`bg-${type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'danger'}`);
  
  const bsToast = new bootstrap.Toast(toastEl);
  bsToast.show();
}

function setAuthState(isAuth, user) {
  currentUser = user || null;
  document.body.classList.toggle('authenticated', isAuth);
  document.body.classList.toggle('not-authenticated', !isAuth);
  document.body.classList.toggle('is-admin', isAuth && user && user.role === 'admin');
}

function navigateTo(hash) {
  window.location.hash = hash;
}

function handleRouting() {
  const hash = window.location.hash.slice(1) || 'home';
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(hash + '-page');
  if (page) page.classList.add('active');
  else navigateTo('home');

  // Route protection
  if (!currentUser) {
    if (['profile', 'requests', 'employees', 'accounts', 'departments'].includes(hash)) {
      navigateTo('login');
      return;
    }
  } else if (currentUser.role !== 'admin' && ['employees', 'accounts', 'departments'].includes(hash)) {
    navigateTo('home');
    showToast('Access denied. Admin only.', 'danger');
    return;
  }

  // Render content
  if (hash === 'profile') renderProfile();
  if (hash === 'accounts') renderAccounts();
  if (hash === 'departments') renderDepartments();
  if (hash === 'employees') renderEmployees();
  if (hash === 'requests') renderRequests();
}

// RENDER FUNCTIONS
function renderProfile() {
  if (!currentUser) return;
  document.getElementById('profile-content').innerHTML = `
    <p><strong>Name:</strong> ${currentUser.firstName} ${currentUser.lastName}</p>
    <p><strong>Email:</strong> ${currentUser.email}</p>
    <p><strong>Role:</strong> ${currentUser.role}</p>
  `;
}

function renderAccounts() {
  const tbody = document.querySelector('#accounts-table tbody');
  if (!tbody) return;
  tbody.innerHTML = window.db.accounts.map(acc => `
    <tr>
      <td>${acc.firstName} ${acc.lastName}</td>
      <td>${acc.email}</td>
      <td>${acc.role}</td>
      <td>${acc.verified ? 'Yes' : 'No'}</td>
      <td>
        <button class="btn btn-sm btn-info me-1" onclick="editAccount(${acc.id})">Edit</button>
        <button class="btn btn-sm btn-warning me-1" onclick="resetPass(${acc.id})">Reset PW</button>
        <button class="btn btn-sm btn-danger" onclick="deleteAccount(${acc.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

function renderDepartments() {
  const tbody = document.querySelector('#departments-table tbody');
  if (!tbody) return;
  tbody.innerHTML = window.db.departments.map(d => `
    <tr>
      <td>${d.name}</td>
      <td>${d.description}</td>
      <td>
        <button class="btn btn-sm btn-info me-1" onclick="editDepartment(${d.id})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteDepartment(${d.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

function renderEmployees() {
  const tbody = document.querySelector('#employees-table tbody');
  if (!tbody) return;
  tbody.innerHTML = window.db.employees.map(e => {
    const dept = window.db.departments.find(d => d.id == e.deptId);
    return `
      <tr>
        <td>${e.id}</td>
        <td>${e.userEmail}</td>
        <td>${e.position}</td>
        <td>${dept ? dept.name : ''}</td>
        <td>${e.hireDate}</td>
        <td><!-- Actions placeholder --></td>
      </tr>
    `;
  }).join('');
  
  const deptSelect = document.getElementById('emp-dept');
  if (deptSelect) {
    deptSelect.innerHTML = '<option value="">Select Department</option>' + 
      window.db.departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
  }
}

function renderRequests() {
  if (!currentUser) return;
  const myRequests = window.db.requests.filter(r => r.employeeEmail === currentUser.email);
  const tbody = document.querySelector('#requests-table tbody');
  if (!tbody) return;
  tbody.innerHTML = myRequests.map(r => `
    <tr>
      <td>${r.type}</td>
      <td>${r.items.map(i => `${i.name} (${i.qty})`).join(', ')}</td>
      <td><span class="badge status-${r.status.toLowerCase()}">${r.status}</span></td>
      <td>${r.date}</td>
    </tr>
  `).join('');
}

// GLOBAL FUNCTIONS (WINDOW OBJECT)
window.simulateVerify = function() {
  const email = localStorage.getItem('unverifiedemail');
  const acc = window.db.accounts.find(a => a.email === email);
  if (acc) {
    acc.verified = true;
    saveToStorage();
    localStorage.removeItem('unverifiedemail');
    navigateTo('login');
    showToast('Email verified successfully!');
  } else {
    showToast('No pending verification found.', 'danger');
  }
};

window.logout = function() {
  localStorage.removeItem('authtoken');
  setAuthState(false);
  navigateTo('home');
  showToast('Logged out successfully.');
};

window.editProfile = function() {
  showToast('Edit profile feature simplified per requirements.');
};

// ACCOUNT CRUD
window.editAccount = function(id) {
  const acc = window.db.accounts.find(a => a.id === id);
  if (acc && acc.email === currentUser?.email) {
    showToast('Cannot edit your own account.', 'danger');
    return;
  }
  document.getElementById('account-id').value = id;
  document.getElementById('account-first').value = acc ? acc.firstName : '';
  document.getElementById('account-last').value = acc ? acc.lastName : '';
  document.getElementById('account-email').value = acc ? acc.email : '';
  document.getElementById('account-role').value = acc ? acc.role : 'user';
  document.getElementById('account-verified').checked = acc ? acc.verified : false;
  document.getElementById('account-pass').value = '';
  new bootstrap.Modal(document.getElementById('accountModal')).show();
};

window.saveAccount = function() {
  const id = parseInt(document.getElementById('account-id').value) || Date.now();
  const pass = document.getElementById('account-pass').value;
  let acc = window.db.accounts.find(a => a.id === id);
  
  if (acc) {
    acc.firstName = document.getElementById('account-first').value;
    acc.lastName = document.getElementById('account-last').value;
    acc.email = document.getElementById('account-email').value;
    if (pass.length >= 6) acc.password = pass;
    acc.role = document.getElementById('account-role').value;
    acc.verified = document.getElementById('account-verified').checked;
    showToast('Account updated successfully.');
  } else {
    if (!pass || pass.length < 6) {
      showToast('Password required and must be minimum 6 characters.', 'danger');
      return;
    }
    acc = {
      id, 
      firstName: document.getElementById('account-first').value,
      lastName: document.getElementById('account-last').value,
      email: document.getElementById('account-email').value,
      password: pass, 
      role: document.getElementById('account-role').value,
      verified: document.getElementById('account-verified').checked
    };
    window.db.accounts.push(acc);
    showToast('Account created successfully.');
  }
  saveToStorage();
  renderAccounts();
  bootstrap.Modal.getInstance(document.getElementById('accountModal')).hide();
};

window.resetPass = function(id) {
  const newPass = prompt('Enter new password (minimum 6 characters):');
  if (newPass && newPass.length >= 6) {
    const acc = window.db.accounts.find(a => a.id === id);
    if (acc) {
      acc.password = newPass;
      saveToStorage();
      showToast('Password reset successfully.');
    }
  } else if (newPass) {
    showToast('Password must be at least 6 characters.', 'danger');
  }
};

window.deleteAccount = function(id) {
  if (confirm('Are you sure you want to delete this account?')) {
    window.db.accounts = window.db.accounts.filter(a => a.id !== id);
    saveToStorage();
    renderAccounts();
    showToast('Account deleted successfully.');
  }
};

// EMPLOYEE CRUD
window.saveEmployee = function() {
  const userEmail = document.getElementById('emp-email').value.trim();
  if (!userEmail) {
    showToast('User email is required.', 'danger');
    return;
  }
  if (!window.db.accounts.find(a => a.email === userEmail)) {
    showToast('User email must exist in accounts first.', 'danger');
    return;
  }
  const deptId = parseInt(document.getElementById('emp-dept').value);
  if (!deptId) {
    showToast('Please select a department.', 'danger');
    return;
  }
  
  const emp = {
    id: document.getElementById('emp-id').value || `EMP${Date.now()}`,
    userEmail,
    position: document.getElementById('emp-position').value.trim(),
    deptId,
    hireDate: document.getElementById('emp-hire').value || new Date().toISOString().split('T')[0]
  };
  window.db.employees.push(emp);
  saveToStorage();
  renderEmployees();
  bootstrap.Modal.getInstance(document.getElementById('employeeModal')).hide();
  showToast('Employee added successfully.');
};

// DEPARTMENT CRUD
window.editDepartment = function(id) {
  const dept = window.db.departments.find(d => d.id === id);
  document.getElementById('dept-id').value = id;
  document.getElementById('dept-name').value = dept ? dept.name : '';
  document.getElementById('dept-desc').value = dept ? dept.description : '';
  new bootstrap.Modal(document.getElementById('departmentModal')).show();
};

window.saveDepartment = function() {
  const name = document.getElementById('dept-name').value.trim();
  if (!name) {
    showToast('Department name is required.', 'danger');
    return;
  }
  
  const id = parseInt(document.getElementById('dept-id').value) || Date.now();
  let dept = window.db.departments.find(d => d.id === id);
  
  if (dept) {
    dept.name = name;
    dept.description = document.getElementById('dept-desc').value;
    showToast('Department updated successfully.');
  } else {
    dept = { id, name, description: document.getElementById('dept-desc').value };
    window.db.departments.push(dept);
    showToast('Department created successfully.');
  }
  
  saveToStorage();
  renderDepartments();
  renderEmployees();
  bootstrap.Modal.getInstance(document.getElementById('departmentModal')).hide();
};

window.deleteDepartment = function(id) {
  if (confirm('Delete department? Employees assigned to this department will lose their assignment.')) {
    window.db.departments = window.db.departments.filter(d => d.id !== id);
    saveToStorage();
    renderDepartments();
    renderEmployees();
    showToast('Department deleted successfully.');
  }
};

// REQUEST CRUD - FIXED
window.addItemRow = function() {
  const itemsDiv = document.getElementById('req-items');
  const row = document.createElement('div');
  row.className = 'item-row mb-3 p-3 border rounded';
  row.innerHTML = `
    <div class="row align-items-end">
      <div class="col-md-5 mb-2">
        <input class="form-control item-name" placeholder="Item Name" required>
      </div>
      <div class="col-md-3 mb-2">
        <input class="form-control item-qty" type="number" placeholder="Qty" min="1" required>
      </div>
      <div class="col-md-4">
        <button type="button" class="btn btn-sm btn-outline-danger w-100" onclick="this.closest('.item-row').remove()">Remove</button>
      </div>
    </div>
  `;
  itemsDiv.appendChild(row);
};

window.saveRequest = function() {
  console.log('saveRequest called'); // DEBUG
  
  if (!currentUser) {
    showToast('You must be logged in to submit requests.', 'danger');
    return;
  }
  
  const rows = document.querySelectorAll('#req-items .item-row');
  const items = [];
  
  rows.forEach((row, index) => {
    const nameInput = row.querySelector('.item-name');
    const qtyInput = row.querySelector('.item-qty');
    
    if (!nameInput || !qtyInput) return;
    
    const name = nameInput.value.trim();
    const qty = parseInt(qtyInput.value);
    
    if (name && qty >= 1) {
      items.push({ name, qty });
    }
  });
  
  if (items.length === 0) {
    showToast('Please add at least one valid item with name and quantity.', 'danger');
    return;
  }
  
  const request = {
    id: Date.now(),
    type: document.getElementById('req-type')?.value || 'Equipment',
    items,
    status: 'Pending',
    date: new Date().toISOString().split('T')[0],
    employeeEmail: currentUser.email
  };
  
  window.db.requests.push(request);
  saveToStorage();
  renderRequests();
  
  // Reset form
  document.getElementById('req-type').value = 'Equipment';
  document.getElementById('req-items').innerHTML = `
    <div class="item-row mb-3 p-3 border rounded">
      <div class="row align-items-end">
        <div class="col-md-5 mb-2">
          <input class="form-control item-name" placeholder="Item Name" required>
        </div>
        <div class="col-md-3 mb-2">
          <input class="form-control item-qty" type="number" placeholder="Qty" min="1" required>
        </div>
        <div class="col-md-4">
          <button type="button" class="btn btn-sm btn-outline-danger w-100" onclick="this.closest('.item-row').remove()">Remove</button>
        </div>
      </div>
    </div>
  `;
  
  bootstrap.Modal.getInstance(document.getElementById('requestModal')).hide();
  showToast(`Request "${request.type}" submitted successfully!`, 'success');
};

// DOMContentLoaded
document.addEventListener('DOMContentLoaded', function() {
  console.log('DOM loaded'); // DEBUG
  
  loadFromStorage();

  // Check auth state
  const token = localStorage.getItem('authtoken');
  if (token) {
    const acc = window.db.accounts.find(a => a.email === token && a.verified);
    if (acc) {
      setAuthState(true, acc);
    }
  }

  // Routing
  window.addEventListener('hashchange', handleRouting);
  handleRouting(); // Initial render

  // Register form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const email = document.getElementById('reg-email').value;
      if (window.db.accounts.find(a => a.email === email)) {
        showToast('Email already exists.', 'danger');
        return;
      }
      const pass = document.getElementById('reg-pass').value;
      if (pass.length < 6) {
        showToast('Password must be minimum 6 characters.', 'danger');
        return;
      }
      const acc = {
        id: Date.now(),
        firstName: document.getElementById('reg-first').value,
        lastName: document.getElementById('reg-last').value,
        email,
        password: pass,
        role: 'user',
        verified: false
      };
      window.db.accounts.push(acc);
      saveToStorage();
      localStorage.setItem('unverifiedemail', email);
      navigateTo('verify');
      showToast('Registration successful! Please verify your email.');
    });
  }

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const pass = document.getElementById('login-pass').value;
      const acc = window.db.accounts.find(a => a.email === email && a.password === pass && a.verified);
      if (acc) {
        localStorage.setItem('authtoken', email);
        setAuthState(true, acc);
        navigateTo('profile');
        document.getElementById('login-error').style.display = 'none';
        showToast('Login successful!');
      } else {
        document.getElementById('login-error').textContent = 'Invalid credentials or account not verified.';
        document.getElementById('login-error').style.display = 'block';
      }
    });
  }
});
