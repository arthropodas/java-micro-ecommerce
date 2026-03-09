import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCart, createOrder, createPayment } from '../api/client'

export default function Checkout() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [placing, setPlacing] = useState(false)
  const [orderId, setOrderId] = useState(null)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    getCart()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [user, navigate])

  const placeOrder = async () => {
    if (items.length === 0) return
    setPlacing(true)
    try {
      const orderItems = items.map((i) => ({
        productId: i.product_id,
        productName: i.product_name,
        price: i.price,
        quantity: i.quantity,
      }))
      const order = await createOrder(orderItems)
      await createPayment(order.id, order.totalAmount)
      setOrderId(order.id)
      setTimeout(() => navigate('/orders'), 2500)
    } catch (err) {
      alert(err.message || 'Checkout failed')
    } finally {
      setPlacing(false)
    }
  }

  if (!user) return null
  if (loading) return <div className="page">Loading...</div>

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  if (orderId) {
    return (
      <div className="page">
        <h1>Order Placed</h1>
        <p>Order #{orderId} has been placed and payment completed. Redirecting to orders...</p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="page">
        <p>Cart is empty. <Link to="/cart">View cart</Link>.</p>
      </div>
    )
  }

  return (
    <div className="page">
      <h1>Checkout</h1>
      <ul className="cart-list">
        {items.map((i) => (
          <li key={i.id}>{i.product_name} × {i.quantity} — ${(i.price * i.quantity).toFixed(2)}</li>
        ))}
      </ul>
      <p className="cart-total">Total: ${total.toFixed(2)}</p>
      <button type="button" className="btn primary" onClick={placeOrder} disabled={placing}>
        {placing ? 'Placing order...' : 'Place Order & Pay'}
      </button>
    </div>
  )
}
