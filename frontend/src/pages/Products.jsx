import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getProducts, addToCart } from '../api/client'

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }, [])

  const handleAddToCart = async (p) => {
    if (!user) {
      navigate('/login')
      return
    }
    setMessage('')
    try {
      await addToCart({
        product_id: p.id,
        product_name: p.name,
        price: p.price,
        quantity: 1,
      })
      setMessage('Added to cart')
      setTimeout(() => setMessage(''), 2000)
    } catch (err) {
      setMessage(err.message || 'Failed to add')
    }
  }

  if (loading) return <div className="page">Loading products...</div>

  return (
    <div className="page">
      <h1>Products</h1>
      {message && <div className="message">{message}</div>}
      <div className="product-grid">
        {products.map((p) => (
          <div key={p.id} className="product-card">
            <div className="product-name">{p.name}</div>
            <div className="product-desc">{p.description}</div>
            <div className="product-price">${p.price.toFixed(2)}</div>
            <button type="button" className="btn primary" onClick={() => handleAddToCart(p)}>
              Add to Cart
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
