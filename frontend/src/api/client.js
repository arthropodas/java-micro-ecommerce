const API_BASE = '/api'

function getAuthHeaders() {
  const token = localStorage.getItem('ecom_token')
  const user = localStorage.getItem('ecom_user')
  let userId = null
  try {
    if (user) userId = JSON.parse(user).userId
  } catch (_) {}
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (userId != null) headers['X-User-Id'] = String(userId)
  return headers
}

export async function authLogin(email, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Login failed')
  }
  return res.json()
}

export async function authRegister(email, password, fullName, address) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, fullName, address }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Registration failed')
  }
  return res.json()
}

export async function getProducts(params = {}) {
  const q = new URLSearchParams(params).toString()
  const res = await fetch(`${API_BASE}/products?${q}`)
  if (!res.ok) throw new Error('Failed to load products')
  return res.json()
}

export async function getProduct(id) {
  const res = await fetch(`${API_BASE}/products/${id}`)
  if (!res.ok) throw new Error('Product not found')
  return res.json()
}

export async function getCart() {
  const res = await fetch(`${API_BASE}/cart`, { headers: getAuthHeaders() })
  if (!res.ok) throw new Error('Failed to load cart')
  return res.json()
}

export async function addToCart(item) {
  const body = {
    product_id: item.product_id,
    product_name: item.product_name,
    price: item.price,
    quantity: item.quantity ?? 1,
  }
  const res = await fetch(`${API_BASE}/cart/items`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error('Failed to add to cart')
  return res.json()
}

export async function removeFromCart(itemId) {
  const res = await fetch(`${API_BASE}/cart/items/${itemId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  if (!res.ok) throw new Error('Failed to remove item')
}

export async function createOrder(items) {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ items }),
  })
  if (!res.ok) throw new Error('Failed to create order')
  return res.json()
}

export async function getOrders() {
  const res = await fetch(`${API_BASE}/orders`, { headers: getAuthHeaders() })
  if (!res.ok) throw new Error('Failed to load orders')
  return res.json()
}

export async function createPayment(orderId, amount) {
  const res = await fetch(`${API_BASE}/payments`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ orderId, amount }),
  })
  if (!res.ok) throw new Error('Payment failed')
  return res.json()
}
