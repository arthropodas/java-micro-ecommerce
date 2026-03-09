import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCart, removeFromCart } from '../api/client'

export default function Cart() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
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

  const remove = async (id) => {
    try {
      await removeFromCart(id)
      setItems((prev) => prev.filter((i) => i.id !== id))
    } catch (_) {}
  }

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  if (!user) return null
  if (loading) return <div className="page">Loading cart...</div>

  return (
    <div className="page">
      <h1>Cart</h1>
      {items.length === 0 ? (
        <p>Your cart is empty. <Link to="/products">Browse products</Link>.</p>
      ) : (
        <>
          <ul className="cart-list">
            {items.map((i) => (
              <li key={i.id} className="cart-item">
                <span>{i.product_name} × {i.quantity} — ${(i.price * i.quantity).toFixed(2)}</span>
                <button type="button" className="btn small" onClick={() => remove(i.id)}>Remove</button>
              </li>
            ))}
          </ul>
          <p className="cart-total">Total: ${total.toFixed(2)}</p>
          <Link to="/checkout" className="btn primary">Proceed to Checkout</Link>
        </>
      )}
    </div>
  )
}
