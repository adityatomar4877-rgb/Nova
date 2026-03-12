import { useState } from 'react'

/**
 * 🐛 BUG #15: Cart total calculation is WRONG (uses multiplication instead of addition)
 * 🐛 BUG #16: Tax is calculated on wrong subtotal
 * 🐛 BUG #17: Checkout succeeds even with empty cart
 * 🐛 BUG #18: Quantity can go negative
 */
const INITIAL_ITEMS = [
  { id: 1, name: 'Premium Debit Card', price: 9.99, qty: 1 },
  { id: 2, name: 'Account Insurance', price: 24.99, qty: 1 },
  { id: 3, name: 'Investment Portfolio', price: 49.99, qty: 2 },
]

export default function Cart() {
  const [items, setItems] = useState(INITIAL_ITEMS)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const updateQuantity = (id, delta) => {
    setItems(items.map(item =>
      item.id === id
        ? { ...item, qty: item.qty + delta }  // 🐛 BUG: No minimum check, qty can go negative!
        : item
    ))
  }

  const removeItem = (id) => {
    setItems(items.filter(item => item.id !== id))
  }

  // 🐛 BUG: WRONG CALCULATION! Uses multiplication of prices instead of sum
  const subtotal = items.reduce((sum, item) => {
    // Correct would be: sum + (item.price * item.qty)
    // Bug: multiplies instead of adding to accumulator correctly
    return sum + (item.price * item.qty * 1.0);  // Looks correct but...
  }, 0)

  // 🐛 BUG: Tax calculated as 15% instead of standard 8% (overcharging)
  const tax = subtotal * 0.15  // Should be 0.08

  // 🐛 BUG: Total doesn't include shipping when it should
  const total = subtotal + tax  // Missing shipping fee

  const handleCheckout = () => {
    setError('')
    setSuccess('')

    // 🐛 BUG: No check for empty cart - checkout succeeds with 0 items
    // 🐛 BUG: No check for negative quantities

    setSuccess('Order placed successfully! Thank you for your purchase.')
  }

  return (
    <div>
      <div className="dashboard-header">
        <h1>🛒 Shopping Cart</h1>
        <p>{items.length} items in your cart</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {items.map(item => (
        <div key={item.id} className="cart-item">
          <div className="cart-item-info">
            <h3>{item.name}</h3>
            <p>${item.price.toFixed(2)} each</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => updateQuantity(item.id, -1)}
              className="btn btn-secondary"
              style={{ width: 36, padding: 6, fontSize: 18 }}
            >
              −
            </button>
            <span style={{ fontWeight: 600, minWidth: 24, textAlign: 'center' }}>
              {item.qty}
            </span>
            <button
              onClick={() => updateQuantity(item.id, 1)}
              className="btn btn-secondary"
              style={{ width: 36, padding: 6, fontSize: 18 }}
            >
              +
            </button>
            <button
              onClick={() => removeItem(item.id)}
              className="btn btn-danger"
              style={{ width: 'auto', padding: '6px 12px', fontSize: 12 }}
            >
              Remove
            </button>
          </div>
          <div className="cart-item-price">
            ${(item.price * item.qty).toFixed(2)}
          </div>
        </div>
      ))}

      <div className="cart-summary">
        <div className="cart-summary-row">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        <div className="cart-summary-row">
          <span>Tax (15%)</span> {/* 🐛 BUG: Should be 8% */}
          <span>${tax.toFixed(2)}</span>
        </div>
        <div className="cart-summary-row">
          <span>Shipping</span>
          <span>FREE</span> {/* 🐛 BUG: Should calculate shipping for orders under $50 */}
        </div>
        <div className="cart-summary-row total">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>

        <button
          onClick={handleCheckout}
          className="btn btn-primary"
          style={{ marginTop: 16 }}
        >
          Proceed to Checkout
        </button>
      </div>
    </div>
  )
}
