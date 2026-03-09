import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getOrders } from '../api/client'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    getOrders()
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [user, navigate])

  if (!user) return null
  if (loading) return <div className="page">Loading orders...</div>

  return (
    <div className="page">
      <h1>My Orders</h1>
      {orders.length === 0 ? (
        <p>No orders yet. <Link to="/products">Browse products</Link> and checkout.</p>
      ) : (
        <ul className="orders-list">
          {orders.map((o) => (
            <li key={o.id} className="order-card">
              <div className="order-meta">
                Order #{o.id} — {new Date(o.createdAt).toLocaleString()} — {o.status}
              </div>
              <div className="order-total">${o.totalAmount?.toFixed(2)}</div>
              <ul>
                {o.items?.map((item, idx) => (
                  <li key={idx}>{item.productName} × {item.quantity}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
