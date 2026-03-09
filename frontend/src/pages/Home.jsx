import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div className="page home">
      <h1>E-Commerce Microservices</h1>
      <p>Sample online store built with Python, Spring Boot, and React.</p>
      <div className="actions">
        <Link to="/products" className="btn primary">Browse Products</Link>
        <Link to="/register" className="btn">Register</Link>
        <Link to="/login" className="btn">Login</Link>
      </div>
    </div>
  )
}
