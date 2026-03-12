import { useState } from 'react'

/**
 * 🐛 BUG #11: Negative amounts are accepted
 * 🐛 BUG #12: Can transfer to yourself
 * 🐛 BUG #13: No amount limit check
 * 🐛 BUG #14: Success message shows balance that doesn't subtract the amount
 */
export default function Transfer() {
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleTransfer = (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!recipient) {
      setError('Please enter a recipient')
      return
    }

    // 🐛 BUG: Only checks if amount is empty, but doesn't validate:
    // - negative values
    // - zero
    // - amounts exceeding balance
    if (!amount) {
      setError('Please enter an amount')
      return
    }

    // 🐛 BUG: Can transfer to yourself (no self-transfer check)

    // 🐛 BUG: Negative amounts pass through (allows "stealing" money)
    const numAmount = parseFloat(amount)

    // 🐛 BUG: No maximum transfer limit check

    // 🐛 BUG: Balance display doesn't actually subtract the transfer amount
    setSuccess(
      `Successfully transferred $${numAmount.toFixed(2)} to ${recipient}. ` +
      `Your new balance is $12,450.00`  // 🐛 Balance never changes!
    )
  }

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h1>💸 Money Transfer</h1>
        <p>Send money to anyone instantly</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <form onSubmit={handleTransfer}>
        <div className="form-group">
          <label htmlFor="recipient">Recipient Email</label>
          <input
            id="recipient"
            type="text"
            placeholder="Enter recipient email"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="amount">Amount ($)</label>
          <input
            id="amount"
            type="number"
            placeholder="Enter amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            step="0.01"
          />
        </div>

        <div className="form-group">
          <label htmlFor="note">Note (optional)</label>
          <input
            id="note"
            type="text"
            placeholder="What's it for?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary">
          Send Money
        </button>
      </form>
    </div>
  )
}
